// Formulaire « Nouveau contact » (panneau latéral).
// - Depuis une fiche Entreprise : on ajoute directement un ou plusieurs contacts à cette entreprise.
// - Depuis la liste Entreprises : nouvelle entreprise (SIRET) et ses contacts en une fois.
// - Depuis la liste Personnes ou Cmd+K : contact d'entreprise ou particulier.
// Les contrôles sont ceux du serveur (src/lib/regles.ts) ; l'enregistrement passe par /formulaires/contact.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';
import { defineFrontComponent } from 'twenty-sdk/define';
import {
  AppPath,
  closeSidePanel,
  enqueueSnackbar,
  navigate,
  useSelectedObjectMetadata,
  useSelectedRecordIds,
} from 'twenty-sdk/front-component';
import { Callout } from 'twenty-ui/components/feedback';
import { LightButton, MainButton, SegmentedControl, TextArea, TextInput } from 'twenty-ui/components/input';
import { Loader } from 'twenty-ui/primitives/feedback';
import { Checkbox } from 'twenty-ui/primitives/input';
import { Heading, Text } from 'twenty-ui/primitives/typography';
import { useTheme } from 'twenty-ui/theme';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';
import { controlerSaisie, messageSiret, nettoyerSiret, type SaisieContact, type SaisieEntreprise } from 'src/lib/regles';

// ---------------------------------------------------------------- Listes
type Opt = { value: string; label: string };
const CIVILITES: Opt[] = [
  { value: 'MADAME', label: 'Madame' },
  { value: 'MONSIEUR', label: 'Monsieur' },
];
const ROLES: Opt[] = [
  { value: 'DECIDEUR_METIER', label: 'Décideur' },
  { value: 'RH_RECRUTEMENT', label: 'RH ou formation' },
  { value: 'RECRUTEUR', label: 'Recruteur' },
  { value: 'MANAGER_METIER', label: 'Manager métier' },
];
const STATUTS: Opt[] = [
  { value: 'DEMANDEUR_EMPLOI', label: 'Demandeur d’emploi' },
  { value: 'SALARIE', label: 'Salarié' },
  { value: 'INTERIMAIRE', label: 'Intérimaire' },
  { value: 'INDEPENDANT', label: 'Freelance ou indépendant' },
  { value: 'GERANT', label: 'Gérant' },
  { value: 'AUTRE', label: 'Autre' },
];
const ORIGINES: Opt[] = [
  { value: 'PROSPECTION_SORTANTE', label: 'Prospection' },
  { value: 'SITE_WEB', label: 'Site web' },
  { value: 'OFFRE_EMPLOI', label: 'Offre d’emploi' },
  { value: 'APPEL_OFFRES', label: 'Appel d’offres' },
  { value: 'RECOMMANDATION', label: 'Recommandation' },
  { value: 'SALON', label: 'Salon' },
  { value: 'AUTRE', label: 'Autre' },
];
const PROJETS: Opt[] = [
  { value: 'MONTEE_COMPETENCES', label: 'Montée en compétences' },
  { value: 'RECONVERSION', label: 'Reconversion' },
  { value: 'VAE', label: 'VAE' },
  { value: 'RECHERCHE_EMPLOI', label: 'Recherche d’emploi' },
];
const DIPLOMES: Opt[] = [
  { value: 'SANS_DIPLOME', label: 'Sans diplôme' },
  { value: 'CAP_BEP', label: 'CAP-BEP' },
  { value: 'BAC', label: 'Bac' },
  { value: 'BAC_2', label: 'Bac+2' },
  { value: 'BAC_3', label: 'Bac+3' },
  { value: 'BAC_5_PLUS', label: 'Bac+5 et plus' },
];
const OPCOS: Opt[] = [
  { value: 'A_VERIFIER', label: 'À vérifier' },
  { value: 'AKTO', label: 'AKTO' },
  { value: 'ATLAS', label: 'Atlas' },
  { value: 'CONSTRUCTYS', label: 'Constructys' },
  { value: 'OPCO_2I', label: 'OPCO 2i' },
  { value: 'OPCO_EP', label: 'OPCO EP' },
  { value: 'OPCOMMERCE', label: 'L’Opcommerce' },
  { value: 'UNIFORMATION', label: 'Uniformation' },
  { value: 'AFDAS', label: 'AFDAS' },
  { value: 'OCAPIAT', label: 'OCAPIAT' },
  { value: 'OPCO_MOBILITES', label: 'OPCO Mobilités' },
  { value: 'OPCO_SANTE', label: 'OPCO Santé' },
];
const TAILLES: Opt[] = [
  { value: 'MOINS_11', label: 'Moins de 11' },
  { value: 'DE_11_A_49', label: '11 à 49' },
  { value: 'DE_50_A_299', label: '50 à 299' },
  { value: 'PLUS_300', label: '300 et plus' },
  { value: 'A_VERIFIER', label: 'À vérifier' },
];

