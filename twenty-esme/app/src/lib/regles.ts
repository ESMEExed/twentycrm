// Règles de saisie du formulaire « Nouveau contact », partagées par le formulaire (navigateur)
// et par la fonction d'enregistrement (serveur). Aucune dépendance : fonctions pures.

// ---------------------------------------------------------------- SIRET
export const nettoyerSiret = (s: unknown): string => String(s ?? '').replace(/\D/g, '');

// Clé de Luhn (INSEE). Exception : les établissements de La Poste (SIREN 356000000),
// dont la somme des chiffres doit être un multiple de 5.
export const siretValide = (brut: unknown): boolean => {
  const s = nettoyerSiret(brut);
  if (!/^\d{14}$/.test(s)) return false;
  if (s.startsWith('356000000')) return [...s].reduce((t, c) => t + Number(c), 0) % 5 === 0;
  let somme = 0;
  for (let i = 0; i < 14; i++) {
    let n = Number(s[13 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    somme += n;
  }
  return somme % 10 === 0;
};

export const messageSiret = (brut: unknown): string | null => {
  const s = nettoyerSiret(brut);
  if (!s) return 'Le SIRET est obligatoire.';
  if (s.length !== 14) return `Le SIRET doit faire 14 chiffres (${s.length} saisis).`;
  if (!siretValide(s)) return 'Ce SIRET n’existe pas : un chiffre est probablement mal saisi.';
  return null;
};

// ---------------------------------------------------------------- Téléphone
const INDICATIFS = ['+33', '+32', '+41', '+352', '+377', '+212', '+213', '+216', '+44', '+49', '+34', '+39', '+351', '+1'];
const PAYS: Record<string, string> = {
  '+33': 'FR', '+32': 'BE', '+41': 'CH', '+352': 'LU', '+377': 'MC', '+212': 'MA', '+213': 'DZ', '+216': 'TN',
  '+44': 'GB', '+49': 'DE', '+34': 'ES', '+39': 'IT', '+351': 'PT', '+1': 'US',
};

export type Telephone = { primaryPhoneNumber: string; primaryPhoneCallingCode: string; primaryPhoneCountryCode: string };

// « 06 12 34 56 78 », « +33 6 12… », « 0033 6… » → { 612345678, +33, FR }. null si illisible.
export const lireTelephone = (brut: unknown): Telephone | null => {
  let s = String(brut ?? '').replace(/[\s.\-()/]/g, '');
  if (!s) return null;
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (/^0\d{9}$/.test(s)) return { primaryPhoneNumber: s.slice(1), primaryPhoneCallingCode: '+33', primaryPhoneCountryCode: 'FR' };
  if (!/^\+\d{6,15}$/.test(s)) return null;
  const indicatif = [...INDICATIFS].sort((a, b) => b.length - a.length).find((i) => s.startsWith(i));
  if (!indicatif) return null;
  let numero = s.slice(indicatif.length);
  if (indicatif === '+33' && numero.startsWith('0')) numero = numero.slice(1);
  if (indicatif === '+33' && !/^\d{9}$/.test(numero)) return null;
  return { primaryPhoneNumber: numero, primaryPhoneCallingCode: indicatif, primaryPhoneCountryCode: PAYS[indicatif] };
};

export const emailValide = (s: unknown): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s ?? '').trim());

// ---------------------------------------------------------------- Saisie
export type SaisieEntreprise = {
  id?: string | null; // entreprise déjà dans Twenty
  siret?: string;
  raisonSociale?: string;
  secteur?: string;
  opco?: string;
  effectifInsee?: string;
  anneeEffectif?: number | null;
  tailleFinancement?: string;
  rue?: string;
  codePostal?: string;
  ville?: string;
  region?: string | null;
};

export type SaisieContact = {
  type: 'ENTREPRISE' | 'PARTICULIER';
  entreprise?: SaisieEntreprise;
  civilite?: string;
  prenom?: string;
  nom?: string;
  poste?: string;
  email?: string;
  telephone?: string;
  role?: string;
  statutPro?: string;
  rue?: string;
  codePostal?: string;
  ville?: string;
  projet?: string;
  niveauDiplome?: string;
  disponibilite?: string;
  zoneMobilite?: string;
  interessePoei?: boolean;
  nomEmployeur?: string;
  siretIndependant?: string;
  porteurAffairesId?: string;
  origine?: string;
  linkedin?: string;
  commentaire?: string;
  nePasContacter?: boolean;
  confirmerTelephoneEnDouble?: boolean;
};

const vide = (v: unknown) => !String(v ?? '').trim();

// Contrôles du formulaire : un message par champ en erreur (clé = nom du champ).
export const controlerSaisie = (s: SaisieContact): Record<string, string> => {
  const e: Record<string, string> = {};
  if (s.type !== 'ENTREPRISE' && s.type !== 'PARTICULIER') e.type = 'Choisissez « Entreprise » ou « Particulier ».';
  if (vide(s.civilite)) e.civilite = 'La civilité est obligatoire.';
  if (vide(s.nom)) e.nom = 'Le nom est obligatoire.';
  if (vide(s.prenom)) e.prenom = 'Le prénom est obligatoire.';
  if (vide(s.porteurAffairesId)) e.porteurAffairesId = 'Le porteur d’affaires est obligatoire.';
  if (!vide(s.email) && !emailValide(s.email)) e.email = 'Adresse mail invalide.';
  if (!vide(s.telephone) && !lireTelephone(s.telephone)) e.telephone = 'Numéro illisible : saisissez par exemple 06 12 34 56 78 ou +33 6 12 34 56 78.';

  if (s.type === 'ENTREPRISE') {
    const ent = s.entreprise ?? {};
    if (!ent.id) {
      const m = messageSiret(ent.siret);
      if (m) e.siret = m;
      if (vide(ent.raisonSociale)) e.raisonSociale = 'La raison sociale est obligatoire.';
    }
    if (vide(s.poste)) e.poste = 'Le poste est obligatoire.';
    if (vide(s.email) && vide(s.telephone)) e.email = e.email ?? 'Saisissez au moins un téléphone ou un mail.';
  }

  if (s.type === 'PARTICULIER') {
    if (vide(s.email)) e.email = e.email ?? 'Le mail est obligatoire pour un particulier.';
    if (vide(s.telephone)) e.telephone = e.telephone ?? 'Le téléphone est obligatoire pour un particulier.';
    if (vide(s.statutPro)) e.statutPro = 'Le statut professionnel est obligatoire.';
    if (vide(s.poste)) e.poste = 'Le métier est obligatoire.';
    if ((s.statutPro === 'INDEPENDANT' || s.statutPro === 'GERANT') && !vide(s.siretIndependant)) {
      const m = messageSiret(s.siretIndependant);
      if (m) e.siretIndependant = m;
    }
  }
  return e;
};

