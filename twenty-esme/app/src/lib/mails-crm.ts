// Mails automatiques du pipeline Inter : file d'attente (objet « Envoi de mail »), contrôles,
// mise en forme avec les données du CRM, puis envoi par le workflow « Envoi des mails automatiques ».
//
// Contrôles avant chaque envoi (sinon la ligne passe en « Bloqué » avec le motif) :
// - contact « Ne plus contacter », entreprise « Ne pas prospecter », adresse absente ou non remise ;
// - particulier sans consentement (case + date) ;
// - prospection à froid vers un particulier ;
// - MODE_TEST = 1 : seules les fiches TEST partent, et uniquement vers LISTE_BLANCHE_TEST ;
// - hors mode test : du lundi au vendredi ouvré, dans la fenêtre ENVOI_FENETRE (heure de Paris).
import { emitEvent, kv } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { MAILS_INTER } from 'src/data/mails-inter';
import { api, creerTache, echeanceParis, fermetures, findRecords, getRecord, lireParametres, paramNombre, updateRecord } from 'src/lib/crm';
import { estOuvre, fromIso, joursOuvresEntre, maintenantParis } from 'src/lib/jours-ouvres';
import {
  type Valeurs,
  choisirModele,
  cibleDe,
  dateCourte,
  dateHeureParis,
  dateLongue,
  duree,
  etapeAttendue,
  euros,
  habiller,
  lien,
  modaliteRdv,
  RELANCES,
  type Relance,
  rendreCorps,
  rendreObjet,
  variablesManquantes,
} from 'src/lib/mails';

type Rec = Record<string, any>;
type Params = Map<string, Rec>;

const LIBELLES: Record<string, Record<string, string>> = {
  civilite: { MADAME: 'Madame', MONSIEUR: 'Monsieur' },
  lieu: { PARIS: 'Paris', LYON: 'Lyon', SITE_CLIENT: 'dans vos locaux' },
  creneau: { JOURNEE: 'journée complète', MATIN: 'matin', APRES_MIDI: 'après-midi' },
  domaine: {
    ENERGIES_SERVICES: 'énergies & services',
    INDUSTRIE: 'industrie',
    NUMERIQUE: 'numérique',
    MANAGEMENT_TRANSFORMATION: 'management de la transformation',
  },
  statutPro: {
    DEMANDEUR_EMPLOI: "demandeur d'emploi",
    SALARIE: 'salarié',
    INTERIMAIRE: 'intérimaire',
    INDEPENDANT: 'indépendant',
    GERANT: 'gérant',
    AUTRE: 'autre situation',
  },
  opco: {
    AKTO: 'AKTO', CONSTRUCTYS: 'Constructys', ATLAS: 'Atlas', OPCO_2I: 'OPCO 2i', OPCO_EP: 'OPCO EP',
    OPCOMMERCE: "L'Opcommerce", UNIFORMATION: 'Uniformation', AFDAS: 'AFDAS', OCAPIAT: 'OCAPIAT',
    OPCO_MOBILITES: 'OPCO Mobilités', OPCO_SANTE: 'OPCO Santé',
  },
};
const lib = (champ: string, v?: string | null) => (v ? LIBELLES[champ]?.[v] ?? '' : '');

const param = (p: Params, cle: string) => String(p.get(cle)?.valeur ?? '').trim();
export const listeBlanche = (p: Params): string[] =>
  param(p, 'LISTE_BLANCHE_TEST').split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean);
export const modeTest = (p: Params) => paramNombre(p, 'MODE_TEST', 1) !== 0;

const emailDe = (personne: Rec | null): string => String(personne?.emails?.primaryEmail ?? '').trim().toLowerCase();
const estTest = (...recs: (Rec | null | undefined)[]) =>
  recs.some((r) => r?.donneeTest === true || /\bTEST\b/.test(JSON.stringify(r?.name ?? '')));
const nomComplet = (n: any) => [n?.firstName, n?.lastName].filter(Boolean).join(' ').trim();

