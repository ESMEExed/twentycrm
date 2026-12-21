// Formulaire « Nouveau contact » : contrôles, doublons et création des fiches.
// Les fonctions de contrôle sont pures (testées) ; l'écriture passe par l'API REST de Twenty.
import { api, findRecords } from 'src/lib/crm';
import { estANePasProspecter } from 'src/lib/entreprise';
import { controlerSaisie, lireTelephone, nettoyerSiret, type SaisieContact, type SaisieEntreprise } from 'src/lib/regles';

export { controlerSaisie, emailValide, lireTelephone } from 'src/lib/regles';
export type { SaisieContact, SaisieEntreprise, Telephone } from 'src/lib/regles';

// Données « TEST » : tout contact ou entreprise dont le nom contient le mot TEST.
export const estDonneeTest = (...textes: (string | undefined | null)[]) => textes.some((t) => /\bTEST\b/i.test(String(t ?? '')));

const vide = (v: unknown) => !String(v ?? '').trim();

const texte = (v: unknown) => {
  const s = String(v ?? '').trim();
  return s || null;
};

export const adresse = (rue?: string, codePostal?: string, ville?: string) =>
  vide(rue) && vide(codePostal) && vide(ville)
    ? null
    : { addressStreet1: texte(rue) ?? '', addressPostcode: texte(codePostal) ?? '', addressCity: texte(ville) ?? '', addressCountry: 'France' };

