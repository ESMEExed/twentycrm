// Mails automatiques : choix du modèle et mise en forme (fonctions pures, testées).
// Les textes viennent de src/data/mails-modeles.ts (généré depuis docs/mails_*_proposition.md).
import { MODELES } from 'src/data/mails-modeles';

// ---------------------------------------------------------------- Pipelines
// Pour chaque dispositif : champ d'étape, étapes qui envoient un mail, étape suivante après le
// premier mail d'un lead, et relances calculées chaque jour (en jours ouvrés).
type RelanceConf = { etape: string; apres: string[]; jours: number };
export type ConfPipeline = {
  champ: string;
  etapes: string[];
  apresPremierMail: Record<string, string>;
  relances: Record<string, RelanceConf>;
};

export const PIPELINES_MAILS: Record<string, ConfPipeline> = {
  INTER: {
    champ: 'etapeInter',
    etapes: ['LEAD', 'LEAD_IDENTIFIE', 'RDV_PLANIFIE', 'QUALIFIE', 'DEVIS_ENVOYE', 'FINANCEMENT_EN_COURS', 'GAGNE', 'SESSION_CONFIRMEE', 'FIN_FORMATION', 'PERDU'],
    apresPremierMail: { LEAD: 'CONTACTE', LEAD_IDENTIFIE: 'CONTACTE' },
    relances: {
      RELANCE_LEAD: { etape: 'CONTACTE', apres: ['INTER_MAIL_1', 'INTER_MAIL_1_DE', 'INTER_MAIL_1_SAL', 'INTER_MAIL_1_AUT'], jours: 3 },
      RELANCE_FROID_1: { etape: 'CONTACTE', apres: ['INTER_MAIL_3'], jours: 5 },
      RELANCE_FROID_2: { etape: 'CONTACTE', apres: ['INTER_MAIL_3'], jours: 10 },
      RELANCE_DEVIS: { etape: 'DEVIS_ENVOYE', apres: ['INTER_MAIL_8', 'INTER_MAIL_8_PART'], jours: 5 },
    },
  },
  INTRA: {
    champ: 'etapeIntra',
    etapes: ['LEAD', 'RDV_DECOUVERTE', 'ANALYSE_BESOIN', 'PROPOSITION_ENVOYEE', 'GAGNE', 'PLANIFICATION', 'FIN_FORMATION', 'PERDU'],
    apresPremierMail: { LEAD: 'CONTACTE' },
    relances: {
      RELANCE_LEAD: { etape: 'CONTACTE', apres: ['INTRA_MAIL_1'], jours: 3 },
      RELANCE_FROID_1: { etape: 'CONTACTE', apres: ['INTRA_MAIL_2'], jours: 5 },
      RELANCE_FROID_2: { etape: 'CONTACTE', apres: ['INTRA_MAIL_2'], jours: 10 },
      RELANCE_DEVIS: { etape: 'PROPOSITION_ENVOYEE', apres: ['INTRA_MAIL_8', 'INTRA_MAIL_8_SM'], jours: 5 },
    },
  },
  POEI: {
    champ: 'etapePoei',
    etapes: ['OFFRE_REPEREE', 'RDV_PLANIFIE', 'BESOIN_VALIDE', 'MONTAGE_FINANCEMENT', 'GAGNE', 'SOURCING', 'ENTREE_FORMATION', 'FIN_FORMATION', 'EMBAUCHES_CONFIRMEES', 'PERDU'],
    apresPremierMail: { OFFRE_REPEREE: 'ENTREPRISE_CONTACTEE' },
    relances: {
      RELANCE_FROID_1: { etape: 'ENTREPRISE_CONTACTEE', apres: ['POEI_MAIL_1'], jours: 5 },
      RELANCE_FROID_2: { etape: 'ENTREPRISE_CONTACTEE', apres: ['POEI_MAIL_1'], jours: 10 },
    },
  },
};

// Statuts de candidature POEI qui envoient un mail au candidat.
export const MAILS_CANDIDAT: Record<string, string> = {
  A_QUALIFIER: 'POEI_CAND_1',
  PRESELECTIONNE: 'POEI_CAND_2',
  ENTRETIEN: 'POEI_CAND_3',
  RETENU: 'POEI_CAND_4',
  NON_RETENU: 'POEI_CAND_5',
};

export const etapeDe = (opp: Record<string, any>): string | undefined => {
  const conf = PIPELINES_MAILS[opp?.dispositif];
  return conf ? opp[conf.champ] ?? undefined : undefined;
};

// Étape où l'opportunité doit encore être au moment de l'envoi (sinon le mail est annulé).
export const etapeAttendue = (dispositif: string, declencheur: string): string =>
  PIPELINES_MAILS[dispositif]?.relances[declencheur]?.etape ?? declencheur;

// ---------------------------------------------------------------- Cible
export type Cible = 'ENTREPRISE' | 'DE' | 'SAL' | 'AUT';

