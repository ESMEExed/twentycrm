// Mails automatiques (Inter, Intra, POEI et candidats POEI) : file d'attente (objet « Envoi de mail »), contrôles,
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
import { MODELES } from 'src/data/mails-modeles';
import { type Clic, LIBELLE_LIEN, type LienSuivi, estRobot, score, suivreLiens, temperature } from 'src/lib/clics';
import { api, creerTache, echeanceParis, fermetures, findRecords, getRecord, lireParametres, paramNombre, updateRecord } from 'src/lib/crm';
import { ajouterJoursOuvres, estOuvre, fromIso, joursOuvresEntre, maintenantParis } from 'src/lib/jours-ouvres';
import {
  type Valeurs,
  choisirModele,
  cibleDe,
  dateCourte,
  dateHeureParis,
  dateLongue,
  duree,
  etapeAttendue,
  etapeDe,
  euros,
  habiller,
  lien,
  MAILS_CANDIDAT,
  modaliteRdv,
  PIPELINES_MAILS,
  rendreCorps,
  rendreObjet,
  variablesManquantes,
} from 'src/lib/mails';

type Rec = Record<string, any>;
type Params = Map<string, Rec>;

const LIBELLES: Record<string, Record<string, string>> = {
  civilite: { MADAME: 'Madame', MONSIEUR: 'Monsieur' },
  lieu: { PARIS: 'Paris', LYON: 'Lyon', SITE_CLIENT: 'dans vos locaux' },
  publicPoei: { ACCES_INGENIEUR: 'accès ingénieur', ACCES_TECHNICIEN: 'accès technicien' },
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
// Une seule ligne par opportunité (ou candidature) et déclencheur : un mail ne part jamais deux fois.
const ajouterALaFile = async (cle: string, ligne: Rec): Promise<string | null> => {
  if (await kv.get(cle)) return null;
  const res: any = await api.post('/rest/envoisMail', {
    ...ligne,
    name: String(ligne.name).slice(0, 200),
    statut: 'A_ENVOYER',
    dateEnvoiPrevue: new Date().toISOString(),
  });
  await kv.set(cle, new Date().toISOString());
  return (Object.values(res?.data ?? {})[0] as Rec)?.id ?? null;
};

export const mettreEnFile = (opp: Rec, declencheur: string) =>
  ajouterALaFile(`mailq:${opp.id}:${declencheur}`, {
    name: `${declencheur} · ${opp.name ?? ''}`,
    declencheur,
    affaireId: opp.id,
    contactId: opp.pointOfContactId ?? null,
  });

export const mettreCandidatureEnFile = (cand: Rec, statut: string) =>
  ajouterALaFile(`mailq:${cand.id}:${statut}`, {
    name: `Candidature ${statut} · ${cand.name ?? ''}`,
    declencheur: `CANDIDATURE_${statut}`,
    candidatureId: cand.id,
    contactId: cand.personneId ?? null,
  });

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

const adresse = (a: Rec | null | undefined): string =>
  [a?.addressStreet1, a?.addressStreet2, [a?.addressPostcode, a?.addressCity].filter(Boolean).join(' ')]
    .map((x) => String(x ?? '').trim())
    .filter(Boolean)
    .join(', ');

export const valeursDuMail = async (opp: Rec, personne: Rec | null, p: Params): Promise<{ v: Valeurs; eligibleCpf: boolean }> => {
  const aujourdhui = maintenantParis().iso;
  const entreprise = opp.companyId ? await getRecord('companies', opp.companyId) : null;
  const lignes = opp.id ? await findRecords('lignesFormation', `affaireId[eq]:${opp.id}`, 20) : [];
  const formationsLignes: Rec[] = [];
  for (const l of lignes) {
    if (l.formationId && !formationsLignes.some((f) => f.id === l.formationId)) {
      const f = await getRecord('formations', l.formationId);
      if (f) formationsLignes.push(f);
    }
  }
  const formation = opp.formationId ? await getRecord('formations', opp.formationId) : formationsLignes[0] ?? null;
  const demandees = formationsLignes.length ? formationsLignes : formation ? [formation] : [];
  const besoin = lignes.map((l) => String(l.demandeSurMesure ?? '').trim()).filter(Boolean);
  let posteVise = String(opp.posteVise ?? '').trim();
  if (opp.dispositif === 'POEI' && !posteVise && opp.id) {
    const [offre] = await findRecords('offresEmploi', `affairePoeiId[eq]:${opp.id}`, 1);
    posteVise = String(offre?.name ?? '').trim();
  }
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
    Poste: opp.dispositif === 'POEI' ? posteVise : personne?.jobTitle ?? '',
    'Ville du poste': opp.villePoste ?? '',
    'Nb postes': opp.nbPostes ? String(opp.nbPostes) : '',
    Public: lib('publicPoei', opp.publicPoei),
    'Formations demandées': demandees.length
      ? demandees.map((f) => `- ${f.code ? `${f.code} · ` : ''}${lienFormation(f)}${f.dureeJours ? ` (${duree(f.dureeJours, null)})` : ''}`).join('\n')
      : '- à définir ensemble lors de notre échange',
    Besoin: besoin.map((b) => `- ${b}`).join('\n'),
    'Lieu de réalisation': adresse(opp.lieuRealisation),
    Dates: opp.dateEntreeFormation
      ? `du ${dateLongue(opp.dateEntreeFormation)}${opp.dateFinFormation ? ` au ${dateLongue(opp.dateFinFormation)}` : ''}`
      : session?.dateDebut
        ? `du ${dateLongue(session.dateDebut)} au ${dateLongue(session.dateFin)}`
        : '',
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

// Contrôles communs, mise en forme et envoi. « source » : l'opportunité ou la candidature (clé d'unicité).
type Envoi = {
  ligne: Rec;
  p: Params;
  sourceId: string;
  opp: Rec;
  personne: Rec;
  entreprise: Rec | null;
  code: string;
  particulier: boolean;
  tache: { titre: string; cible: { plural: 'opportunities'; id: string } | undefined } | null;
  valeurs: () => Promise<{ v: Valeurs; eligibleCpf: boolean }>;
  fiches: (Rec | null | undefined)[];
  scorer: boolean; // les clics comptent pour la température de l'opportunité
};

// Adresse publique des liens suivis (route /clic de l'app)
export const baseSuivi = (p: Params): string | null =>
  param(p, 'LIEN_SUIVI_BASE') || process.env.TWENTY_FUNCTIONS_URL?.trim() || null;

const controlerEtEnvoyer = async (e: Envoi): Promise<Resultat> => {
  const { ligne, p, opp, personne, entreprise, code } = e;
  const test = modeTest(p);
  const extra: Rec = { contactId: personne.id, modeTest: test, codeMail: code };

  // Contrôles RGPD et listes
  if (personne.nePlusContacter) return bloquer(ligne.id, 'BLOQUE', 'contact « Ne plus contacter »', extra);
  if (entreprise?.nePasProspecter) return bloquer(ligne.id, 'BLOQUE', 'entreprise « Ne pas prospecter »', extra);
  if (e.particulier && !(personne.consentementProspection && personne.dateConsentement)) {
    if (e.tache) {
      await creerTache({
        titre: `${e.tache.titre} : ${nomComplet(personne.name)}`,
        corps: 'Particulier sans accord pour les mails automatiques : lui écrire vous-même.',
        assigneeId: opp.ownerId,
        echeance: echeanceParis(maintenantParis().iso, 17),
        cible: e.tache.cible,
        cleUnique: `repondre:${e.sourceId}:${code}`,
      });
    }
    return bloquer(ligne.id, 'BLOQUE', 'particulier sans consentement (case + date)', extra);
  }
  const email = emailDe(personne);
  if (!email) return bloquer(ligne.id, 'BLOQUE', 'pas d’adresse mail', extra);
  if (personne.statutEmail === 'NON_REMISE') return bloquer(ligne.id, 'BLOQUE', 'adresse mail « non remise »', extra);
  if (!opp.ownerId) return recente(ligne) ? { statut: 'ATTENTE' } : bloquer(ligne.id, 'BLOQUE', 'pas de porteur (conseiller) sur l’opportunité', extra);

  // Mode test : seules les fiches TEST, et seulement vers une adresse de test
  let destinataire = email;
  if (test) {
    const blanche = listeBlanche(p);
    if (!blanche.length) return bloquer(ligne.id, 'BLOQUE', 'mode test : LISTE_BLANCHE_TEST est vide', extra);
    if (!blanche.includes(email)) {
      // Choix ESME (22/12/2026) : les leads du site internet reçoivent le mail à l'adresse saisie sur le formulaire,
      // même en mode test. Les autres fiches TEST partent vers l'adresse de test ; les contacts réels sont bloqués.
      const leadSite = personne.sourceLead === 'SITE_WEB';
      if (!leadSite) {
        if (!estTest(...e.fiches, personne)) return bloquer(ligne.id, 'BLOQUE', 'mode test : contact réel, aucun envoi', extra);
        destinataire = blanche[0];
      }
    }
  }

  if (await kv.get(`mail:${e.sourceId}:${code}`)) return bloquer(ligne.id, 'ANNULE', `mail ${code} déjà envoyé`, extra);

  // Le mail de confirmation d'un rendez-vous attend que la date soit saisie
  const modele = MODELES[code];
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

  // Mise en forme
  const { v, eligibleCpf } = await e.valeurs();
  const essentiels = [...new Set([...variablesManquantes(modele.objet, v), ...variablesManquantes('{Nom}{Conseiller}', v)])];
  if (modele.lignes.some((l) => l.includes('{Formations proposées}')) && !(v['Formations proposées'] ?? '').trim()) {
    essentiels.push('Formations proposées');
  }
  if (essentiels.length) return bloquer(ligne.id, 'BLOQUE', `informations manquantes : ${essentiels.join(', ')}`, extra);

  let objet = rendreObjet(modele.objet, v);
  const bandeau = test ? `Mail de TEST. Destinataire réel : ${email}. Modèle ${code}.` : undefined;
  if (test) objet = `[TEST CRM] ${objet}`;
  const corps = await suivreLiens(habiller(rendreCorps(modele.lignes, v, eligibleCpf), bandeau), baseSuivi(p), {
    envoiId: ligne.id,
    oppId: e.scorer ? opp.id : null,
    reperes: {
      rdv: v['Lien RDV'],
      simulateur: v['Lien simulateur'],
      catalogue: v['Lien catalogue'],
      questionnaire: v['Lien questionnaire'],
      programmes: [v['Lien programme'], v.Formation, v['Formations proposées'], v['Formations demandées']].join(' '),
      visio: opp.lienVisio?.primaryLinkUrl ?? null,
    },
  });

  await emitEvent({
    eventUniversalIdentifier: MAILS.evenement,
    id: ligne.id,
    properties: { envoiId: ligne.id, destinataire, objet, corps, expediteurMembreId: opp.ownerId },
  });
  await kv.set(`mail:${e.sourceId}:${code}`, new Date().toISOString());
  await updateRecord('envoisMail', ligne.id, {
    ...extra,
    statut: 'ENVOYE',
    motif: null,
    destinataire,
    objet,
    corps,
    dateEnvoi: new Date().toISOString(),
  });
  return { statut: 'ENVOYE' };
};

// Mail d'une étape d'opportunité (Inter, Intra, POEI)
const envoyerAffaire = async (ligne: Rec, p: Params): Promise<Resultat> => {
  const opp = ligne.affaireId ? await getRecord('opportunities', ligne.affaireId) : null;
  if (!opp) return bloquer(ligne.id, 'ANNULE', 'opportunité introuvable');
  const conf = PIPELINES_MAILS[opp.dispositif];
  if (!conf) return bloquer(ligne.id, 'ANNULE', `pas de mails automatiques pour le dispositif ${opp.dispositif}`);
  const attendue = etapeAttendue(opp.dispositif, ligne.declencheur);
  if (etapeDe(opp) !== attendue) return bloquer(ligne.id, 'ANNULE', `l'opportunité n'est plus à l'étape ${attendue}`);

  const personne = opp.pointOfContactId ? await getRecord('people', opp.pointOfContactId) : null;
  if (!personne) return recente(ligne) ? { statut: 'ATTENTE' } : bloquer(ligne.id, 'BLOQUE', 'aucun contact principal sur l’opportunité');
  const entreprise = opp.companyId ? await getRecord('companies', opp.companyId) : null;
  const cible = cibleDe(personne);
  const choix = choisirModele(opp.dispositif, ligne.declencheur, {
    cible,
    surMesure: opp.surMesure === true,
    froid: personne.sourceLead === 'PROSPECTION_SORTANTE',
  });
  if ('refus' in choix) return bloquer(ligne.id, 'BLOQUE', choix.refus, { contactId: personne.id });

  const r = await controlerEtEnvoyer({
    ligne,
    p,
    sourceId: opp.id,
    opp,
    personne,
    entreprise,
    code: choix.code,
    particulier: cible !== 'ENTREPRISE',
    tache: ligne.declencheur === 'LEAD' ? { titre: 'Répondre à la demande', cible: { plural: 'opportunities', id: opp.id } } : null,
    valeurs: () => valeursDuMail(opp, personne, p),
    fiches: [opp],
    scorer: true,
  });
  if (r.statut === 'ENVOYE') {
    // Premier mail d'un lead : l'opportunité passe seule à l'étape « contacté » de son pipeline
    const maj: Rec = { dateDernierContact: new Date().toISOString() };
    const suivante = conf.apresPremierMail[ligne.declencheur];
    if (suivante) maj[conf.champ] = suivante;
    await updateRecord('opportunities', opp.id, maj);
  }
  return r;
};

// Mail au candidat d'une POEI, selon le statut de sa candidature
const envoyerCandidature = async (ligne: Rec, p: Params): Promise<Resultat> => {
  const cand = await getRecord('candidatures', ligne.candidatureId);
  if (!cand) return bloquer(ligne.id, 'ANNULE', 'candidature introuvable');
  const statut = String(ligne.declencheur).replace(/^CANDIDATURE_/, '');
  if ((cand.statut ?? 'A_QUALIFIER') !== statut) return bloquer(ligne.id, 'ANNULE', 'le statut de la candidature a changé');
  const code = MAILS_CANDIDAT[statut];
  if (!code || !MODELES[code]) return bloquer(ligne.id, 'BLOQUE', `pas de mail pour le statut ${statut}`);

  const personne = cand.personneId ? await getRecord('people', cand.personneId) : null;
  if (!personne) return bloquer(ligne.id, 'BLOQUE', 'aucun candidat sur la candidature');
  const poste = cand.posteId ? await getRecord('offresEmploi', cand.posteId) : null;
  if (!poste) return bloquer(ligne.id, 'BLOQUE', 'aucun poste POEI sur la candidature', { contactId: personne.id });
  const opp = poste.affairePoeiId ? await getRecord('opportunities', poste.affairePoeiId) : null;
  if (!opp) return bloquer(ligne.id, 'BLOQUE', 'le poste POEI n’est relié à aucune opportunité POEI (il faut un porteur)', { contactId: personne.id });
  const entreprise = poste.entrepriseId ? await getRecord('companies', poste.entrepriseId) : null;
  await updateRecord('envoisMail', ligne.id, { affaireId: opp.id });

  return controlerEtEnvoyer({
    ligne,
    p,
    sourceId: cand.id,
    opp,
    personne,
    entreprise: null, // « Ne pas prospecter » vise la prospection de l'entreprise, pas les réponses aux candidats
    code,
    particulier: true,
    tache: { titre: 'Écrire au candidat', cible: { plural: 'opportunities', id: opp.id } },
    valeurs: async () => {
      const r = await valeursDuMail(opp, personne, p);
      r.v.Poste = String(poste.name ?? '').trim() || r.v.Poste;
      r.v['Ville du poste'] = String(poste.ville ?? '').trim() || r.v['Ville du poste'];
      r.v.Entreprise = entreprise?.name ?? r.v.Entreprise;
      return r;
    },
    fiches: [opp, cand],
    scorer: false,
  });
};

export const envoyerLigne = async (ligne: Rec, p: Params): Promise<Resultat> => {
  if (!modeTest(p) && !dansFenetre(p)) return { statut: 'ATTENTE' };
  // Verrou : l'envoi immédiat et le passage toutes les 5 minutes ne traitent jamais la même ligne en même temps
  const verrou = `verrou:${ligne.id}`;
  const pris = await kv.get<string>(verrou);
  if (pris && Date.now() - new Date(pris).getTime() < 120_000) return { statut: 'ATTENTE' };
  await kv.set(verrou, new Date().toISOString());
  if (ligne.declencheur === 'SUIVI_APPEL') return envoyerSuiviAppel(ligne, p);
  return ligne.candidatureId ? envoyerCandidature(ligne, p) : envoyerAffaire(ligne, p);
};

// Mail de suivi d'appel préparé par l'IA, relu et validé par le conseiller (statut passé à « À envoyer »).
// Pas de contrôle de consentement : c'est un mail écrit pour une personne après un échange, pas une séquence automatique.
const envoyerSuiviAppel = async (ligne: Rec, p: Params): Promise<Resultat> => {
  const opp = ligne.affaireId ? await getRecord('opportunities', ligne.affaireId) : null;
  const personne = ligne.contactId ? await getRecord('people', ligne.contactId) : null;
  if (!opp || !personne) return bloquer(ligne.id, 'BLOQUE', 'il faut une opportunité et un contact sur la ligne');
  const extra: Rec = { modeTest: modeTest(p) };
  if (personne.nePlusContacter) return bloquer(ligne.id, 'BLOQUE', 'contact « Ne plus contacter »', extra);
  const entreprise = opp.companyId ? await getRecord('companies', opp.companyId) : null;
  if (entreprise?.nePasProspecter) return bloquer(ligne.id, 'BLOQUE', 'entreprise « Ne pas prospecter »', extra);
  const email = String(ligne.destinataire || emailDe(personne)).trim();
  if (!email) return bloquer(ligne.id, 'BLOQUE', 'pas d’adresse mail', extra);
  if (!opp.ownerId) return bloquer(ligne.id, 'BLOQUE', 'pas de porteur (conseiller) sur l’opportunité', extra);
  if (await kv.get(`mail:${ligne.id}:SUIVI_APPEL`)) return bloquer(ligne.id, 'ANNULE', 'déjà envoyé', extra);
  const objet = String(ligne.objet ?? '').trim();
  const texte = String(ligne.corps ?? '').replace(/[{}]/g, '').trim();
  if (!objet || !texte) return bloquer(ligne.id, 'BLOQUE', 'objet ou texte vide', extra);

  const { v } = await valeursDuMail(opp, personne, p);
  const signature = [v.Conseiller, [v.Fonction, 'ESME Executive Education'].filter(Boolean).join(', '), v['Tél. conseiller']]
    .filter(Boolean)
    .join('\n');
  const html = await suivreLiens(habiller(rendreCorps([texte, '', signature], {}, false)), baseSuivi(p), {
    envoiId: ligne.id,
    oppId: opp.id,
    reperes: { rdv: v['Lien RDV'], catalogue: v['Lien catalogue'], programmes: [v['Lien programme'], v.Formation].join(' ') },
  });
  await emitEvent({
    eventUniversalIdentifier: MAILS.evenement,
    id: ligne.id,
    properties: { envoiId: ligne.id, destinataire: email, objet, corps: html, expediteurMembreId: opp.ownerId },
  });
  await kv.set(`mail:${ligne.id}:SUIVI_APPEL`, new Date().toISOString());
  await updateRecord('envoisMail', ligne.id, { ...extra, statut: 'ENVOYE', motif: null, destinataire: email, dateEnvoi: new Date().toISOString() });
  await updateRecord('opportunities', opp.id, { dateDernierContact: new Date().toISOString() });
  return { statut: 'ENVOYE' };
};

// Envoi immédiat juste après la mise en file (quelques secondes pour laisser arriver les autres données,
// par exemple le contact ou le conseiller enregistrés par le site). En cas d'échec, le passage toutes les 5 minutes reprend.
export const envoyerMaintenant = async (id: string | null): Promise<Resultat | null> => {
  if (!id) return null;
  await new Promise((r) => setTimeout(r, 8000));
  const ligne = await getRecord('envoisMail', id);
  if (!ligne || ligne.statut !== 'A_ENVOYER') return null;
  try {
    return await envoyerLigne(ligne, await lireParametres());
  } catch {
    return null;
  }
};

const recente = (ligne: Rec) => Date.now() - new Date(ligne.createdAt ?? 0).getTime() < 15 * 60_000;

// ---------------------------------------------------------------- Relances (une fois par jour)
export const calculerRelances = async (p: Params): Promise<number> => {
  const now = maintenantParis();
  const ferm = fermetures(p);
  let n = 0;
  for (const [dispositif, conf] of Object.entries(PIPELINES_MAILS)) {
    const etapes = [...new Set(Object.values(conf.relances).map((r) => r.etape))];
    if (!etapes.length) continue;
    const opps = await findRecords('opportunities', `and(dispositif[eq]:${dispositif},${conf.champ}[in]:[${etapes.join(',')}])`, 200);
    for (const opp of opps) {
      const envoyes = await findRecords('envoisMail', `and(affaireId[eq]:${opp.id},statut[eq]:ENVOYE)`, 50);
      for (const [declencheur, r] of Object.entries(conf.relances)) {
        if (opp[conf.champ] !== r.etape) continue;
        const source = envoyes
          .filter((e) => r.apres.includes(e.codeMail))
          .sort((a, b) => String(b.dateEnvoi).localeCompare(String(a.dateEnvoi)))[0];
        if (!source?.dateEnvoi) continue;
        const depuis = maintenantParis(new Date(source.dateEnvoi)).iso;
        if (joursOuvresEntre(depuis, now.iso, ferm) < r.jours) continue;
        if (await mettreEnFile(opp, declencheur)) n += 1;
      }
    }
  }
  return n;
};

// ---------------------------------------------------------------- Clics et lead chaud
const ETAPES_FERMEES = new Set([
  'GAGNE', 'SESSION_CONFIRMEE', 'PLANIFICATION', 'SOURCING', 'ENTREE_FORMATION', 'FIN_FORMATION',
  'EMBAUCHES_CONFIRMEES', 'FACTURE', 'PERDU',
]);

export const enregistrerClic = async (l: LienSuivi, p: Params, maintenant = new Date()): Promise<string> => {
  if (estRobot(l.envoyeLe, maintenant)) return 'ignoré (robot de sécurité)';
  const iso = maintenant.toISOString();
  const envoi = await getRecord('envoisMail', l.envoiId);
  if (envoi) {
    const ligneLien = `${LIBELLE_LIEN[l.type]} : ${l.url}`;
    const deja = String(envoi.liensCliques ?? '');
    await updateRecord('envoisMail', l.envoiId, {
      nbClics: (Number(envoi.nbClics) || 0) + 1,
      dateDernierClic: iso,
      liensCliques: deja.includes(ligneLien) ? deja : [deja, ligneLien].filter(Boolean).join('\n'),
    });
  }
  if (!l.oppId) return 'noté';
  const cle = `clics:${l.oppId}`;
  const clics = [...((await kv.get<Clic[]>(cle)) ?? []), { date: iso, type: l.type, url: l.url }].slice(-50);
  await kv.set(cle, clics);
  const opp = await getRecord('opportunities', l.oppId);
  if (!opp) return 'noté';
  const pts = score(clics, maintenant);
  const temp = temperature(pts);
  await updateRecord('opportunities', opp.id, { scoreInteret: pts, temperature: temp, dateDernierClic: iso });

  if (temp === 'CHAUD' && !ETAPES_FERMEES.has(etapeDe(opp) ?? '')) {
    const personne = opp.pointOfContactId ? await getRecord('people', opp.pointOfContactId) : null;
    const tel = personne?.phones?.primaryPhoneNumber
      ? `${personne.phones.primaryPhoneCallingCode ?? ''} ${personne.phones.primaryPhoneNumber}`.trim()
      : 'pas de numéro sur la fiche';
    const depuis = maintenant.getTime() - 14 * 86_400_000;
    const recents = clics
      .filter((c) => new Date(c.date).getTime() >= depuis)
      .map((c) => `- ${new Date(c.date).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} : ${LIBELLE_LIEN[c.type]} (${c.url})`);
    const rdv = clics.some((c) => c.type === 'RDV');
    const now = maintenantParis(maintenant);
    const ouvre = estOuvre(fromIso(now.iso), fermetures(p));
    await creerTache({
      titre: `Lead chaud : appeler ${nomComplet(personne?.name) || 'le contact'} (${opp.name})`,
      corps: [
        `Score d'intérêt : ${pts} points sur 14 jours (chaud à partir de 5).`,
        `Téléphone : ${tel}`,
        '',
        rdv
          ? 'Le contact a cliqué sur le lien de prise de RDV : vérifiez s’il a réservé un créneau, sinon appelez-le pour en fixer un.'
          : 'Le contact a ouvert plusieurs liens : appelez-le aujourd’hui pour proposer un rendez-vous.',
        '',
        'Clics récents :',
        ...recents,
      ].join('\n'),
      assigneeId: opp.ownerId,
      // Le jour même si le clic arrive avant 16 h un jour ouvré, sinon le jour ouvré suivant à 10 h
      echeance: ouvre && now.heure < 16 ? echeanceParis(now.iso, 18) : echeanceParis(ajouterJoursOuvres(now.iso, 1, fermetures(p)), 10),
      cible: { plural: 'opportunities', id: opp.id },
      cleUnique: `chaud:${opp.id}:${Math.floor(maintenant.getTime() / (14 * 86_400_000))}`,
    });
    return 'lead chaud';
  }
  return temp;
};

// Une fois par jour : les leads sans nouveau clic refroidissent
export const refroidir = async (): Promise<number> => {
  let n = 0;
  const opps = await findRecords('opportunities', 'temperature[in]:[CHAUD,TIEDE]', 200);
  for (const opp of opps) {
    const pts = score((await kv.get<Clic[]>(`clics:${opp.id}`)) ?? []);
    const temp = temperature(pts);
    if (temp !== opp.temperature || pts !== opp.scoreInteret) {
      await updateRecord('opportunities', opp.id, { scoreInteret: pts, temperature: temp });
      n += 1;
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
    bilan.refroidis = await refroidir();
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
  bilan.suivi = baseSuivi(p) ? 'actif' : 'inactif (adresse publique inconnue)';
  return bilan;
};
