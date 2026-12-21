// Recherche d'entreprise pour le formulaire « Nouveau contact » :
// API Recherche d'entreprises (État, gratuite, sans clé) + tables NAF, effectif et IDCC → OPCO.
import { TABLE_IDCC_OPCO } from 'src/data/idcc-opco';
import { LIBELLES_NAF } from 'src/data/naf';
import { TRANCHES_EFFECTIF } from 'src/data/tranches-effectif';
import { nettoyerSiret } from 'src/lib/regles';

export { messageSiret, nettoyerSiret, siretValide } from 'src/lib/regles';

export const API_ENTREPRISES = 'https://recherche-entreprises.api.gouv.fr';

// ---------------------------------------------------------------- Effectif et taille
export type Taille = 'MOINS_11' | 'DE_11_A_49' | 'DE_50_A_299' | 'PLUS_300' | 'A_VERIFIER';

// Les tranches 10-19 et 250-499 chevauchent deux tailles : « À vérifier ».
export const tailleDepuisTranche = (code?: string | null): Taille => {
  switch (code) {
    case '00':
    case '01':
    case '02':
    case '03':
      return 'MOINS_11';
    case '12':
      return 'DE_11_A_49';
    case '21':
    case '22':
    case '31':
      return 'DE_50_A_299';
    case '41':
    case '42':
    case '51':
    case '52':
    case '53':
      return 'PLUS_300';
    default:
      return 'A_VERIFIER';
  }
};

export const libelleTranche = (code?: string | null): string => {
  if (!code) return 'Effectif non communiqué';
  if (code === 'NN') return 'Aucun salarié';
  if (code === '00') return '0 salarié';
  return TRANCHES_EFFECTIF[code] ?? 'Effectif non communiqué';
};

// ---------------------------------------------------------------- Secteur (NAF)
export const secteurDepuisNaf = (code?: string | null): string => {
  if (!code) return '';
  const libelle = LIBELLES_NAF[code];
  return libelle ? `${code} – ${libelle}` : code;
};

// ---------------------------------------------------------------- Domaine ESME visé (depuis le NAF)
// Sert à choisir le catalogue et les formations proposées dans les mails de prospection.
// Règle volontairement simple, par division NAF (2 premiers chiffres) ; une entreprise peut avoir 2 domaines.
// Aucun domaine trouvé : liste vide (le mail cite alors le catalogue général).
const DOMAINES_PAR_DIVISION: Record<string, string[]> = {};
const ajouter = (divisions: number[], domaines: string[]) => {
  for (const d of divisions) DOMAINES_PAR_DIVISION[String(d).padStart(2, '0')] = domaines;
};
const intervalle = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
ajouter(intervalle(10, 33), ['INDUSTRIE']); // industrie manufacturière
ajouter([26], ['INDUSTRIE', 'NUMERIQUE']); // produits informatiques, électroniques
ajouter([27], ['INDUSTRIE', 'ENERGIES_SERVICES']); // équipements électriques
ajouter(intervalle(35, 39), ['ENERGIES_SERVICES']); // énergie, eau, déchets
ajouter(intervalle(41, 43), ['ENERGIES_SERVICES']); // construction, installations électriques
ajouter([61, 62, 63], ['NUMERIQUE']); // télécoms, informatique, services d'information
ajouter([81], ['ENERGIES_SERVICES']); // services aux bâtiments
const DOMAINES_PAR_CLASSE: Record<string, string[]> = {
  '58.2': ['NUMERIQUE'], // édition de logiciels
  '71.1': ['ENERGIES_SERVICES', 'INDUSTRIE'], // ingénierie, études techniques
  '71.2': ['INDUSTRIE'], // contrôle technique
};

// Accepte « 62.01Z » ou « 62.01Z – Programmation informatique ».
export const domainesDepuisNaf = (naf?: string | null): string[] => {
  const code = String(naf ?? '').trim().match(/^(\d{2})\.?(\d)/);
  if (!code) return [];
  return DOMAINES_PAR_CLASSE[`${code[1]}.${code[2]}`] ?? DOMAINES_PAR_DIVISION[code[1]] ?? [];
};

