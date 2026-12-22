// Traitement des appels Zadarma dans les objets natifs de Twenty :
// Appel (call) → cibles (personne, affaire, entreprise) → Enregistrement (callRecording)
// → transcription → résumé IA → note sur la personne et l'affaire.
import { ai, kv } from 'twenty-sdk/logic-function';

import { api, findRecords, getRecord, updateRecord } from 'src/lib/crm';
import { suiteAppel } from 'src/lib/suite-appel';
import {
  appelApi,
  cleNumero,
  identifiants,
  parisVersIso,
  statutAppel,
  toursDeParole,
  transcriptionTexte,
} from 'src/lib/zadarma';

type Rec = Record<string, any>;

const premier = (res: any): Rec => Object.values(res?.data ?? {})[0] as Rec;

// Durée de validité du lien d'enregistrement demandé à Zadarma : 60 jours (maximum autorisé).
const DUREE_LIEN_S = 5_184_000;

// Mémorisation de l'appel lancé depuis la fiche, pour rattacher la bonne affaire
// quand Zadarma signale la fin de l'appel (clé = 9 derniers chiffres du numéro appelé).
export type AppelLance = { personId?: string | null; opportunityId?: string | null; membreId?: string | null; nom?: string };
export const memoriserAppelLance = (numero: string, a: AppelLance) =>
  kv.set(`zadarma:lance:${cleNumero(numero)}`, JSON.stringify({ ...a, le: Date.now() }));

const appelLance = async (numero: string): Promise<AppelLance | null> => {
  const brut = await kv.get(`zadarma:lance:${cleNumero(numero)}`);
  if (!brut) return null;
  try {
    const a = JSON.parse(String(brut));
    return Date.now() - a.le < 3 * 3_600_000 ? a : null; // valable 3 h
  } catch {
    return null;
  }
};

export const personneParNumero = async (numero: string): Promise<Rec | null> => {
  const cle = cleNumero(numero);
  if (cle.length < 9) return null;
  const res = await findRecords('people', `and(deletedAt[is]:NULL,phones.primaryPhoneNumber[like]:"%${cle}%")`, 2);
  return res.length === 1 ? res[0] : null; // homonymie de numéro : on ne devine pas
};

// Affaire en cours la plus récente dont la personne est le contact.
export const affaireEnCours = async (personId: string): Promise<Rec | null> => {
  const res: any = await api.get('/rest/opportunities', {
    query: {
      filter: `and(pointOfContactId[eq]:"${personId}",deletedAt[is]:NULL)`,
      order_by: 'updatedAt[DescNullsLast]',
      limit: 20,
      depth: 0,
    },
  });
  const affaires: Rec[] = res?.data?.opportunities ?? [];
  return affaires.find((a) => !['GAGNE', 'PERDU'].includes(a.phaseGlobale)) ?? null;
};

const conseillerParPoste = async (poste?: string): Promise<Rec | null> => {
  if (!poste) return null;
  const res = await findRecords('conseillers', `and(deletedAt[is]:NULL,posteZadarma[eq]:"${poste.replace(/"/g, '')}")`, 1);
  return res[0] ?? null;
};

const ajouterCible = (callId: string, champ: string, id?: string | null) =>
  id ? api.post('/rest/callTargets', { callId, [champ]: id }) : Promise.resolve();