// ---------------------------------------------------------------- Types locaux
type Contact = {
  cle: number;
  civilite?: string;
  prenom?: string;
  nom?: string;
  poste?: string;
  email?: string;
  telephone?: string;
  role?: string;
  linkedin?: string;
  confirmerTelephoneEnDouble?: boolean;
  erreurs?: Record<string, string>;
  message?: string;
  doublons?: { id: string; nom: string; motif: string }[];
  confirmationPossible?: boolean;
};

type Fiche = SaisieEntreprise & {
  raisonSociale: string;
  ferme?: boolean;
  estSiege?: boolean;
  nePasProspecter?: boolean;
  adresse?: { rue: string; codePostal: string; ville: string };
  existante?: { id: string; name: string; nePasProspecter?: boolean } | null;
};

type Membre = { id: string; nom: string };

const client = () => new RestApiClient();
let compteur = 1;
const nouveauContact = (): Contact => ({ cle: compteur++ });

// ---------------------------------------------------------------- Petits éléments
const Bloc = ({ titre, children }: { titre: string; children: ReactNode }) => {
  const theme = useTheme();
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing['3'], paddingBlock: theme.spacing['2'] }}>
      <Heading level={3}>{titre}</Heading>
      {children}
    </section>
  );
};

const Ligne = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: theme.spacing['3'] }}>{children}</div>;
};

const Case = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => {
  const theme = useTheme();
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: theme.spacing['2'], cursor: 'pointer' }}>
      <Checkbox checked={checked} onCheckedChange={(v: boolean) => onChange(Boolean(v))} />
      <Text>{label}</Text>
    </label>
  );
};

// Choix en boutons toujours visibles (les listes déroulantes s'ouvrent mal dans le panneau latéral).
// Un second clic sur le bouton choisi le désélectionne (sauf champ obligatoire).
const Choix = (p: { label: string; options: Opt[]; value?: string; onChange: (v: string) => void; error?: string; obligatoire?: boolean }) => {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label={p.label} style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing['1'], minWidth: 0 }}>
      <Text weight="medium" color="secondary">{p.obligatoire ? `${p.label} *` : p.label}</Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: theme.spacing['1'] }}>
        {p.options.map((o) =>
          o.value === p.value ? (
            <MainButton key={o.value} role="radio" aria-checked onClick={() => (p.obligatoire ? undefined : p.onChange(''))}>
              {`✓ ${o.label}`}
            </MainButton>
          ) : (
            <LightButton key={o.value} role="radio" aria-checked={false} onClick={() => p.onChange(o.value)}>
              {o.label}
            </LightButton>
          ),
        )}
      </div>
      {p.error ? <Text style={{ color: theme.font.color.danger }}>{p.error}</Text> : null}
    </div>
  );
};

const Champ = (p: { label: string; value?: string; onChange: (v: string) => void; error?: string; obligatoire?: boolean; type?: string; placeholder?: string }) => (
  <TextInput
    label={p.obligatoire ? `${p.label} *` : p.label}
    value={p.value ?? ''}
    onChange={(e) => p.onChange(e.target.value)}
    error={p.error}
    type={p.type}
    placeholder={p.placeholder}
  />
);