// ---------------------------------------------------------------- OPCO
export const opcoDepuisIdcc = (idccs: readonly string[] | null | undefined): { opco: string; idcc: string[] } => {
  const liste = [...new Set((idccs ?? []).map((i) => String(i).padStart(4, '0')).filter((i) => i !== '9999'))];
  const opcos = new Set(liste.map((i) => TABLE_IDCC_OPCO[i]).filter(Boolean));
  // Un seul OPCO connu pour toutes les conventions : on le retient ; sinon « À vérifier ».
  const toutesConnues = liste.length > 0 && liste.every((i) => TABLE_IDCC_OPCO[i]);
  return { opco: toutesConnues && opcos.size === 1 ? [...opcos][0] : 'A_VERIFIER', idcc: liste };
};

// ---------------------------------------------------------------- Région
const REGIONS: Record<string, string> = {
  '11': 'IDF',
  '84': 'AURA',
  '32': 'HDF',
  '44': 'GRAND_EST',
  '28': 'NORMANDIE',
  '53': 'BRETAGNE',
  '52': 'PDL',
  '24': 'CVL',
  '27': 'BFC',
  '75': 'NOUVELLE_AQUITAINE',
  '76': 'OCCITANIE',
  '93': 'PACA',
  '94': 'CORSE',
  '01': 'OUTRE_MER',
  '02': 'OUTRE_MER',
  '03': 'OUTRE_MER',
  '04': 'OUTRE_MER',
  '06': 'OUTRE_MER',
};
export const regionDepuisCode = (code?: string | null): string | null => (code ? REGIONS[code] ?? null : null);

// ---------------------------------------------------------------- Entreprises à ne pas prospecter
export const LISTE_NE_PAS_PROSPECTER = [
  'ENEDIS',
  'ALTEN',
  'THALES',
  'RTE',
  'VINCI',
  'BOUYGUES CONSTRUCTION',
  'EQUANS',
  'DASSAULT',
];
const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
export const estANePasProspecter = (nom?: string | null): boolean => {
  if (!nom) return false;
  const mots = ` ${normaliser(nom).replace(/[^A-Z0-9]+/g, ' ')} `;
  return LISTE_NE_PAS_PROSPECTER.some((n) => mots.includes(` ${n} `));
};

// ---------------------------------------------------------------- Résultat de l'API → fiche
export type FicheEntreprise = {
  siret: string;
  siren: string;
  raisonSociale: string;
  enseigne: string | null;
  estSiege: boolean;
  ferme: boolean;
  nafCode: string | null;
  secteur: string;
  trancheCode: string | null;
  effectifInsee: string;
  anneeEffectif: number | null;
  tailleFinancement: Taille;
  idcc: string[];
  opco: string;
  adresse: { rue: string; codePostal: string; ville: string };
  region: string | null;
  nePasProspecter: boolean;
};

type Etab = Record<string, any>;

// L'API donne l'adresse en une ligne : « 10 RUE X 75001 PARIS ». On retire le code postal et la ville.
export const rueDepuis = (adresse: string | null | undefined, codePostal?: string | null, ville?: string | null): string => {
  let a = String(adresse ?? '').trim();
  if (codePostal) {
    const i = a.lastIndexOf(` ${codePostal}`);
    if (i >= 0) a = a.slice(0, i);
  } else if (ville && a.toUpperCase().endsWith(` ${ville.toUpperCase()}`)) {
    a = a.slice(0, -ville.length - 1);
  }
  return a.trim();
};

