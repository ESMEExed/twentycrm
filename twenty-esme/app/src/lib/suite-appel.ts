// Après un appel enregistré et transcrit : l'IA propose les actions (tâches) et un brouillon de mail de suivi.
// Le brouillon n'est JAMAIS envoyé seul : le conseiller le relit, le corrige, puis passe son statut à « À envoyer ».
import { ai } from 'twenty-sdk/logic-function';

import { api, creerTache, echeanceParis, findRecords, getRecord } from 'src/lib/crm';
import { ajouterJoursOuvres, estOuvre, fromIso, maintenantParis } from 'src/lib/jours-ouvres';

type Rec = Record<string, any>;

const CONSIGNES = `Tu es l'assistant commercial d'ESME Executive Education (formation continue pour adultes).
On te donne le résumé et la transcription d'un appel entre un conseiller ESME et un interlocuteur.
1. « actions » (une par ligne, « titre | AAAA-MM-JJ » ou « titre | - ») : uniquement les actions que l'ESME doit faire et qui ont été dites ou clairement convenues pendant l'appel
   (ex. envoyer un devis, envoyer un programme, rappeler, fixer un rendez-vous). Titre court à l'infinitif.
   « echeance » au format AAAA-MM-JJ seulement si une date ou un délai a été dit, sinon null. N'invente rien.
2. « objet » et « corps » : un mail de suivi court (120 à 180 mots), en français, vouvoiement, ton professionnel et chaleureux,
   qui remercie pour l'échange, récapitule les points importants et les prochaines étapes.
   N'invente aucun prix, aucune date, aucune promesse. Reprends les délais exactement comme ils ont été dits
   (« d'ici vendredi », « la semaine prochaine ») : n'ajoute jamais de date du calendrier dans le mail.
   Ne commente pas ce qui reste flou ou à préciser : n'écris que ce qui a été dit. Pas de formule de signature (elle est ajoutée ensuite).
   Commence par « Bonjour » suivi de la civilité et du nom si tu les connais, sinon « Bonjour, ».
   Texte brut : paragraphes séparés par une ligne vide, listes avec « - ». Pas d'accolades.
   « mailUtile » = false si l'appel n'a pas abouti à un vrai échange (répondeur, mauvais numéro).`;

// Le format JSON de l'IA de Twenty n'accepte que des champs simples (texte, nombre, oui/non).
const SCHEMA = {
  type: 'object',
  properties: {
    actions: { type: 'string', description: 'Une action par ligne : « titre | AAAA-MM-JJ » ou « titre | - » sans date' },
    mailUtile: { type: 'boolean' },
    objet: { type: 'string' },
    corps: { type: 'string' },
  },
  required: ['actions', 'mailUtile', 'objet', 'corps'],
};

// L'IA transforme parfois « d'ici vendredi » en « d'ici vendredi 25 décembre » : on retire la date si elle n'a pas été dite.
const MOIS = 'janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre';
const JOURS = 'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche';
export const retirerDatesInventees = (mail: string, transcription: string): string =>
  mail.replace(
    new RegExp(
      `(,?\\s*(?:à partir du|à compter du|dès le|avant le|d'ici le|d’ici le|le|du|au)\\s+)?(?:(${JOURS})\\s+)?(\\d{1,2})(?:er)?\\s+(${MOIS})(?:\\s+\\d{4})?`,
      'gi',
    ),
    (tout, prefixe, jour, num, mois) => {
      if (new RegExp(`\\b${num}(?:er)?\\s+${mois}`, 'i').test(transcription)) return tout;
      return jour ? `${prefixe ?? (tout.startsWith(' ') ? ' ' : '')}${jour}` : '';
    },
  );

const premier = (res: any): Rec => (Object.values(res?.data ?? {})[0] as Rec) ?? {};