// ---------------------------------------------------------------- File d'attente
// Une seule ligne par opportunité et déclencheur (un mail ne part jamais deux fois).
export const mettreEnFile = async (opp: Rec, declencheur: string): Promise<string | null> => {
  const cle = `mailq:${opp.id}:${declencheur}`;
  if (await kv.get(cle)) return null;
  const res: any = await api.post('/rest/envoisMail', {
    name: `${declencheur} · ${opp.name ?? ''}`.slice(0, 200),
    statut: 'A_ENVOYER',
    declencheur,
    affaireId: opp.id,
    contactId: opp.pointOfContactId ?? null,
    dateEnvoiPrevue: new Date().toISOString(),
  });
  await kv.set(cle, new Date().toISOString());
  return (Object.values(res?.data ?? {})[0] as Rec)?.id ?? null;
};

// ---------------------------------------------------------------- Données du mail
const prochainesSessions = async (formationId: string, aujourdhui: string, n = 3): Promise<Rec[]> => {
  const rows = await findRecords(
    'sessionsFormation',
    `and(formationId[eq]:${formationId},dateDebut[gte]:${aujourdhui},statut[in]:[PLANIFIEE,CONFIRMEE])`,
    50,
  );
  return rows
    .filter((s) => s.typeSession !== 'INTRA')
    .sort((a, b) => String(a.dateDebut).localeCompare(String(b.dateDebut)))
    .slice(0, n);
};

const ligneSession = (s: Rec) => {
  const places = typeof s.placesRestantes === 'number' ? ` (${s.placesRestantes} place${s.placesRestantes > 1 ? 's' : ''})` : '';
  return `- ${lib('lieu', s.lieu) || 'lieu à préciser'} : du ${dateCourte(s.dateDebut)} au ${dateCourte(s.dateFin)}${places}`;
};

const lienFormation = (f: Rec) => lien(f?.lienProgramme?.primaryLinkUrl, f?.name ?? f?.code ?? '');

const formationsDuDomaine = async (domaines: string[], premiere: Rec | null, aujourdhui: string): Promise<string> => {
  const choisies: Rec[] = premiere ? [premiere] : [];
  if (domaines.length) {
    const candidates = await findRecords('formations', `and(domaine[in]:[${domaines.join(',')}],ouvertInter[eq]:true)`, 100);
    for (const f of candidates) {
      if (choisies.length >= 3) break;
      if (choisies.some((c) => c.id === f.id)) continue;
      const [s] = await prochainesSessions(f.id, aujourdhui, 1);
      if (s) choisies.push({ ...f, _session: s });
    }
  }
  const lignes = [];
  for (const f of choisies) {
    const s = f._session ?? (await prochainesSessions(f.id, aujourdhui, 1))[0];
    const d = duree(f.dureeJours, null);
    lignes.push(
      `- ${f.code ? `${f.code} · ` : ''}${lienFormation(f)}${d ? ` (${d})` : ''}` +
        (s ? ` · prochaine session : ${lib('lieu', s.lieu)}, ${dateCourte(s.dateDebut)}` : ''),
    );
  }
  return lignes.join('\n');
};

const lienCatalogue = (p: Params, domaine?: string | null) => {
  const duDomaine = domaine ? param(p, `LIEN_CATALOGUE_${domaine}`) : '';
  if (duDomaine) return lien(duDomaine, `catalogue ${lib('domaine', domaine)}`);
  const general = param(p, 'LIEN_CATALOGUE_GENERAL');
  return general ? lien(general, 'notre catalogue') : '';
};