// ---------------------------------------------------------------- Formulaire
const NouveauContact = () => {
  const theme = useTheme();
  const ids = useSelectedRecordIds();
  const objet = useSelectedObjectMetadata()?.nameSingular;
  const entrepriseFixeId = objet === 'company' && ids.length === 1 ? ids[0] : null;

  const [type, setType] = useState<'ENTREPRISE' | 'PARTICULIER' | null>(objet === 'company' ? 'ENTREPRISE' : null);
  const [membres, setMembres] = useState<Membre[]>([]);
  const [porteur, setPorteur] = useState<string | undefined>();
  const [origine, setOrigine] = useState<string | undefined>();
  const [commentaire, setCommentaire] = useState('');
  const [nePasContacter, setNePasContacter] = useState(false);

  // Entreprise
  const [entreprise, setEntreprise] = useState<Fiche | null>(null);
  const [saisieManuelle, setSaisieManuelle] = useState(false);
  const [siret, setSiret] = useState('');
  const [nomRecherche, setNomRecherche] = useState('');
  const [villeRecherche, setVilleRecherche] = useState('');
  const [resultats, setResultats] = useState<Fiche[]>([]);
  const [recherche, setRecherche] = useState<{ enCours: boolean; message?: string; erreur?: boolean }>({ enCours: false });
  const [erreursEntreprise, setErreursEntreprise] = useState<Record<string, string>>({});

  // Contacts (entreprise) et particulier
  const [contacts, setContacts] = useState<Contact[]>([nouveauContact()]);
  const [part, setPart] = useState<Partial<SaisieContact> & Contact>(nouveauContact());

  const [enregistrement, setEnregistrement] = useState(false);
  const [messageGeneral, setMessageGeneral] = useState<string | null>(null);

  // Porteurs d'affaires (la personne connectée par défaut) et entreprise de la fiche ouverte
  useEffect(() => {
    client()
      .get<any>('/s/formulaires/contexte')
      .then((r) => {
        setMembres(r?.membres ?? []);
        if (r?.moi) setPorteur((p) => p ?? r.moi);
      })
      .catch((err: any) => setMessageGeneral(`Le formulaire n’arrive pas à joindre le CRM (${err?.status ?? ''} ${err?.message ?? 'erreur inconnue'}). Faites une capture d’écran de ce message.`));
  }, []);

  useEffect(() => {
    if (!entrepriseFixeId) return;
    client()
      .get<any>(`/rest/companies/${entrepriseFixeId}`)
      .then((r) => {
        const c: any = Object.values(r?.data ?? {})[0];
        if (c) setEntreprise({ id: c.id, raisonSociale: c.name, siret: c.siret ?? '', nePasProspecter: Boolean(c.nePasProspecter), existante: { id: c.id, name: c.name } });
      })
      .catch(() => setMessageGeneral('L’entreprise n’a pas pu être chargée.'));
  }, [entrepriseFixeId]);

  // ------------------------------------------------------------ Recherche d'entreprise
  // Chaque recherche porte un numéro : seule la réponse de la dernière recherche est affichée.
  const numeroRecherche = useRef(0);
  const lancerRecherche = async (parSiret: boolean) => {
    if (parSiret) {
      const err = messageSiret(siret);
      if (err) return setErreursEntreprise({ siret: err });
    }
    const n = ++numeroRecherche.current;
    setErreursEntreprise({});
    setRecherche({ enCours: true });
    try {
      const r = await client().post<any>('/s/formulaires/entreprise', parSiret ? { siret } : { nom: nomRecherche, ville: villeRecherche });
      if (n !== numeroRecherche.current) return;
      if (!r?.ok) return setRecherche({ enCours: false, message: r?.message ?? 'Recherche impossible.', erreur: true });
      const fiches: Fiche[] = r.fiches ?? [];
      if (parSiret && r.existante) {
        choisir({ id: r.existante.id, raisonSociale: r.existante.name, siret: nettoyerSiret(siret), existante: r.existante, nePasProspecter: r.existante.nePasProspecter });
        return setRecherche({ enCours: false });
      }
      if (parSiret && fiches.length === 1) {
        choisir(fiches[0]);
        return setRecherche({ enCours: false });
      }
      setResultats(fiches);
      setRecherche({ enCours: false, message: r.message || undefined });
    } catch (err: any) {
      if (n === numeroRecherche.current) {
        setRecherche({ enCours: false, message: `La recherche a échoué (${err?.status ?? ''} ${err?.message ?? 'erreur inconnue'}). Faites une capture d’écran de ce message.`, erreur: true });
      }
    }
  };

  // Recherche en direct : SIRET complet (14 chiffres) → l'entreprise ; nom (3 lettres et plus) → la liste.
  useEffect(() => {
    if (saisieManuelle || entreprise) return;
    if (nettoyerSiret(siret).length !== 14) return;
    const t = setTimeout(() => lancerRecherche(true), 300);
    return () => clearTimeout(t);
  }, [siret]);

  useEffect(() => {
    if (saisieManuelle || entreprise) return;
    if (nomRecherche.trim().length < 3) {
      numeroRecherche.current++;
      setResultats([]);
      setRecherche({ enCours: false });
      return;
    }
    const t = setTimeout(() => lancerRecherche(false), 500);
    return () => clearTimeout(t);
  }, [nomRecherche, villeRecherche]);

  const choisir = (f: Fiche) => {
    setResultats([]);
    if (f.existante) {
      setEntreprise({ ...f, id: f.existante.id, raisonSociale: f.existante.name, nePasProspecter: f.existante.nePasProspecter ?? f.nePasProspecter });
      return;
    }
    setEntreprise({
      ...f,
      id: null,
      rue: f.adresse?.rue ?? f.rue,
      codePostal: f.adresse?.codePostal ?? f.codePostal,
      ville: f.adresse?.ville ?? f.ville,
    });
    setSaisieManuelle(true);
  };

  const majEntreprise = (champ: keyof Fiche, valeur: any) => setEntreprise((e) => ({ ...(e ?? { raisonSociale: '' }), [champ]: valeur }));

  const reinitialiserEntreprise = () => {
    setEntreprise(null);
    setSaisieManuelle(false);
    setResultats([]);
    setRecherche({ enCours: false });
  };

  // ------------------------------------------------------------ Enregistrement
  const commun = (): Partial<SaisieContact> => ({
    porteurAffairesId: porteur,
    origine,
    commentaire,
    nePasContacter,
  });

  const envoyer = async (saisie: SaisieContact) => client().post<any>('/s/formulaires/contact', saisie);

  const enregistrerEntreprise = async () => {
    const ent: SaisieEntreprise = entreprise?.id
      ? { id: entreprise.id, raisonSociale: entreprise.raisonSociale }
      : { ...(entreprise ?? {}), siret: nettoyerSiret(entreprise?.siret ?? siret) };
    // Contrôle de tous les contacts avant d'envoyer quoi que ce soit
    let erreurTrouvee = false;
    const verifies = contacts.map((c) => {
      const erreurs = controlerSaisie({ ...commun(), ...c, type: 'ENTREPRISE', entreprise: ent } as SaisieContact);
      const { siret: eSiret, raisonSociale: eRs, ...duContact } = erreurs;
      if (eSiret || eRs) setErreursEntreprise({ ...(eSiret ? { siret: eSiret } : {}), ...(eRs ? { raisonSociale: eRs } : {}) });
      if (Object.keys(erreurs).length) erreurTrouvee = true;
      return { ...c, erreurs: duContact, message: undefined };
    });
    setContacts(verifies);
    if (erreurTrouvee) return setMessageGeneral('Certains champs sont à corriger (en rouge).');

    let entrepriseId = ent.id ?? null;
    const restants: Contact[] = [];
    let crees = 0;
    for (const c of verifies) {
      const { cle, erreurs, message, doublons, confirmationPossible, ...champs } = c;
      const r = await envoyer({ ...commun(), ...champs, type: 'ENTREPRISE', entreprise: entrepriseId ? { id: entrepriseId, raisonSociale: ent.raisonSociale } : ent } as SaisieContact);
      if (r?.ok) {
        crees++;
        entrepriseId = r.companyId ?? entrepriseId;
        for (const a of r.alertes ?? []) await enqueueSnackbar({ message: a, variant: 'warning' as any });
      } else {
        restants.push({ ...c, erreurs: r?.erreurs ?? {}, message: r?.message, doublons: r?.doublons, confirmationPossible: r?.confirmationPossible });
      }
    }
    if (entrepriseId && !entreprise?.id) setEntreprise((e) => ({ ...(e as Fiche), id: entrepriseId, existante: { id: entrepriseId as string, name: ent.raisonSociale ?? '' } }));
    if (restants.length) {
      setContacts(restants);
      return setMessageGeneral(
        crees ? `${crees} contact(s) créé(s). Le(s) contact(s) restant(s) ci-dessous sont à vérifier.` : 'Le contact n’a pas été créé : voir le message sous le contact.',
      );
    }
    await enqueueSnackbar({ message: `${crees} contact(s) enregistré(s) dans l’entreprise.`, variant: 'success' });
    if (entrepriseId) await ouvrir('company', entrepriseId);
  };

  const enregistrerParticulier = async () => {
    const { cle, erreurs, message, doublons, confirmationPossible, ...champs } = part;
    const saisie = { ...commun(), ...champs, type: 'PARTICULIER' } as SaisieContact;
    const err = controlerSaisie(saisie);
    if (Object.keys(err).length) {
      setPart((p) => ({ ...p, erreurs: err }));
      return setMessageGeneral('Certains champs sont à corriger (en rouge).');
    }
    const r = await envoyer(saisie);
    if (!r?.ok) {
      setPart((p) => ({ ...p, erreurs: r?.erreurs ?? {}, message: r?.message, doublons: r?.doublons, confirmationPossible: r?.confirmationPossible }));
      return setMessageGeneral(r?.message ?? 'Le contact n’a pas été créé.');
    }
    await enqueueSnackbar({ message: 'Contact enregistré.', variant: 'success' });
    await ouvrir('person', r.personId);
  };

  const ouvrir = async (objectNameSingular: string, objectRecordId: string) => {
    await closeSidePanel();
    await navigate(AppPath.RecordShowPage, { objectNameSingular, objectRecordId });
  };

  const enregistrer = async () => {
    setMessageGeneral(null);
    if (!type) return setMessageGeneral('Choisissez d’abord « Contact d’entreprise » ou « Particulier ».');
    if (type === 'ENTREPRISE' && !entreprise) return setMessageGeneral('Recherchez ou saisissez d’abord l’entreprise.');
    setEnregistrement(true);
    try {
      if (type === 'ENTREPRISE') await enregistrerEntreprise();
      else await enregistrerParticulier();
    } catch {
      setMessageGeneral('L’enregistrement a échoué (connexion ?). Rien n’a été perdu : réessayez.');
    } finally {
      setEnregistrement(false);
    }
  };

  // ------------------------------------------------------------ Rendu : contact
  const majContact = (cle: number, champ: keyof Contact, valeur: any) =>
    setContacts((cs) => cs.map((c) => (c.cle === cle ? { ...c, [champ]: valeur, erreurs: { ...(c.erreurs ?? {}), [champ]: '' } } : c)));

  const Doublons = ({ c, onConfirmer }: { c: Contact; onConfirmer: (v: boolean) => void }) =>
    c.message ? (
      <Callout
        status={c.confirmationPossible ? 'warning' : 'error'}
        title={c.message}
        description={
          <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing['1'] }}>
            {(c.doublons ?? []).map((d) => (
              <LightButton key={d.id} onClick={() => ouvrir('person', d.id)}>
                {`Ouvrir la fiche de ${d.nom} (${d.motif})`}
              </LightButton>
            ))}
            {c.confirmationPossible ? (
              <Case label="Ce n’est pas la même personne : créer quand même" checked={Boolean(c.confirmerTelephoneEnDouble)} onChange={onConfirmer} />
            ) : null}
          </div>
        }
      />
    ) : null;

  const blocContactEntreprise = (c: Contact, i: number) => {
    const e = c.erreurs ?? {};
    const m = (champ: keyof Contact) => (v: any) => majContact(c.cle, champ, v);
    return (
      <Bloc key={c.cle} titre={contacts.length > 1 ? `Contact ${i + 1}` : 'Contact'}>
        <Ligne>
          <Choix label="Civilité" obligatoire options={CIVILITES} value={c.civilite} onChange={m('civilite')} error={e.civilite} />
          <Champ label="Prénom" obligatoire value={c.prenom} onChange={m('prenom')} error={e.prenom} />
          <Champ label="Nom" obligatoire value={c.nom} onChange={m('nom')} error={e.nom} />
        </Ligne>
        <Ligne>
          <Champ label="Poste" obligatoire value={c.poste} onChange={m('poste')} error={e.poste} />
          <Choix label="Rôle" options={ROLES} value={c.role} onChange={m('role')} />
        </Ligne>
        <Ligne>
          <Champ label="Téléphone" value={c.telephone} onChange={m('telephone')} error={e.telephone} placeholder="06 12 34 56 78" type="tel" />
          <Champ label="Mail" value={c.email} onChange={m('email')} error={e.email} type="email" />
        </Ligne>
        <Text color="tertiary">Au moins un téléphone ou un mail.</Text>
        <Champ label="LinkedIn" value={c.linkedin} onChange={m('linkedin')} placeholder="https://www.linkedin.com/in/…" />
        <Doublons c={c} onConfirmer={m('confirmerTelephoneEnDouble')} />
        {contacts.length > 1 ? (
          <div>
            <LightButton onClick={() => setContacts((cs) => cs.filter((x) => x.cle !== c.cle))}>Retirer ce contact</LightButton>
          </div>
        ) : null}
      </Bloc>
    );
  };

  // ------------------------------------------------------------ Rendu : entreprise
  const blocEntreprise = () => {
    if (entrepriseFixeId || entreprise?.existante) {
      return (
        <Bloc titre="Entreprise">
          {entreprise ? (
            <Callout
              status={entreprise.nePasProspecter ? 'warning' : 'info'}
              title={entreprise.raisonSociale}
              description={
                entreprise.nePasProspecter
                  ? 'Entreprise « Ne pas prospecter » : les contacts seront créés, mais aucune démarche commerciale ne doit être engagée.'
                  : 'Entreprise déjà dans le CRM : les contacts ci-dessous y seront ajoutés.'
              }
            />
          ) : (
            <Loader />
          )}
          {!entrepriseFixeId ? (
            <div>
              <LightButton onClick={reinitialiserEntreprise}>Changer d’entreprise</LightButton>
            </div>
          ) : null}
        </Bloc>
      );
    }
    const e = entreprise;
    const ee = erreursEntreprise;
    return (
      <Bloc titre="Entreprise">
        {!saisieManuelle ? (
          <>
            <Ligne>
              <Champ label="SIRET" obligatoire value={siret} onChange={setSiret} error={ee.siret} placeholder="14 chiffres" />
            </Ligne>
            <div>
              <MainButton onClick={() => lancerRecherche(true)} disabled={recherche.enCours}>
                Rechercher par SIRET
              </MainButton>
            </div>
            <Text color="tertiary">
              Ou tapez le nom : les établissements et leurs SIRET s’affichent au fur et à mesure (ajoutez la ville ou le code postal pour affiner).
            </Text>
            <Ligne>
              <Champ label="Nom de l’entreprise" value={nomRecherche} onChange={setNomRecherche} />
              <Champ label="Ville ou code postal" value={villeRecherche} onChange={setVilleRecherche} />
            </Ligne>
            <div style={{ display: 'flex', gap: theme.spacing['2'], flexWrap: 'wrap' }}>
 <LightButton onClick={() => { setSaisieManuelle(true); setEntreprise({ raisonSociale: '', siret: nettoyerSiret(siret), opco: 'A_VERIFIER', tailleFinancement: 'A_VERIFIER' }); }}>
                Saisir à la main
              </LightButton>
            </div>
            {recherche.enCours ? <Text color="secondary">Recherche en cours…</Text> : null}
            {!recherche.enCours && resultats.length ? <Text color="secondary">{`${resultats.length} établissement(s) trouvé(s) : cliquez sur le bon.`}</Text> : null}
            {recherche.message ? <Callout status={recherche.erreur ? 'error' : 'neutral'} title={recherche.message} /> : null}
            {resultats.map((f) => (
              <LightButton key={f.siret} onClick={() => choisir(f)}>
                {`${f.raisonSociale}${f.estSiege ? ' (siège)' : ''} – ${f.adresse?.codePostal ?? ''} ${f.adresse?.ville ?? ''} – SIRET ${f.siret} – ${f.effectifInsee}${f.existante ? ' – déjà dans le CRM' : ''}${f.ferme ? ' – fermé' : ''}`}
              </LightButton>
            ))}
          </>
        ) : (
          <>
            {e?.nePasProspecter ? (
              <Callout status="warning" title="Entreprise à ne pas prospecter" description="Elle fait partie de la liste « Ne pas prospecter » : la fiche sera marquée comme telle." />
            ) : null}
            {e?.ferme ? <Callout status="warning" title="Cet établissement est fermé." /> : null}
            <Text color="tertiary">Rempli automatiquement quand c’est possible : vérifiez et corrigez si besoin.</Text>
            <Ligne>
              <Champ label="SIRET" obligatoire value={e?.siret ?? ''} onChange={(v) => majEntreprise('siret', v)} error={ee.siret} />
              <Champ label="Raison sociale" obligatoire value={e?.raisonSociale ?? ''} onChange={(v) => majEntreprise('raisonSociale', v)} error={ee.raisonSociale} />
            </Ligne>
            <Champ label="Secteur (code NAF)" value={e?.secteur ?? ''} onChange={(v) => majEntreprise('secteur', v)} />
            <Ligne>
              <Choix label="OPCO" options={OPCOS} value={e?.opco ?? 'A_VERIFIER'} onChange={(v) => majEntreprise('opco', v)} />
              <Choix label="Taille" options={TAILLES} value={e?.tailleFinancement ?? 'A_VERIFIER'} onChange={(v) => majEntreprise('tailleFinancement', v)} />
            </Ligne>
            <Ligne>
              <Champ label="Effectif (INSEE)" value={e?.effectifInsee ?? ''} onChange={(v) => majEntreprise('effectifInsee', v)} />
              <Champ label="Année de l’effectif" value={e?.anneeEffectif ? String(e.anneeEffectif) : ''} onChange={(v) => majEntreprise('anneeEffectif', Number(v.replace(/\D/g, '')) || null)} />
            </Ligne>
            {e?.opco === 'A_VERIFIER' ? (
              <Text color="tertiary">OPCO à vérifier sur quel-est-mon-opco.francecompetences.fr (avec le SIRET).</Text>
            ) : null}
            <Champ label="Adresse" value={e?.rue ?? ''} onChange={(v) => majEntreprise('rue', v)} />
            <Ligne>
              <Champ label="Code postal" value={e?.codePostal ?? ''} onChange={(v) => majEntreprise('codePostal', v)} />
              <Champ label="Ville" value={e?.ville ?? ''} onChange={(v) => majEntreprise('ville', v)} />
            </Ligne>
            <div>
              <LightButton onClick={reinitialiserEntreprise}>Chercher une autre entreprise</LightButton>
            </div>
          </>
        )}
      </Bloc>
    );
  };

  // ------------------------------------------------------------ Rendu : particulier
  const blocParticulier = () => {
    const e = part.erreurs ?? {};
    const m = (champ: string) => (v: any) => setPart((p) => ({ ...p, [champ]: v, erreurs: { ...(p.erreurs ?? {}), [champ]: '' } }));
    const s = part.statutPro;
    return (
      <>
        <Bloc titre="Identité">
          <Ligne>
            <Choix label="Civilité" obligatoire options={CIVILITES} value={part.civilite} onChange={m('civilite')} error={e.civilite} />
            <Champ label="Prénom" obligatoire value={part.prenom} onChange={m('prenom')} error={e.prenom} />
            <Champ label="Nom" obligatoire value={part.nom} onChange={m('nom')} error={e.nom} />
          </Ligne>
          <Ligne>
            <Champ label="Mail" obligatoire value={part.email} onChange={m('email')} error={e.email} type="email" />
            <Champ label="Téléphone" obligatoire value={part.telephone} onChange={m('telephone')} error={e.telephone} placeholder="06 12 34 56 78" type="tel" />
          </Ligne>
          <Doublons c={part} onConfirmer={m('confirmerTelephoneEnDouble')} />
        </Bloc>
        <Bloc titre="Situation">
          <Ligne>
            <Choix label="Statut professionnel" obligatoire options={STATUTS} value={s} onChange={m('statutPro')} error={e.statutPro} />
            <Champ label="Métier actuel ou dernier métier" obligatoire value={part.poste} onChange={m('poste')} error={e.poste} />
          </Ligne>
          {s === 'DEMANDEUR_EMPLOI' ? <Case label="Intéressé par une POEI" checked={Boolean(part.interessePoei)} onChange={m('interessePoei')} /> : null}
          {s === 'SALARIE' || s === 'INTERIMAIRE' ? (
            <Champ label={s === 'INTERIMAIRE' ? 'Agence d’intérim' : 'Employeur'} value={part.nomEmployeur} onChange={m('nomEmployeur')} />
          ) : null}
          {s === 'INDEPENDANT' || s === 'GERANT' ? (
            <Champ label="SIRET" value={part.siretIndependant} onChange={m('siretIndependant')} error={e.siretIndependant} placeholder="14 chiffres" />
          ) : null}
          <Ligne>
            <Choix label="Projet" options={PROJETS} value={part.projet} onChange={m('projet')} />
            <Choix label="Niveau de diplôme" options={DIPLOMES} value={part.niveauDiplome} onChange={m('niveauDiplome')} />
          </Ligne>
          <Ligne>
            <Champ label="Disponibilité" value={part.disponibilite} onChange={m('disponibilite')} />
            <Champ label="Zone de mobilité" value={part.zoneMobilite} onChange={m('zoneMobilite')} />
          </Ligne>
          <Champ label="Adresse" value={part.rue} onChange={m('rue')} />
          <Ligne>
            <Champ label="Code postal" value={part.codePostal} onChange={m('codePostal')} />
            <Champ label="Ville" value={part.ville} onChange={m('ville')} />
          </Ligne>
          <Champ label="LinkedIn" value={part.linkedin} onChange={m('linkedin')} placeholder="https://www.linkedin.com/in/…" />
          <Text color="tertiary">Le CV s’ajoute ensuite dans l’onglet « Fichiers » de la fiche.</Text>
        </Bloc>
      </>
    );
  };

  // ------------------------------------------------------------ Rendu
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing['4'], padding: theme.spacing['4'], minWidth: 0 }}>
      {!entrepriseFixeId ? (
        <SegmentedControl
          aria-label="Type de contact"
          fullWidth
          itemWidth="equal"
          value={type ?? ''}
          onValueChange={(v: string) => setType(v as 'ENTREPRISE' | 'PARTICULIER')}
          options={[
            { value: 'ENTREPRISE', label: 'Contact d’entreprise' },
            { value: 'PARTICULIER', label: 'Particulier' },
          ]}
        />
      ) : null}

      {type === 'ENTREPRISE' ? (
        <>
          {blocEntreprise()}
          {contacts.map(blocContactEntreprise)}
          <div>
            <LightButton onClick={() => setContacts((cs) => [...cs, nouveauContact()])}>+ Ajouter un autre contact</LightButton>
          </div>
        </>
      ) : null}
      {type === 'PARTICULIER' ? blocParticulier() : null}

      {type ? (
        <Bloc titre="Suivi">
          <Ligne>
            <Choix label="Porteur d’affaires" obligatoire options={membres.map((x) => ({ value: x.id, label: x.nom }))} value={porteur} onChange={setPorteur} />
            <Choix label="Origine" options={ORIGINES} value={origine} onChange={setOrigine} />
          </Ligne>
          <TextArea label="Commentaire" value={commentaire} onChange={(e) => setCommentaire(e.target.value)} />
          <Case label="Ne pas contacter" checked={nePasContacter} onChange={setNePasContacter} />
          <Text color="tertiary">Le consentement de prospection d’un particulier n’est jamais coché par ce formulaire.</Text>
        </Bloc>
      ) : (
        <Text color="secondary">Choisissez le type de contact pour afficher le formulaire.</Text>
      )}

      {messageGeneral ? <Callout status="error" title={messageGeneral} /> : null}
      {type ? (
        <div>
          <MainButton onClick={enregistrer} disabled={enregistrement}>
            {enregistrement ? 'Enregistrement…' : 'Enregistrer'}
          </MainButton>
        </div>
      ) : null}
    </div>
  );
};

export default defineFrontComponent({
  universalIdentifier: FORMULAIRE_CONTACT.front,
  name: 'nouveau-contact',
  description: 'Formulaire « Nouveau contact » : entreprise (SIRET) et ses contacts, ou particulier',
  component: NouveauContact,
});