export const cibleDe = (personne: { typeContact?: string | null; statutPro?: string | null } | null): Cible => {
  if (personne?.typeContact !== 'PARTICULIER') return 'ENTREPRISE';
  if (personne.statutPro === 'DEMANDEUR_EMPLOI') return 'DE';
  if (personne.statutPro === 'SALARIE') return 'SAL';
  return 'AUT';
};

export type Contexte = { cible: Cible; surMesure?: boolean; froid?: boolean };
type Choix = { code: string } | { refus: string };

const existe = (code: string): Choix => (MODELES[code] ? { code } : { refus: `modèle ${code} introuvable` });
const PAS_FROID_PARTICULIER = { refus: 'prospection à froid interdite vers un particulier' };

const NUMERO_INTER: Record<string, number> = {
  RDV_PLANIFIE: 6, QUALIFIE: 7, DEVIS_ENVOYE: 8, RELANCE_DEVIS: 9, FINANCEMENT_EN_COURS: 10,
  GAGNE: 11, SESSION_CONFIRMEE: 12, FIN_FORMATION: 13, PERDU: 14,
};

const choisirInter = (declencheur: string, { cible }: Contexte): Choix => {
  const part = cible !== 'ENTREPRISE';
  switch (declencheur) {
    case 'LEAD':
      return existe(part ? `INTER_MAIL_1_${cible}` : 'INTER_MAIL_1');
    case 'RELANCE_LEAD':
      return existe(part ? 'INTER_MAIL_2_PART' : 'INTER_MAIL_2');
    case 'LEAD_IDENTIFIE':
    case 'RELANCE_FROID_1':
    case 'RELANCE_FROID_2':
      if (part) return PAS_FROID_PARTICULIER;
      return existe({ LEAD_IDENTIFIE: 'INTER_MAIL_3', RELANCE_FROID_1: 'INTER_MAIL_4', RELANCE_FROID_2: 'INTER_MAIL_5' }[declencheur]);
    default: {
      const n = NUMERO_INTER[declencheur];
      if (!n) return { refus: `pas de mail pour « ${declencheur} »` };
      if (!part) return existe(`INTER_MAIL_${n}`);
      if (n === 10) return existe(`INTER_MAIL_10_${cible}`);
      return existe(`INTER_MAIL_${n}_PART`);
    }
  }
};

// Intra : le client est toujours une entreprise. « Sur mesure » a ses propres mails à 4 étapes.
const NUMERO_INTRA: Record<string, number> = {
  RDV_DECOUVERTE: 6, ANALYSE_BESOIN: 7, PROPOSITION_ENVOYEE: 8, RELANCE_DEVIS: 9, GAGNE: 10,
  PLANIFICATION: 11, FIN_FORMATION: 12, PERDU: 13,
};
const SUR_MESURE_INTRA = new Set([6, 7, 8, 11]);

const choisirIntra = (declencheur: string, { surMesure, froid }: Contexte): Choix => {
  switch (declencheur) {
    case 'LEAD':
      return existe(froid ? 'INTRA_MAIL_2' : 'INTRA_MAIL_1');
    case 'RELANCE_LEAD':
      return existe('INTRA_MAIL_3');
    case 'RELANCE_FROID_1':
      return existe('INTRA_MAIL_4');
    case 'RELANCE_FROID_2':
      return existe('INTRA_MAIL_5');
    default: {
      const n = NUMERO_INTRA[declencheur];
      if (!n) return { refus: `pas de mail pour « ${declencheur} »` };
      return existe(surMesure && SUR_MESURE_INTRA.has(n) ? `INTRA_MAIL_${n}_SM` : `INTRA_MAIL_${n}`);
    }
  }
};

const NUMERO_POEI: Record<string, number> = {
  OFFRE_REPEREE: 1, RELANCE_FROID_1: 2, RELANCE_FROID_2: 3, RDV_PLANIFIE: 4, BESOIN_VALIDE: 5,
  MONTAGE_FINANCEMENT: 6, GAGNE: 7, SOURCING: 8, ENTREE_FORMATION: 9, FIN_FORMATION: 10,
  EMBAUCHES_CONFIRMEES: 11, PERDU: 12,
};

const choisirPoei = (declencheur: string, { cible }: Contexte): Choix => {
  const n = NUMERO_POEI[declencheur];
  if (!n) return { refus: `pas de mail pour « ${declencheur} »` };
  if (n <= 3 && cible !== 'ENTREPRISE') return PAS_FROID_PARTICULIER;
  return existe(`POEI_MAIL_${n}`);
};

// Code du modèle à envoyer, ou une raison de ne rien envoyer.
export const choisirModele = (dispositif: string, declencheur: string, ctx: Contexte): Choix => {
  if (dispositif === 'INTER') return choisirInter(declencheur, ctx);
  if (dispositif === 'INTRA') return choisirIntra(declencheur, ctx);
  if (dispositif === 'POEI') return choisirPoei(declencheur, ctx);
  return { refus: `pas de mails automatiques pour le dispositif ${dispositif}` };
};