export const valeursDuMail = async (opp: Rec, personne: Rec | null, p: Params): Promise<{ v: Valeurs; eligibleCpf: boolean }> => {
  const aujourdhui = maintenantParis().iso;
  const entreprise = opp.companyId ? await getRecord('companies', opp.companyId) : null;
  const formation = opp.formationId ? await getRecord('formations', opp.formationId) : null;
  const session = opp.sessionId ? await getRecord('sessionsFormation', opp.sessionId) : null;
  const [conseiller] = opp.ownerId ? await findRecords('conseillers', `membreId[eq]:${opp.ownerId}`, 1) : [];
  const membre = opp.ownerId ? await getRecord('workspaceMembers', opp.ownerId) : null;

  const domaines: string[] = formation?.domaine ? [formation.domaine] : entreprise?.domaineEsme ?? [];
  const sessions = formation ? await prochainesSessions(formation.id, aujourdhui) : [];
  const fonction = String(conseiller?.fonction ?? '').trim() || 'Conseil en formation';
  const tel = conseiller?.telephone?.primaryPhoneNumber
    ? `${conseiller.telephone.primaryPhoneCallingCode ?? ''} ${conseiller.telephone.primaryPhoneNumber}`.trim()
    : '';
  const civilite = lib('civilite', personne?.civilite);
  const statut = personne?.statutPro;
  const urlRdv = conseiller?.lienBookings?.primaryLinkUrl;
  const telContact = personne?.phones?.primaryPhoneNumber
    ? `${personne.phones.primaryPhoneCallingCode ?? ''} ${personne.phones.primaryPhoneNumber}`.trim()
    : '';

  const v: Valeurs = {
    Civilité: civilite || personne?.name?.firstName || '',
    Prénom: personne?.name?.firstName ?? '',
    Nom: personne?.name?.lastName ?? '',
    Poste: personne?.jobTitle ?? '',
    Entreprise: entreprise?.name ?? '',
    Secteur: entreprise?.secteur ?? '',
    OPCO: lib('opco', entreprise?.opco),
    Formation: formation ? lienFormation(formation) : '',
    'Code formation': formation?.code ?? '',
    Durée: duree(formation?.dureeJours, formation?.dureeHeures),
    'Prix inter': euros(formation?.prixInter),
    'Prochaines sessions': sessions.length ? sessions.map(ligneSession).join('\n') : '- nouvelles dates en préparation : je vous les communique dès leur ouverture',
    'Date début': dateLongue(session?.dateDebut),
    'Date fin': dateLongue(session?.dateFin),
    Lieu: lib('lieu', session?.lieu),
    Salle: session?.salle ?? '',
    Créneau: lib('creneau', session?.creneau),
    Formateur: session?.formateur ?? '',
    'Nb participants': opp.nbParticipants ? String(opp.nbParticipants) : '',
    Montant: euros(opp.amount),
    'Réf. devis': opp.refDevisQueoval ?? '',
    Financeur: statut === 'DEMANDEUR_EMPLOI' ? 'France Travail' : statut === 'SALARIE' ? 'votre employeur' : 'votre fonds de formation',
    Domaine: domaines.map((d) => lib('domaine', d)).filter(Boolean).join(' et '),
    'Formations proposées': await formationsDuDomaine(domaines, formation, aujourdhui),
    Statut: lib('statutPro', statut),
    'Lien programme': formation?.lienProgramme?.primaryLinkUrl
      ? lien(formation.lienProgramme.primaryLinkUrl, `programme ${formation.code ?? ''} (PDF)`.replace('  ', ' '))
      : '',
    'Lien catalogue': lienCatalogue(p, domaines[0]),
    'Lien RDV': urlRdv ? lien(urlRdv, 'réserver un créneau') : '',
    'Lien simulateur': param(p, 'LIEN_SIMULATEUR_PDC') ? lien(param(p, 'LIEN_SIMULATEUR_PDC'), 'accéder au simulateur') : '',
    'Lien questionnaire': param(p, 'LIEN_QUESTIONNAIRE_SATISFACTION')
      ? lien(param(p, 'LIEN_QUESTIONNAIRE_SATISFACTION'), 'répondre au questionnaire')
      : '',
    Conseiller: nomComplet(membre?.name) || String(conseiller?.name ?? ''),
    Fonction: fonction,
    fonction: fonction.charAt(0).toLowerCase() + fonction.slice(1),
    'Tél. conseiller': tel,
    'Date RDV': dateHeureParis(opp.dateRdv),
    'Modalité RDV': modaliteRdv(opp.modeRdv, opp.lienVisio?.primaryLinkUrl, opp.lieuRdv, telContact),
  };
  return { v, eligibleCpf: formation?.eligibleCpf === true };
};

// ---------------------------------------------------------------- Envoi d'une ligne de la file
type Resultat = { statut: 'ENVOYE' | 'BLOQUE' | 'ANNULE' | 'ATTENTE'; motif?: string };

const bloquer = async (id: string, statut: 'BLOQUE' | 'ANNULE', motif: string, extra: Rec = {}): Promise<Resultat> => {
  await updateRecord('envoisMail', id, { statut, motif, ...extra });
  return { statut, motif };
};

export const dansFenetre = (p: Params, now = maintenantParis()): boolean => {
  const [debut, fin] = (param(p, 'ENVOI_FENETRE') || '08:30-10:00').split('-').map((h) => {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + (mm || 0);
  });
  const t = now.heure * 60 + now.minute;
  return estOuvre(fromIso(now.iso), fermetures(p)) && t >= debut && t < fin;
};

