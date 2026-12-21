// Complète une fiche Entreprise à partir de son SIRET (API Recherche d'entreprises + table OPCO).
// Ne remplace JAMAIS une valeur déjà saisie : seuls les champs vides (ou « À vérifier ») sont remplis.
import { getRecord, updateRecord } from 'src/lib/crm';
import { domainesDepuisNaf, estANePasProspecter, rechercherEntreprises, type FicheEntreprise } from 'src/lib/entreprise';
import { nettoyerSiret, siretValide } from 'src/lib/regles';

type Rec = Record<string, any>;
const vide = (v: unknown) => v === null || v === undefined || String(v).trim() === '';

// Champs à écrire (fonction pure, testée).
export const completerDepuisFiche = (c: Rec, f: FicheEntreprise): Rec => {
  const maj: Rec = {};
  const siret = nettoyerSiret(c.siret);
  if (siret !== c.siret) maj.siret = siret;
  if (vide(c.name) && f.raisonSociale) maj.name = f.raisonSociale;
  if (vide(c.secteur) && f.secteur) maj.secteur = f.secteur;
  // Domaine ESME visé : seulement s'il est vide (une valeur choisie à la main est gardée)
  if (!Array.isArray(c.domaineEsme) || c.domaineEsme.length === 0) {
    const domaines = domainesDepuisNaf(f.nafCode ?? c.secteur);
    if (domaines.length) maj.domaineEsme = domaines;
  }
  if (vide(c.effectifInsee) && f.effectifInsee) maj.effectifInsee = f.effectifInsee;
  if (vide(c.anneeEffectif) && f.anneeEffectif) maj.anneeEffectif = f.anneeEffectif;
  if ((vide(c.tailleFinancement) || c.tailleFinancement === 'A_VERIFIER') && f.tailleFinancement !== 'A_VERIFIER') maj.tailleFinancement = f.tailleFinancement;
  if ((vide(c.opco) || c.opco === 'A_VERIFIER') && f.opco !== 'A_VERIFIER') maj.opco = f.opco;
  const a = c.address ?? {};
  if (vide(a.addressStreet1) && vide(a.addressCity) && (f.adresse.rue || f.adresse.ville)) {
    maj.address = { addressStreet1: f.adresse.rue, addressPostcode: f.adresse.codePostal, addressCity: f.adresse.ville, addressCountry: 'France' };
  }
  if (vide(c.ville) && f.adresse.ville) maj.ville = f.adresse.ville;
  if (vide(c.region) && f.region) maj.region = f.region;
  if (!c.nePasProspecter && (f.nePasProspecter || estANePasProspecter(c.name))) maj.nePasProspecter = true;
  return maj;
};

export type ResultatCompletion = { ok: boolean; message: string; champs?: string[] };

export const completerEntreprise = async (companyId: string): Promise<ResultatCompletion> => {
  const c = await getRecord('companies', companyId);
  if (!c) return { ok: false, message: 'Entreprise introuvable.' };
  const siret = nettoyerSiret(c.siret);
  if (!siret) return { ok: false, message: 'Cette entreprise n’a pas de SIRET : saisissez-le d’abord.' };
  if (!siretValide(siret)) return { ok: false, message: `Le SIRET « ${c.siret} » n’est pas valide : vérifiez-le.` };
  const r = await rechercherEntreprises({ siret });
  if (!r.ok) return { ok: false, message: r.message };
  const fiche = r.fiches.find((f) => f.siret === siret) ?? r.fiches[0];
  if (!fiche) return { ok: false, message: 'Aucune entreprise trouvée avec ce SIRET.' };
  const maj = completerDepuisFiche(c, fiche);
  if (!Object.keys(maj).length) return { ok: true, message: 'Rien à compléter : la fiche est déjà remplie.', champs: [] };
  await updateRecord('companies', companyId, maj);
  return { ok: true, message: `Fiche complétée (${Object.keys(maj).length} champ(s)).`, champs: Object.keys(maj) };
};
