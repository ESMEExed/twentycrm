// Mails automatiques : choix du modèle et mise en forme (fonctions pures, testées).
// Les textes viennent de src/data/mails-inter.ts (généré depuis docs/mails_inter_proposition.md).
import { MAILS_INTER } from 'src/data/mails-inter';

// ---------------------------------------------------------------- Déclencheurs
// Étapes du pipeline Inter qui envoient un mail, et relances calculées chaque jour.
export const DECLENCHEURS_ETAPE = [
  'LEAD',
  'LEAD_IDENTIFIE',
  'RDV_PLANIFIE',
  'QUALIFIE',
  'DEVIS_ENVOYE',
  'FINANCEMENT_EN_COURS',
  'GAGNE',
  'SESSION_CONFIRMEE',
  'FIN_FORMATION',
  'PERDU',
] as const;

export const RELANCES = {
  RELANCE_LEAD: { etape: 'CONTACTE', apres: ['INTER_MAIL_1', 'INTER_MAIL_1_DE', 'INTER_MAIL_1_SAL', 'INTER_MAIL_1_AUT'], jours: 3 },
  RELANCE_FROID_1: { etape: 'CONTACTE', apres: ['INTER_MAIL_3'], jours: 5 },
  RELANCE_FROID_2: { etape: 'CONTACTE', apres: ['INTER_MAIL_3'], jours: 10 },
  RELANCE_DEVIS: { etape: 'DEVIS_ENVOYE', apres: ['INTER_MAIL_8', 'INTER_MAIL_8_PART'], jours: 5 },
} as const;
export type Relance = keyof typeof RELANCES;

// Étape où l'opportunité doit encore être au moment de l'envoi (sinon le mail est annulé).
export const etapeAttendue = (declencheur: string): string =>
  declencheur in RELANCES ? RELANCES[declencheur as Relance].etape : declencheur;

// ---------------------------------------------------------------- Cible
export type Cible = 'ENTREPRISE' | 'DE' | 'SAL' | 'AUT';

export const cibleDe = (personne: { typeContact?: string | null; statutPro?: string | null } | null): Cible => {
  if (personne?.typeContact !== 'PARTICULIER') return 'ENTREPRISE';
  if (personne.statutPro === 'DEMANDEUR_EMPLOI') return 'DE';
  if (personne.statutPro === 'SALARIE') return 'SAL';
  return 'AUT';
};

const NUMERO: Record<string, number> = {
  RDV_PLANIFIE: 6,
  QUALIFIE: 7,
  DEVIS_ENVOYE: 8,
  RELANCE_DEVIS: 9,
  FINANCEMENT_EN_COURS: 10,
  GAGNE: 11,
  SESSION_CONFIRMEE: 12,
  FIN_FORMATION: 13,
  PERDU: 14,
};

// Code du modèle à envoyer, ou une raison de ne rien envoyer.
export const choisirModele = (declencheur: string, cible: Cible): { code: string } | { refus: string } => {
  const part = cible !== 'ENTREPRISE';
  const existe = (code: string) => (MAILS_INTER[code] ? { code } : { refus: `modèle ${code} introuvable` });
  switch (declencheur) {
    case 'LEAD':
      return existe(part ? `INTER_MAIL_1_${cible}` : 'INTER_MAIL_1');
    case 'RELANCE_LEAD':
      return existe(part ? 'INTER_MAIL_2_PART' : 'INTER_MAIL_2');
    case 'LEAD_IDENTIFIE':
    case 'RELANCE_FROID_1':
    case 'RELANCE_FROID_2':
      if (part) return { refus: 'prospection à froid interdite vers un particulier' };
      return existe({ LEAD_IDENTIFIE: 'INTER_MAIL_3', RELANCE_FROID_1: 'INTER_MAIL_4', RELANCE_FROID_2: 'INTER_MAIL_5' }[declencheur]);
    default: {
      const n = NUMERO[declencheur];
      if (!n) return { refus: `pas de mail pour « ${declencheur} »` };
      if (!part) return existe(`INTER_MAIL_${n}`);
      if (n === 10) return existe(`INTER_MAIL_10_${cible}`);
      return existe(`INTER_MAIL_${n}_PART`);
    }
  }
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