export const envoyerLigne = async (ligne: Rec, p: Params): Promise<Resultat> => {
  const test = modeTest(p);
  if (!test && !dansFenetre(p)) return { statut: 'ATTENTE' };

  const opp = ligne.affaireId ? await getRecord('opportunities', ligne.affaireId) : null;
  if (!opp) return bloquer(ligne.id, 'ANNULE', 'opportunité introuvable');
  if (opp.dispositif !== 'INTER') return bloquer(ligne.id, 'ANNULE', "l'opportunité n'est plus en Inter");
  const attendue = etapeAttendue(ligne.declencheur);
  if (opp.etapeInter !== attendue) return bloquer(ligne.id, 'ANNULE', `l'opportunité n'est plus à l'étape ${attendue}`);

  const personne = opp.pointOfContactId ? await getRecord('people', opp.pointOfContactId) : null;
  if (!personne) return bloquer(ligne.id, 'BLOQUE', 'aucun contact principal sur l’opportunité');
  const extra = { contactId: personne.id, modeTest: test };
  const entreprise = opp.companyId ? await getRecord('companies', opp.companyId) : null;
  const cible = cibleDe(personne);
  const choix = choisirModele(ligne.declencheur, cible);
  if ('refus' in choix) return bloquer(ligne.id, 'BLOQUE', choix.refus, extra);
  const code = choix.code;
  Object.assign(extra, { codeMail: code });

  // Contrôles RGPD et listes
  if (personne.nePlusContacter) return bloquer(ligne.id, 'BLOQUE', 'contact « Ne plus contacter »', extra);
  if (entreprise?.nePasProspecter) return bloquer(ligne.id, 'BLOQUE', 'entreprise « Ne pas prospecter »', extra);
  if (cible !== 'ENTREPRISE' && !(personne.consentementProspection && personne.dateConsentement)) {
    if (ligne.declencheur === 'LEAD') {
      await creerTache({
        titre: `Répondre à la demande : ${nomComplet(personne.name)}`,
        corps: "Particulier sans consentement aux mails automatiques : répondre vous-même à sa demande.",
        assigneeId: opp.ownerId,
        echeance: echeanceParis(maintenantParis().iso, 17),
        cible: { plural: 'opportunities', id: opp.id },
        cleUnique: `repondre:${opp.id}`,
      });
    }
    return bloquer(ligne.id, 'BLOQUE', 'particulier sans consentement (case + date)', extra);
  }
  const email = emailDe(personne);
  if (!email) return bloquer(ligne.id, 'BLOQUE', 'pas d’adresse mail', extra);
  if (personne.statutEmail === 'NON_REMISE') return bloquer(ligne.id, 'BLOQUE', 'adresse mail « non remise »', extra);
  if (!opp.ownerId) return bloquer(ligne.id, 'BLOQUE', 'pas de porteur (conseiller) sur l’opportunité', extra);

  // Mode test : seules les fiches TEST, et seulement vers une adresse de test
  let destinataire = email;
  if (test) {
    const blanche = listeBlanche(p);
    if (!blanche.length) return bloquer(ligne.id, 'BLOQUE', 'mode test : LISTE_BLANCHE_TEST est vide', extra);
    if (!blanche.includes(email)) {
      if (!estTest(opp, personne)) return bloquer(ligne.id, 'BLOQUE', 'mode test : contact réel, aucun envoi', extra);
      destinataire = blanche[0];
    }
  }

  if (await kv.get(`mail:${opp.id}:${code}`)) return bloquer(ligne.id, 'ANNULE', `mail ${code} déjà envoyé`, extra);

  // Mise en forme
  const modele = MAILS_INTER[code];
  if (modele.lignes.some((l) => l.includes('{Date RDV}')) && !opp.dateRdv) {
    await creerTache({
      titre: `Renseigner la date du RDV : ${opp.name}`,
      corps: 'Le mail de confirmation du rendez-vous attend la date et l’heure, le type de RDV (téléphone, visio, présentiel) et le lien de connexion ou l’adresse. Il partira dès que la date est remplie.',
      assigneeId: opp.ownerId,
      echeance: echeanceParis(maintenantParis().iso, 17),
      cible: { plural: 'opportunities', id: opp.id },
      cleUnique: `daterdv:${opp.id}`,
    });
    return { statut: 'ATTENTE' };
  }
  const { v, eligibleCpf } = await valeursDuMail(opp, personne, p);
  const essentiels = [...new Set([...variablesManquantes(modele.objet, v), ...variablesManquantes('{Nom}{Conseiller}', v)])];
  if (code === 'INTER_MAIL_3' && !(v['Formations proposées'] ?? '').trim()) essentiels.push('Formations proposées');
  if (essentiels.length) return bloquer(ligne.id, 'BLOQUE', `informations manquantes : ${essentiels.join(', ')}`, extra);

  let objet = rendreObjet(modele.objet, v);
  const bandeau = test ? `Mail de TEST. Destinataire réel : ${email}. Modèle ${code}.` : undefined;
  if (test) objet = `[TEST CRM] ${objet}`;
  const corps = habiller(rendreCorps(modele.lignes, v, eligibleCpf), bandeau);

  await emitEvent({
    eventUniversalIdentifier: MAILS.evenement,
    id: ligne.id,
    properties: { envoiId: ligne.id, destinataire, objet, corps, expediteurMembreId: opp.ownerId },
  });
  await kv.set(`mail:${opp.id}:${code}`, new Date().toISOString());
  await updateRecord('envoisMail', ligne.id, {
    ...extra,
    statut: 'ENVOYE',
    motif: null,
    destinataire,
    objet,
    corps,
    dateEnvoi: new Date().toISOString(),
  });

  // Premier mail d'un lead : l'opportunité passe seule en « Contacté »
  const maj: Rec = { dateDernierContact: new Date().toISOString() };
  if (ligne.declencheur === 'LEAD' || ligne.declencheur === 'LEAD_IDENTIFIE') maj.etapeInter = 'CONTACTE';
  await updateRecord('opportunities', opp.id, maj);
  return { statut: 'ENVOYE' };
};