export const suiteAppel = async (p: {
  enregistrementId: string;
  callId: string | null;
  resume: string;
  texte: string;
  personId?: string | null;
  oppId?: string | null;
}) => {
  const cibles = p.callId ? await findRecords('callTargets', `callId[eq]:"${p.callId}"`, 10) : [];
  const personId = p.personId ?? cibles.find((c) => c.targetPersonId)?.targetPersonId ?? null;
  const oppId = p.oppId ?? cibles.find((c) => c.targetOpportunityId)?.targetOpportunityId ?? null;
  const personne = personId ? await getRecord('people', personId) : null;
  const opp = oppId ? await getRecord('opportunities', oppId) : null;
  const participants = p.callId ? await findRecords('callParticipants', `callId[eq]:"${p.callId}"`, 10) : [];
  const membreId = participants.find((x) => x.workspaceMemberId)?.workspaceMemberId ?? opp?.ownerId ?? null;
  const cible = opp ? { plural: 'opportunities' as const, id: opp.id } : personne ? { plural: 'people' as const, id: personne.id } : undefined;

  const contexte = [
    `Date du jour : ${new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date())} (${maintenantParis().iso})`,
    personne ? `Interlocuteur : ${[personne.name?.firstName, personne.name?.lastName].filter(Boolean).join(' ')}` : '',
    opp ? `Opportunité : ${opp.name}` : '',
    '',
    'Résumé :',
    p.resume,
    '',
    'Transcription :',
    p.texte,
  ].join('\n');
  const ia = await ai.generate({ instructions: CONSIGNES, input: contexte, responseFormat: { type: 'json', schema: SCHEMA as any } });
  const o = (ia.success ? ia.object : null) as { actions?: string; mailUtile?: boolean; objet?: string; corps?: string } | null;
  if (!o) return { ignore: `IA indisponible : ${ia.error ?? 'réponse vide'}` };
  const r = {
    actions: String(o.actions ?? '')
      .split('\n')
      .map((l) => l.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean)
      .map((l) => {
        const [titre, date] = l.split('|').map((x) => x.trim());
        return { titre, echeance: date && date !== '-' ? date : null };
      })
      .filter((a) => a.titre),
    mailUtile: o.mailUtile === true,
    mail: { objet: String(o.objet ?? ''), corps: String(o.corps ?? '') },
  };

  // 1. Une tâche par action convenue
  const now = maintenantParis().iso;
  let taches = 0;
  for (const [i, a] of (r.actions ?? []).slice(0, 6).entries()) {
    let jour = a.echeance && /^\d{4}-\d{2}-\d{2}$/.test(a.echeance) && a.echeance >= now ? a.echeance : ajouterJoursOuvres(now, 1);
    // Échéance un jour férié ou un week-end : le jour ouvré précédent (sans revenir avant demain)
    while (!estOuvre(fromIso(jour)) && jour > now) jour = ajouterJoursOuvres(jour, -1);
    if (jour <= now) jour = ajouterJoursOuvres(now, 1);
    const id = await creerTache({
      titre: `${a.titre}${opp ? ` – ${opp.name}` : ''}`,
      corps: 'Action proposée par l’IA à partir de l’appel (voir la note « résumé IA »). Vérifiez-la avant de la faire.',
      assigneeId: membreId,
      echeance: echeanceParis(jour, 10),
      cible,
      cleUnique: `suite:${p.enregistrementId}:${i}`,
    });
    if (id) taches += 1;
  }

  // 2. Brouillon de mail de suivi, à relire avant envoi
  let brouillon: string | null = null;
  const email = String(personne?.emails?.primaryEmail ?? '').trim();
  if (r.mailUtile && r.mail?.corps && personne && email && !personne.nePlusContacter) {
    const corps = retirerDatesInventees(r.mail.corps.replace(/[{}]/g, ''), p.texte).trim();
    brouillon = premier(
      await api.post('/rest/envoisMail', {
        name: `Suivi d'appel · ${opp?.name ?? [personne.name?.firstName, personne.name?.lastName].filter(Boolean).join(' ')}`.slice(0, 200),
        statut: 'BROUILLON',
        declencheur: 'SUIVI_APPEL',
        codeMail: 'SUIVI_APPEL',
        destinataire: email,
        objet: r.mail.objet.slice(0, 200),
        corps,
        affaireId: opp?.id ?? null,
        contactId: personne.id,
      }),
    ).id ?? null;
    if (brouillon) {
      await creerTache({
        titre: `Relire et envoyer le mail de suivi${opp ? ` – ${opp.name}` : ''}`,
        corps: [
          'L’IA a préparé un brouillon de mail de suivi de l’appel. Il n’est PAS envoyé.',
          '',
          '1. Sur la fiche de l’opportunité, tableau « Mails automatiques et clics », ouvrez la ligne « Suivi d’appel ».',
          '2. Relisez et corrigez l’objet et le texte (champ « Corps »).',
          '3. Passez le statut de « Brouillon à relire » à « À envoyer » : le mail part dans la minute, avec votre signature.',
          '',
          `Objet proposé : ${r.mail.objet}`,
          '',
          corps,
        ].join('\n'),
        assigneeId: membreId,
        echeance: echeanceParis(now, 18),
        cible,
        cleUnique: `suite:${p.enregistrementId}:mail`,
      });
    }
  }
  return { taches, brouillon };
};