// ---------------------------------------------------------------- Fin d'appel (NOTIFY_END / NOTIFY_OUT_END)
export const enregistrerFinAppel = async (c: Record<string, string>) => {
  const pbx = c.pbx_call_id;
  if (!pbx) return { ignore: 'pbx_call_id absent' };
  const sortant = c.event === 'NOTIFY_OUT_END';
  const numero = sortant ? c.destination : c.caller_id;

  const deja = await findRecords('calls', `externalId[eq]:"${pbx}"`, 1);
  if (deja.length) return { ignore: 'appel déjà enregistré', callId: deja[0].id };

  const lance = sortant ? await appelLance(numero) : null;
  const personne = lance?.personId ? await getRecord('people', lance.personId) : await personneParNumero(numero);
  const affaire = lance?.opportunityId
    ? await getRecord('opportunities', lance.opportunityId)
    : personne
      ? await affaireEnCours(personne.id)
      : null;
  const conseiller = await conseillerParPoste(c.internal);
  const membreId = lance?.membreId ?? conseiller?.membreId ?? null;

  const debut = parisVersIso(c.call_start) ?? new Date().toISOString();
  const duree = Number(c.duration) || 0;
  const fin = new Date(new Date(debut).getTime() + duree * 1000).toISOString();
  const statut = statutAppel(c.disposition);
  const nom = personne ? `${personne.name?.firstName ?? ''} ${personne.name?.lastName ?? ''}`.trim() : numero;

  const call = premier(
    await api.post('/rest/calls', {
      title: `${sortant ? 'Appel sortant' : 'Appel entrant'} – ${nom}`,
      direction: sortant ? 'OUTBOUND' : 'INBOUND',
      status: statut,
      startedAt: debut,
      endedAt: fin,
      externalId: pbx,
    }),
  );

  await api.post('/rest/callParticipants', {
    callId: call.id,
    handle: numero,
    displayName: nom,
    role: sortant ? 'TO' : 'FROM',
    ...(personne ? { personId: personne.id } : {}),
  });
  if (membreId) {
    await api.post('/rest/callParticipants', {
      callId: call.id,
      handle: c.internal ?? '',
      displayName: conseiller?.name ?? 'Conseiller',
      role: sortant ? 'FROM' : 'TO',
      workspaceMemberId: membreId,
    });
  }
  await ajouterCible(call.id, 'targetPersonId', personne?.id);
  await ajouterCible(call.id, 'targetOpportunityId', affaire?.id);
  await ajouterCible(call.id, 'targetCompanyId', personne?.companyId ?? affaire?.companyId);

  // Date du dernier contact : seulement si l'interlocuteur a décroché.
  if (statut === 'ANSWERED') {
    if (personne) await updateRecord('people', personne.id, { dateDernierContact: fin });
    if (affaire) await updateRecord('opportunities', affaire.id, { dateDernierContact: fin });
    const entrepriseId = personne?.companyId ?? affaire?.companyId;
    if (entrepriseId) await updateRecord('companies', entrepriseId, { dateDernierContact: fin });
  }

  let enregistrementId: string | null = null;
  if (c.is_recorded === '1' && c.call_id_with_rec) {
    const rec = premier(
      await api.post('/rest/callRecordings', {
        title: `Enregistrement – ${nom}`,
        status: 'PROCESSING',
        externalRecordingId: c.call_id_with_rec,
        startedAt: debut,
        endedAt: fin,
        callId: call.id,
      }),
    );
    enregistrementId = rec.id;
  }
  return { callId: call.id, personne: personne?.id ?? null, affaire: affaire?.id ?? null, statut, enregistrementId };
};

// ---------------------------------------------------------------- Enregistrement prêt (NOTIFY_RECORD)
const enregistrementParId = async (callIdAvecEnreg: string): Promise<Rec | null> =>
  (await findRecords('callRecordings', `externalRecordingId[eq]:"${callIdAvecEnreg}"`, 1))[0] ?? null;

export const traiterEnregistrement = async (callIdAvecEnreg: string) => {
  const id = identifiants();
  if (!id) return { ignore: 'clés Zadarma non renseignées' };
  const rec = await enregistrementParId(callIdAvecEnreg);
  if (!rec) return { ignore: 'enregistrement inconnu (fin d’appel pas encore reçue)' };
  if (!rec.lienEnregistrement?.primaryLinkUrl) {
    const r = await appelApi('GET', '/v1/pbx/record/request/', { call_id: callIdAvecEnreg, lifetime: DUREE_LIEN_S }, id);
    const lien = r.link ?? r.links?.[0];
    if (r.status === 'success' && lien) {
      await updateRecord('callRecordings', rec.id, {
        lienEnregistrement: { primaryLinkUrl: lien, primaryLinkLabel: "Écouter l'enregistrement" },
      });
    }
  }
  // Demande de transcription (facturée par Zadarma à la minute, voir README).
  if (process.env.ZADARMA_DEMANDER_TRANSCRIPTION !== 'false' && !(await kv.get(`zadarma:transcription:${callIdAvecEnreg}`))) {
    const langue = process.env.ZADARMA_LANGUE || undefined;
    const r = await appelApi('PUT', '/v1/speech_recognition/', { call_id: callIdAvecEnreg, lang: langue }, id);
    await kv.set(`zadarma:transcription:${callIdAvecEnreg}`, r.status ?? 'demandée');
  }
  return { ok: true, enregistrementId: rec.id };
};