// ---------------------------------------------------------------- Relances (une fois par jour)
export const calculerRelances = async (p: Params): Promise<number> => {
  const now = maintenantParis();
  const ferm = fermetures(p);
  let n = 0;
  const opps = await findRecords('opportunities', 'and(dispositif[eq]:INTER,etapeInter[in]:[CONTACTE,DEVIS_ENVOYE])', 200);
  for (const opp of opps) {
    const envoyes = await findRecords('envoisMail', `and(affaireId[eq]:${opp.id},statut[eq]:ENVOYE)`, 50);
    for (const [declencheur, r] of Object.entries(RELANCES) as [Relance, (typeof RELANCES)[Relance]][]) {
      if (opp.etapeInter !== r.etape) continue;
      const source = envoyes
        .filter((e) => (r.apres as readonly string[]).includes(e.codeMail))
        .sort((a, b) => String(b.dateEnvoi).localeCompare(String(a.dateEnvoi)))[0];
      if (!source?.dateEnvoi) continue;
      const depuis = maintenantParis(new Date(source.dateEnvoi)).iso;
      if (joursOuvresEntre(depuis, now.iso, ferm) < r.jours) continue;
      if (await mettreEnFile(opp, declencheur)) n += 1;
    }
  }
  return n;
};

// ---------------------------------------------------------------- Passage de la file
export const traiterFile = async (forcerRelances = false): Promise<Rec> => {
  const p = await lireParametres();
  const bilan: Rec = { relances: 0, ENVOYE: 0, BLOQUE: 0, ANNULE: 0, ATTENTE: 0 };
  const now = maintenantParis();
  if (forcerRelances || ((modeTest(p) || dansFenetre(p)) && !(await kv.get(`relances:${now.iso}`)))) {
    bilan.relances = await calculerRelances(p);
    await kv.set(`relances:${now.iso}`, new Date().toISOString());
  }
  const file = await findRecords('envoisMail', `and(statut[eq]:A_ENVOYER,dateEnvoiPrevue[lte]:${new Date().toISOString()})`, 30);
  for (const ligne of file) {
    try {
      const r = await envoyerLigne(ligne, p);
      bilan[r.statut] += 1;
    } catch (e: any) {
      await updateRecord('envoisMail', ligne.id, { statut: 'BLOQUE', motif: `erreur : ${String(e?.message ?? e).slice(0, 300)}` });
      bilan.BLOQUE += 1;
    }
  }
  return bilan;
};