// ---------------------------------------------------------------- Mise en forme
// Valeurs : texte simple ; « ⟦url|texte⟧ » devient un lien ; un retour à la ligne suivi de « - »
// donne une liste. Une valeur vide retire la ligne du mail (jamais de « [à compléter] » envoyé).
export type Valeurs = Record<string, string | null | undefined>;

export const lien = (url: string | null | undefined, texte: string): string =>
  url ? `⟦${url}|${texte}⟧` : texte;

const echapper = (t: string): string =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const enLigne = (t: string): string =>
  echapper(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/⟦([^|⟧]+)\|([^⟧]+)⟧/g, '<a href="$1" style="color:#1d4ed8">$2</a>');

const VARIABLE = /\{([^}]+)\}/g;

// Variables dont l'absence empêche l'envoi (le mail n'aurait pas de sens sans elles).
export const variablesManquantes = (texte: string, v: Valeurs): string[] =>
  [...texte.matchAll(VARIABLE)].map((m) => m[1]).filter((k) => !(v[k] ?? '').trim());

const remplir = (t: string, v: Valeurs): string => t.replace(VARIABLE, (_, k) => v[k] ?? '');

export const rendreObjet = (objet: string, v: Valeurs): string =>
  remplir(objet, v).replace(/⟦[^|⟧]+\|([^⟧]+)⟧/g, '$1');

export const rendreCorps = (lignes: string[], v: Valeurs, eligibleCpf: boolean): string => {
  const out: string[] = [];
  const para: string[] = [];
  const liste: string[] = [];
  const viderPara = () => {
    if (para.length) out.push(`<p style="margin:0 0 12px">${para.join('<br>')}</p>`);
    para.length = 0;
  };
  const viderListe = () => {
    if (liste.length) out.push(`<ul style="margin:0 0 12px;padding-left:20px">${liste.map((x) => `<li>${x}</li>`).join('')}</ul>`);
    liste.length = 0;
  };
  for (const brute of lignes) {
    if (brute.startsWith('[si CPF]') && !eligibleCpf) continue;
    const ligne = brute.replace(/^\[si CPF\] /, '');
    if (variablesManquantes(ligne, v).length) continue; // information absente : la ligne est retirée
    for (const l of remplir(ligne, v).split('\n')) {
      if (!l.trim()) {
        viderPara();
        viderListe();
      } else if (l.startsWith('- ')) {
        viderPara();
        liste.push(enLigne(l.slice(2)));
      } else {
        viderListe();
        para.push(enLigne(l));
      }
    }
  }
  viderPara();
  viderListe();
  return out.join('');
};

export const habiller = (corps: string, bandeauTest?: string): string =>
  '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#1f2937">' +
  (bandeauTest
    ? `<p style="margin:0 0 16px;padding:8px 12px;background:#fef3c7;color:#92400e;border-radius:4px">${echapper(bandeauTest)}</p>`
    : '') +
  corps +
  '</div>';

// ---------------------------------------------------------------- Formats
export const dateLongue = (iso?: string | null): string =>
  iso
    ? new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(`${String(iso).slice(0, 10)}T12:00:00Z`),
      )
    : '';

export const dateCourte = (iso?: string | null): string =>
  iso
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
        new Date(`${String(iso).slice(0, 10)}T12:00:00Z`),
      )
    : '';

export const euros = (c?: { amountMicros?: number | null } | null): string => {
  const m = c?.amountMicros;
  if (typeof m !== 'number' || m <= 0) return '';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
    .format(m / 1_000_000)
    .replace(/\u202f|\u00a0/g, ' ');
};

export const duree = (jours?: number | null, heures?: number | null): string => {
  if (!jours) return heures ? `${heures} h` : '';
  const j = `${jours} jour${jours > 1 ? 's' : ''}`;
  return heures ? `${j} (${heures} h)` : j;
};

// Date et heure d'un rendez-vous, à l'heure de Paris : « mardi 5 janvier 2027 à 14 h 30 ».
export const dateHeureParis = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const jour = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(d);
  const [h, m] = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Paris' })
    .format(d)
    .split(':');
  return `${jour} à ${Number(h)} h${m === '00' ? '' : ` ${m}`}`;
};

// Ligne « comment se passe le rendez-vous » du mail de confirmation.
export const modaliteRdv = (mode?: string | null, lienVisio?: string | null, lieu?: string | null, telContact?: string | null): string => {
  if (mode === 'VISIO') return lienVisio ? `en visio : ${lien(lienVisio, 'rejoindre la réunion')}` : 'en visio : vous recevrez le lien de connexion dans l’invitation';
  if (mode === 'PRESENTIEL') return lieu ? `en présentiel : ${lieu}` : '';
  if (mode === 'TELEPHONE') return telContact ? `par téléphone : je vous appellerai au ${telContact}` : 'par téléphone : je vous appellerai sur le numéro que vous m’avez indiqué';
  return '';
};