export const ficheDepuisApi = (ul: Record<string, any>, etab: Etab | null): FicheEntreprise => {
  const e = etab ?? ul.siege ?? {};
  const raisonSociale = String(ul.nom_raison_sociale || ul.nom_complet || '').trim();
  const nafCode = e.activite_principale || ul.activite_principale || null;
  const trancheCode = ul.tranche_effectif_salarie ?? null;
  const annee = Number(ul.annee_tranche_effectif_salarie);
  // Convention collective : celle de l'établissement, sinon celle du siège, sinon celles de l'entreprise.
  const listeIdcc = [e.liste_idcc, ul.siege?.liste_idcc, ul.complements?.liste_idcc].find((l) => Array.isArray(l) && l.length) ?? [];
  const { opco, idcc } = opcoDepuisIdcc(listeIdcc);
  return {
    siret: String(e.siret ?? ''),
    siren: String(ul.siren ?? ''),
    raisonSociale,
    enseigne: e.nom_commercial || (e.liste_enseignes?.[0] ?? null),
    estSiege: Boolean(e.est_siege),
    ferme: e.etat_administratif === 'F' || ul.etat_administratif === 'C',
    nafCode,
    secteur: secteurDepuisNaf(nafCode),
    trancheCode,
    effectifInsee: libelleTranche(trancheCode),
    anneeEffectif: Number.isFinite(annee) && annee > 0 ? annee : null,
    tailleFinancement: tailleDepuisTranche(trancheCode),
    idcc,
    opco,
    adresse: {
      rue: rueDepuis(e.adresse, e.code_postal, e.libelle_commune),
      codePostal: String(e.code_postal ?? ''),
      ville: String(e.libelle_commune ?? ''),
    },
    region: regionDepuisCode(e.region),
    nePasProspecter: estANePasProspecter(raisonSociale) || estANePasProspecter(ul.nom_complet),
  };
};

// Liste de fiches à partir d'une réponse de /search : un établissement par ligne.
export const fichesDepuisRecherche = (reponse: any, siretCherche?: string): FicheEntreprise[] => {
  const fiches: FicheEntreprise[] = [];
  for (const ul of reponse?.results ?? []) {
    const etabs: Etab[] = ul.matching_etablissements?.length ? ul.matching_etablissements : [ul.siege].filter(Boolean);
    for (const e of etabs) {
      if (siretCherche && e.siret !== siretCherche) continue;
      fiches.push(ficheDepuisApi(ul, e));
    }
    // Recherche par SIRET d'un établissement secondaire absent des établissements renvoyés :
    // on garde l'entreprise, avec l'adresse du siège à vérifier.
    if (siretCherche && !fiches.length && ul.siren === siretCherche.slice(0, 9)) {
      fiches.push({ ...ficheDepuisApi(ul, ul.siege), siret: siretCherche, adresse: { rue: '', codePostal: '', ville: '' } });
    }
  }
  return fiches;
};

// ---------------------------------------------------------------- Appels à l'API
export type Recherche = { siret?: string; nom?: string; ville?: string };

export const urlRecherche = (r: Recherche): string => {
  const p = new URLSearchParams({ per_page: '10', page: '1', minimal: 'true', include: 'siege,matching_etablissements,complements' });
  const siret = nettoyerSiret(r.siret);
  if (siret) {
    p.set('q', siret);
  } else {
    const ville = String(r.ville ?? '').trim();
    const cp = ville.replace(/\s/g, '');
    if (/^\d{5}$/.test(cp)) {
      p.set('q', String(r.nom ?? '').trim());
      p.set('code_postal', cp);
    } else if (/^\d{2}$/.test(cp) || /^2[AB]$/i.test(cp)) {
      p.set('q', String(r.nom ?? '').trim());
      p.set('departement', cp.toUpperCase());
    } else {
      p.set('q', `${String(r.nom ?? '').trim()} ${ville}`.trim());
    }
    p.set('etat_administratif', 'A');
  }
  return `${API_ENTREPRISES}/search?${p.toString()}`;
};

export const rechercherEntreprises = async (r: Recherche): Promise<{ ok: true; fiches: FicheEntreprise[] } | { ok: false; message: string }> => {
  const siret = nettoyerSiret(r.siret);
  if (!siret && String(r.nom ?? '').trim().length < 3) return { ok: false, message: 'Saisissez au moins 3 lettres du nom.' };
  let res: Response;
  try {
    res = await fetch(urlRecherche(r), { headers: { Accept: 'application/json', 'User-Agent': 'crm-formulaire/1.0' } });
  } catch {
    return { ok: false, message: 'Le service de recherche d’entreprises ne répond pas. Saisissez les informations à la main.' };
  }
  if (res.status === 429) return { ok: false, message: 'Trop de recherches en même temps : réessayez dans quelques secondes.' };
  if (!res.ok) return { ok: false, message: `Le service de recherche d’entreprises a répondu une erreur (${res.status}). Saisissez les informations à la main.` };
  const json = await res.json();
  return { ok: true, fiches: fichesDepuisRecherche(json, siret || undefined) };
};