export const lienLinkedin = (url?: string) => {
  const u = texte(url);
  if (!u) return null;
  return { primaryLinkUrl: /^https?:\/\//i.test(u) ? u : `https://${u}`, primaryLinkLabel: '' };
};

// Fiche Personne à écrire dans Twenty (le consentement de prospection n'est JAMAIS coché ici).
export const donneesPersonne = (s: SaisieContact, companyId: string | null): Record<string, unknown> => {
  const tel = lireTelephone(s.telephone);
  const particulier = s.type === 'PARTICULIER';
  const d: Record<string, unknown> = {
    name: { firstName: texte(s.prenom) ?? '', lastName: texte(s.nom) ?? '' },
    civilite: texte(s.civilite),
    jobTitle: texte(s.poste) ?? '',
    typeContact: s.type,
    porteurAffairesId: s.porteurAffairesId,
    sourceLead: texte(s.origine),
    nePlusContacter: Boolean(s.nePasContacter),
    donneeTest: estDonneeTest(s.nom, s.prenom, s.entreprise?.raisonSociale),
  };
  if (s.email && !vide(s.email)) d.emails = { primaryEmail: String(s.email).trim().toLowerCase(), additionalEmails: null };
  if (tel) d.phones = { ...tel, additionalPhones: null };
  const lk = lienLinkedin(s.linkedin);
  if (lk) d.linkedinLink = lk;
  if (companyId) d.companyId = companyId;

  if (!particulier) {
    if (s.role) d.rolesContact = [s.role];
    return d;
  }
  d.statutPro = texte(s.statutPro);
  const adr = adresse(s.rue, s.codePostal, s.ville);
  if (adr) d.adressePostale = adr;
  d.projet = texte(s.projet);
  d.niveauDiplome = texte(s.niveauDiplome);
  d.disponibilite = texte(s.disponibilite);
  d.zoneMobilite = texte(s.zoneMobilite);
  if (s.statutPro === 'DEMANDEUR_EMPLOI') d.interessePoei = Boolean(s.interessePoei);
  if (s.statutPro === 'SALARIE' || s.statutPro === 'INTERIMAIRE') d.nomEmployeur = texte(s.nomEmployeur);
  if (s.statutPro === 'INDEPENDANT' || s.statutPro === 'GERANT') d.siretIndependant = nettoyerSiret(s.siretIndependant) || null;
  return d;
};

export const donneesEntreprise = (e: SaisieEntreprise, porteurId?: string): Record<string, unknown> => {
  const nom = texte(e.raisonSociale) ?? '';
  const d: Record<string, unknown> = {
    name: nom,
    siret: nettoyerSiret(e.siret),
    secteur: texte(e.secteur),
    opco: texte(e.opco) ?? 'A_VERIFIER',
    effectifInsee: texte(e.effectifInsee),
    anneeEffectif: e.anneeEffectif ?? null,
    tailleFinancement: texte(e.tailleFinancement) ?? 'A_VERIFIER',
    ville: texte(e.ville),
    region: e.region ?? null,
    typeRelation: 'PROSPECT',
    nePasProspecter: estANePasProspecter(nom),
    donneeTest: estDonneeTest(nom),
  };
  const adr = adresse(e.rue, e.codePostal, e.ville);
  if (adr) d.address = adr;
  if (porteurId) d.accountOwnerId = porteurId;
  return d;
};

// ---------------------------------------------------------------- Doublons
export type Doublon = { id: string; nom: string; motif: string };

const nomPersonne = (p: any) => `${p?.name?.firstName ?? ''} ${p?.name?.lastName ?? ''}`.trim() || 'Sans nom';
const guillemets = (s: string) => s.replace(/["\\]/g, '');

export const chercherDoublons = async (s: SaisieContact): Promise<{ email: Doublon[]; telephone: Doublon[] }> => {
  const email: Doublon[] = [];
  const telephone: Doublon[] = [];
  if (!vide(s.email)) {
    const mail = guillemets(String(s.email).trim());
    const r = await findRecords('people', `and(deletedAt[is]:NULL,emails.primaryEmail[ilike]:"${mail}")`, 5);
    email.push(...r.map((p) => ({ id: p.id, nom: nomPersonne(p), motif: 'même adresse mail' })));
  }
  const tel = lireTelephone(s.telephone);
  if (tel) {
    const r = await findRecords('people', `and(deletedAt[is]:NULL,phones.primaryPhoneNumber[like]:"%${tel.primaryPhoneNumber.slice(-9)}%")`, 5);
    telephone.push(...r.filter((p) => !email.some((d) => d.id === p.id)).map((p) => ({ id: p.id, nom: nomPersonne(p), motif: 'même téléphone' })));
  }
  return { email, telephone };
};

export const entrepriseParSiret = async (siret: string): Promise<{ id: string; name: string; nePasProspecter?: boolean } | null> => {
  const s = nettoyerSiret(siret);
  if (s.length !== 14) return null;
  const r = await findRecords('companies', `and(deletedAt[is]:NULL,siret[eq]:"${s}")`, 1);
  return r[0] ? { id: r[0].id, name: r[0].name, nePasProspecter: r[0].nePasProspecter } : null;
};

// ---------------------------------------------------------------- Écriture
const idCree = (res: any): string | undefined => {
  const data = res?.data ?? {};
  return (Object.values(data)[0] as any)?.id;
};

export const creerNote = async (titre: string, markdown: string, cible: { personId?: string; companyId?: string }) => {
  const noteId = idCree(await api.post('/rest/notes', { title: titre, bodyV2: { markdown } }));
  if (!noteId) return;
  if (cible.personId) await api.post('/rest/noteTargets', { noteId, targetPersonId: cible.personId });
  if (cible.companyId) await api.post('/rest/noteTargets', { noteId, targetCompanyId: cible.companyId });
};

export type ResultatEnregistrement =
  | { ok: true; personId: string; companyId: string | null; message: string; alertes: string[] }
  | { ok: false; message: string; erreurs?: Record<string, string>; doublons?: Doublon[]; confirmationPossible?: boolean };

export const enregistrerContact = async (s: SaisieContact, auteur?: string | null): Promise<ResultatEnregistrement> => {
  const erreurs = controlerSaisie(s);
  if (Object.keys(erreurs).length) return { ok: false, message: 'Certains champs sont à corriger.', erreurs };

  const { email, telephone } = await chercherDoublons(s);
  if (email.length) {
    return { ok: false, message: 'Ce mail existe déjà dans le CRM : ouvrez la fiche existante au lieu d’en créer une nouvelle.', doublons: email };
  }
  if (telephone.length && !s.confirmerTelephoneEnDouble) {
    return {
      ok: false,
      message: 'Ce numéro de téléphone est déjà sur une autre fiche. Vérifiez qu’il ne s’agit pas de la même personne.',
      doublons: telephone,
      confirmationPossible: true,
    };
  }

  const alertes: string[] = [];
  let companyId: string | null = null;
  if (s.type === 'ENTREPRISE') {
    const ent = s.entreprise ?? {};
    const existante = ent.id ? { id: ent.id, name: ent.raisonSociale ?? '' } : await entrepriseParSiret(ent.siret ?? '');
    if (existante) {
      companyId = existante.id;
    } else {
      const d = donneesEntreprise(ent, s.porteurAffairesId);
      companyId = idCree(await api.post('/rest/companies', d)) ?? null;
      if (!companyId) return { ok: false, message: 'L’entreprise n’a pas pu être créée. Réessayez.' };
      if (d.nePasProspecter) alertes.push(`${d.name} fait partie des entreprises à ne pas prospecter : la fiche est marquée « Ne pas prospecter ».`);
    }
  }

  let personId: string | undefined;
  try {
    personId = idCree(await api.post('/rest/people', donneesPersonne(s, companyId)));
  } catch (err: any) {
    return { ok: false, message: `La fiche n’a pas pu être créée : ${err?.message ?? 'erreur inconnue'}.` };
  }
  if (!personId) return { ok: false, message: 'La fiche n’a pas pu être créée. Réessayez.' };

  if (!vide(s.commentaire)) {
    const date = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
    await creerNote(`Commentaire à la création (${date})`, `${String(s.commentaire).trim()}\n\n— ${auteur ?? 'Formulaire Nouveau contact'}`, { personId });
  }
  return { ok: true, personId, companyId, message: 'Contact créé.', alertes };
};