// ---------------------------------------------------------------- Transcription + résumé IA
export const CONSIGNES_RESUME = `Tu es l'assistant commercial d'ESME Executive Education (formation continue pour adultes).
On te donne la transcription automatique d'un appel téléphonique entre un conseiller ESME et un interlocuteur.
Rédige en français un résumé sobre en Markdown, sans rien inventer, avec ces rubriques :
**Objet de l'appel**, **Besoins exprimés**, **Formations ou dispositifs évoqués**, **Objections ou freins**,
**Prochaines étapes convenues** (qui fait quoi, quand). Écris « non abordé » si une rubrique est vide.
La transcription peut contenir des erreurs de reconnaissance : signale les passages incertains.`;

export const traiterTranscription = async (callIdAvecEnreg: string) => {
  const id = identifiants();
  if (!id) return { ignore: 'clés Zadarma non renseignées' };
  const rec = await enregistrementParId(callIdAvecEnreg);
  if (!rec) return { ignore: 'enregistrement inconnu' };
  if (rec.status === 'COMPLETED') return { ignore: 'déjà traité' };

  const r = await appelApi('GET', '/v1/speech_recognition/', { call_id: callIdAvecEnreg, return: 'phrases' }, id);
  const etat = String(r.recognitionStatus ?? '').toLowerCase();
  if (r.status !== 'success' || (etat && etat !== 'recognized')) return { enAttente: etat || r.message || 'pas encore prête' };
  const tours = toursDeParole(r);
  if (!tours.length) return { enAttente: 'transcription vide' };
  const texte = transcriptionTexte(tours);

  const ia = await ai.generate({ instructions: CONSIGNES_RESUME, input: texte });
  const resume = ia.success && ia.text ? ia.text : `_Résumé IA indisponible : ${ia.error ?? 'erreur inconnue'}_`;

  await updateRecord('callRecordings', rec.id, {
    status: 'COMPLETED',
    transcript: { source: 'Zadarma', langue: r.lang ?? process.env.ZADARMA_LANGUE ?? null, tours },
    summary: { markdown: resume },
  });

  // Note visible sur la personne, l'affaire et l'entreprise (fil d'activité).
  const call = rec.callId ? await getRecord('calls', rec.callId) : null;
  const cibles = rec.callId ? await findRecords('callTargets', `callId[eq]:"${rec.callId}"`, 10) : [];
  const date = new Date(rec.startedAt ?? Date.now()).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
  const lien = rec.lienEnregistrement?.primaryLinkUrl;
  const note = premier(
    await api.post('/rest/notes', {
      title: `${call?.title ?? 'Appel'} – ${date} – résumé IA`,
      bodyV2: {
        markdown: [
          resume,
          lien ? `\n[Écouter l'enregistrement](${lien}) (lien valable 60 jours)` : '',
          '\n---\n**Transcription automatique**\n',
          texte,
        ].join('\n'),
      },
    }),
  );
  for (const c of cibles) {
    for (const champ of ['targetPersonId', 'targetOpportunityId', 'targetCompanyId']) {
      if (c[champ]) await api.post('/rest/noteTargets', { noteId: note.id, [champ]: c[champ] });
    }
  }
  // Actions (tâches) et brouillon de mail de suivi proposés par l'IA
  const suite = await suiteAppel({ enregistrementId: rec.id, callId: rec.callId ?? null, resume, texte }).catch((e) => ({
    erreur: String(e?.message ?? e),
  }));
  return { ok: true, noteId: note.id, suite };
};
