export const APP_DISPLAY_NAME = 'ESME Executive Education';
export const APP_DESCRIPTION = 'Workflows, fonctions et agents du CRM ESME Executive Education';
export const APPLICATION_UNIVERSAL_IDENTIFIER = '64475532-97a2-4a1b-81c6-b4faa8ea1448';
export const DEFAULT_ROLE_UNIVERSAL_IDENTIFIER = '8346293b-ccb2-49bc-b3a3-a8eba286d517';
export const HEALTH_CHECK_UNIVERSAL_IDENTIFIER = 'c7fe5c6b-77e2-4e86-abdc-78015030d9ec';

// Workflow de test (phase 0)
export const WF_TEST = {
  workflow: '1e1b7ded-0fdf-48e5-925d-a9c5080f0878',
  trigger: 'b38f458c-2928-4aab-968b-b71948af31ac',
  createNote: '40cb5f3c-0bed-4877-b1bd-920101b9d6b4',
};

// Bouton « RDV planifié »
export const WF_RDV = {
  workflow: '81d334c9-b502-4c77-bc2c-fb908f6c5660',
  trigger: '437819fe-97ef-409f-b271-7d47a385c5d4',
  step: '175183dd-6817-4cca-b02d-65ac5022769d',
};
export const LF_RDV_PLANIFIE = '07157e41-e42c-424d-83f4-b7c4b1900b7e';

// Téléphonie Zadarma
export const ZADARMA = {
  lfConnecter: '93172839-2b7d-45f8-b608-8bdefe12fd7f',
  lfVerifier: 'd6c38f88-0b2e-49c1-b33c-ab95ab400ef7',
  varCleApi: '636dbd0e-90a2-4e83-a041-360023e7defe',
  varSecretApi: 'd7c095f8-eba6-4c80-aba8-00d4de12d478',
  varTranscription: 'df87934a-cc70-4dc2-a1f3-5765c8b3d919',
  varLangue: '8a26d73d-5106-4195-b5f5-b38b0038e70a',
  lfWebhook: 'f571eb8e-5c5d-4a85-8dcf-95fe04fb4ba0',
  lfWebhookEcho: '5853d53d-c7bf-46af-9df2-ea9537725ca9',
  lfAppeler: '7ab4e43c-9e7c-4dea-87f2-862a6bf1711a',
  lfSuivi: '437a2440-0b66-45d9-b67b-4f48845eb6cf',
  frontAppeler: '17f3fb1d-0f90-4107-8e6a-7353a0d82063',
  cmdAppelerPersonne: '6224efae-7e27-4ec9-93d1-1dd5572db659',
  cmdAppelerAffaire: 'af3636a2-2a81-4753-9be5-62e2ad2a7bef',
};

// Session choisie sur une affaire
export const LF_AFFAIRE_SESSION_MODIFIEE = 'ed8df63b-29ac-4464-96d3-b254e7d0d9b1';
export const LF_AFFAIRE_SESSION_CREEE = 'b3defb63-d854-48ad-8598-1f4bdd77d8e0';

// Formulaire « Nouveau contact »
export const FORMULAIRE_CONTACT = {
  lfEntreprise: '22691669-e535-4268-85e5-4cbe7354ad29',
  lfContexte: '8eb0e140-cc00-4946-aa6e-9a3c8ba8e4c0',
  lfEnregistrer: '8356baee-2fcf-4346-8588-45eae8fbc896',
  front: '154d98f0-8eee-4bc3-8d4c-a9a2dda449b0',
  cmdPersonnes: '9a8da663-0201-4f26-8f75-d2a2770219d8',
  cmdEntreprisesListe: '907f8b98-6aa1-41c4-baf6-fab02d75dd70',
  cmdEntrepriseFiche: 'a137cf7d-2f0a-4df0-8c40-edf4a1f88527',
  cmdGlobal: 'd57ccabd-9ea9-476a-9dc4-d7601d96b13a',
};

// Garde : un contact déjà rattaché à une entreprise n'est pas déplacé par le workflow
// d'exemple « Create company when adding a new person » (laissé actif à la demande d'ESME).
export const LF_PERSONNE_ENTREPRISE_PROTEGEE = '74cdb1e6-e769-4351-8c3d-c648191fa82c';

// Remplissage automatique d'une entreprise à partir de son SIRET
export const COMPLETER_ENTREPRISE = {
  lfCreee: '7dbb5a11-a8e6-456f-b2e8-595a5ee6f9ff',
  lfSiretModifie: '200b0b4e-ea8a-45cd-a8ac-c0be3f8d8d8d',
  lfRoute: 'd546d087-448c-41b1-85e0-5800a4adb558',
  front: '22a3e99d-ec74-423d-a11e-a938e3f2195d',
  cmd: 'd6e94a0f-5793-4386-939d-49d291fbc11e',
};

// Diagnostic du formulaire : dernières demandes reçues par le serveur
export const LF_FORMULAIRE_TRACE = '24ff388e-b2f8-43a0-966f-8980475dd3ff';

// Nom automatique des opportunités : code(s) formation – entreprise – participants – montant
export const NOM_AFFAIRE = {
  lfAffaireCreee: 'd262f1fd-b6af-4e9b-977a-6926f1291eb9',
  lfAffaireModifiee: 'a59b366b-cf04-4a25-bdd6-0f074f5a575a',
  lfLigneCreee: 'b2c2ede1-bab8-41ec-8369-69bf4de43600',
  lfLigneModifiee: 'ed53fe54-22ac-41fa-9073-5e15db1d9dc1',
  lfLigneSupprimee: '5cf2a430-e48c-4bbb-831f-be420fd786a0',
  lfRoute: '3bb67cf6-f4ac-4dc6-bd9c-d69f700d527c',
};

// Mails automatiques : la fonction prépare le mail, le workflow l'envoie depuis la boîte du conseiller
export const MAILS = {
  evenement: '993eab46-ab4f-4439-aa0a-33027a13542e',
  workflow: '6cdd4ce8-2f8d-408d-870d-9e3ff2dfa965',
  trigger: '94675ad1-a385-48f5-bfbb-adc173ecab55',
  envoi: 'bf47d56b-d709-4e5a-9874-ece3ad6e924d',
  lfEssai: '44bc21e4-a4cd-4be2-9686-61a8356e232c',
  journal: 'b0891af3-ca27-480f-9aa9-ad738139a508',
  lfEtapeCreee: 'c921cb91-dbf7-4bfd-8329-d4801e4c9304',
  lfEtapeModifiee: '2da783b0-a080-4a82-9824-9d67c3306ad9',
  lfFile: '0673f2ca-4cdf-4948-80ef-4750e1175830',
  lfFileRoute: '57abfb77-985d-42d5-8acd-ea37b94cfc46',
  lfCandidatureCreee: 'a666c09a-e656-4e5e-959f-d63e4677111f',
  lfCandidatureModifiee: '2b2d30f2-0927-4e2a-995c-24bfde2a2de1',
  lfClic: '62f79476-ae73-4384-8e73-638c93eaf2e2',
  lfEssaiSuiteAppel: '87a38358-39f3-42ec-9e02-bd6571f77bdf',
  lfBrouillonValide: '8f827ff5-0454-4f4e-b2f5-7348ee692002',
};
