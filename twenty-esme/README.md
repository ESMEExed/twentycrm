# twenty-esme : paramétrage du CRM Twenty pour ESME Executive Education

Scripts versionnés et relançables pour paramétrer l'espace Twenty `esme-executive-education.twenty.com`.

## Avancement

| Phase | État |
|---|---|
| 0. État des lieux | Fait et validé (`docs/phase0_rapport.md`) |
| Workflow de test | Installé via l'application `app/` ; à lancer depuis Twenty (Cmd+K) |
| 1. Modèle de données | Fait : 6 objets, ~120 champs et relations ; démo supprimée (corbeille) |
| 2. Pipelines | Fait : 5 champs d'étape, 5 vues Kanban, dossier de menu « Pipelines » |
| 3. Automatisations (sans mail) | Faites et testées : voir « Automatismes » ci-dessous |
| Sessions inter 2027 | 130 sessions importées depuis la programmation (`config/sessions_inter_2027.csv`) ; STRA 300 en attente (absente des tarifs) |
| Téléphonie Zadarma | Pont maison installé, inactif tant que les clés Zadarma ne sont pas saisies (voir « Téléphonie Zadarma ») |
| 3. Séquences de mails, IA | En attente des modèles de mails et des boîtes Outlook |
| 4 à 6 | À faire |

## Installation

```bash
cd twenty-esme
pip install -r requirements.txt
cp .env.example .env   # puis remplir TWENTY_URL et TWENTY_API_KEY
```

Secrets : uniquement dans `.env` (ignoré par Git) ou en secret réseau de la session cloud (`TWENTY_KEY_VIA_PROXY=1`).

## Scripts

| Script | Rôle | Écrit dans Twenty ? |
|---|---|---|
| `scripts/00_etat_des_lieux.py` | Version, objets, champs, volumes, membres | Non (lecture seule) |
| `scripts/10_modele_donnees.py` | Objets et champs de la phase 1 (`--dry-run` pour simuler) | Oui, crée ce qui manque, ne supprime rien |
| `scripts/11_supprimer_demo.py` | Met à la corbeille les données de démo Twenty (liste figée) | Oui (suppression douce) |
| `scripts/12_import_catalogue.py` | Importe / met à jour les 52 formations de `config/catalogue_2027.csv` (Tarifs 2027) | Oui, rapprochement par code |
| `scripts/13_devise_euro.py` | Euro par défaut sur tous les montants | Oui |
| `scripts/14_import_sessions_inter.py` | Sessions inter de `config/sessions_inter_2027.csv` (nom « du … au … ») | Oui, rapprochement par nom, renomme l'ancien format |
| `scripts/15_modele_formulaires.py` | Champs et objets des formulaires (ligne de formation, candidature…) | Oui, ne supprime rien |
| `scripts/16_vue_sessions.py` | Liste Sessions : dates de début et de fin en premier | Oui (affichage) |
| `scripts/17_table_idcc_opco.py` | Table officielle IDCC → OPCO (France compétences, data.gouv.fr) pour l'application | Non (écrit `app/src/data/idcc-opco.ts`) |
| `scripts/18_fiche_entreprise.py` | Fiche, liste et formulaire « + Nouveau » Entreprise : seulement les champs demandés | Oui (affichage, masque sans supprimer) |
| `scripts/19_completer_entreprises.py` | Complète les entreprises qui ont un SIRET (champs vides seulement) | Oui |
| `scripts/20_pipelines.py` | Champs d'étape, vues Kanban, menu, à partir de `config/pipelines.json` | Oui, crée ce qui manque |
| `scripts/30_parametres.py` | Crée les paramètres manquants (délais, seuils, fermetures, mode test) sans écraser les réglages | Oui |
| `scripts/gen_constantes_app.py` | Recopie `config/pipelines.json` dans l'application (à lancer avant `twenty app apply`) | Non |
| `scripts/90_donnees_test.py` | Affaires fictives « TEST » (champ Donnée de test coché) | Oui |
| `app/` | Application Twenty : workflows, fonctions, agents (`twenty app apply`) | Oui |

Sorties dans `out/` (non versionné : peut contenir des données personnelles).

## Contraintes techniques retenues

- Limite API offre Pro : 50 appels/minute, gérée par `scripts/lib/twenty.py` (cadence ~46/min, reprise sur 429).
- Crons Twenty en UTC : heure de Paris contrôlée dans le code.

## Constats clés de la phase 0

- Twenty Cloud v2.74.0, offre Pro, 1 membre, données de démo uniquement.
- Les workflows ne sont **pas** accessibles par clé API : ils seront livrés sous forme d'application Twenty (`twenty app apply`), voir `docs/phase0_rapport.md` §5.

## Comment ajouter une étape à un pipeline

1. Ajouter la ligne `[VALEUR, "Libellé", PHASE_GLOBALE]` dans `config/pipelines.json`.
2. Pour l'instant, ajouter aussi l'option au champ dans Paramètres → Modèle de données → Opportunités : le script ne modifie pas un champ qui existe déjà.

## Déployer l'application (workflows)

```bash
cd twenty-esme/app
yarn install
twenty auth login --with-token --url https://api.twenty.com --name esme --use   # clé API sur l'entrée standard
twenty app plan     # aperçu
twenty app apply    # installation
```

Nécessite Node.js 24.5 ou plus récent. Chacun utilise **sa propre clé API**. Une seule personne à la fois lance les scripts qui écrivent dans Twenty.

## Choix techniques

- Conseiller attribué = champ natif « Responsable » (owner) des Opportunités ; pris en charge par = « Responsable du compte » (accountOwner) des Entreprises.
- Le champ natif « Stage » n'est pas utilisé : la « Phase globale » est un champ dédié, alimenté par workflow.
- Le champ « Rôle » des personnes s'appelle `rolesContact` (`roles` est un nom réservé par Twenty).
- Appels : objets natifs `call` / `callRecording`.

## Automatismes (application `app/`)

| Automatisme | Déclencheur | Ce qu'il fait |
|---|---|---|
| `affaire-creee` | Création d'une affaire | Tourniquet si pas de conseiller ; première étape + phase globale ; alerte « Ne pas prospecter » ; alerte si l'entreprise est déjà suivie par un autre conseiller, sinon le conseiller devient responsable du compte |
| `affaire-etape-modifiee` | Changement d'étape | Phase globale ; Gagné → tâche « dossier Queoval » ; Perdu sans motif → tâche ; Perdu → tâche « nouveau contact à 3 mois » ; Facturé → date de facturation |
| Workflow « RDV planifié » | Bouton épinglé sur une affaire | Étape RDV du pipeline, date du dernier contact, tâche « Préparer le RDV » (J+1 ouvré, 9 h) |
| `session-calculs` | Création / modification d'une session | Date limite de confirmation (début − 15 jours ouvrés, fériés et fermetures exclus) ; places restantes |
| `participation-modifiee` | Création / modification d'une participation | Recompte les inscrits ; alerte à 10/12 et à 12/12 |
| `verification-quotidienne` | Jours ouvrés, 8 h Paris | Sessions à confirmer ou annuler (alerte sous le seuil d'ouverture) ; relance des factures impayées |

| `affaire-session-creee` / `affaire-session-modifiee` | Choix d'une session sur une affaire | Formation remplie depuis la session ; alerte si la session ne correspond pas à la formation, si elle est annulée ou complète |
| `zadarma-appeler` | Bouton épinglé « Appeler » sur une personne ou une affaire | Fait sonner le poste du conseiller puis appelle le contact ; bloqué si « Ne plus contacter » ou « Ne pas prospecter » |
| `zadarma-webhook` | Notifications Zadarma (signées) | Crée l'appel (objets natifs Appel / Enregistrement), le rattache à la personne, l'affaire et l'entreprise, met à jour la date du dernier contact si l'appel a abouti |
| `zadarma-suivi` | Toutes les 15 minutes | Lien d'enregistrement, transcription, résumé IA, note sur la personne et l'affaire |

Les tâches ne sont jamais créées deux fois (clé d'unicité dans le stockage clé-valeur de l'application).

## Où régler les délais

Dans Twenty, objet **Paramètres** (menu de gauche). Modifier la colonne « Valeur (nombre) » ou « Valeur (texte) » : effet immédiat, sans redéploiement. Les jours fériés français sont calculés automatiquement ; les fermetures ESME s'ajoutent dans `FERMETURES`.

## Téléphonie Zadarma

Audit de l'application « twenty-zadarma » et choix retenu : `docs/zadarma_audit.md`.
Elle n'est pas installée ; un pont plus simple fait partie de notre application `app/`.

### Ce qui se passe lors d'un appel

1. Sur une fiche Personne ou Affaire, le conseiller clique sur **Appeler** (en haut à droite).
2. Zadarma fait sonner son poste (logiciel Zadarma ou téléphone). Il décroche, puis Zadarma compose le numéro du contact.
3. À la fin de l'appel, Zadarma prévient Twenty. Un **Appel** est créé et rattaché à la personne, à son affaire en cours et à son entreprise. Si le contact a décroché, la **date du dernier contact** est mise à jour sur les trois fiches.
4. Si l'appel est enregistré, Twenty récupère le lien d'écoute (valable 60 jours) puis demande la transcription à Zadarma.
5. Quand la transcription est prête, l'IA de Twenty en fait un résumé (objet, besoins, formations évoquées, objections, prochaines étapes). Une **note** « … – résumé IA » est ajoutée sur la personne, l'affaire et l'entreprise, avec la transcription complète.

Règles respectées :
- aucun appel vers un contact en « Ne plus contacter » ni vers une entreprise en « Ne pas prospecter » ;
- aucun contact créé automatiquement pour un numéro inconnu ;
- les notifications sans signature Zadarma valide sont refusées.

### Mise en service (à faire par ESME, rien n'est branché aujourd'hui)

1. **Clés API Zadarma** : dans my.zadarma.com, menu Paramètres → Intégrations et API → Clés API. Les saisir dans Twenty, menu Paramètres → Applications → ESME Executive Education → variables `ZADARMA_API_KEY` et `ZADARMA_API_SECRET`. Jamais dans un fichier, un mail ou GitHub.
2. **Poste de chaque conseiller** : dans l'objet Conseillers, champ « Poste Zadarma » (ex. 100, 101, 102), et lier la fiche au membre Twenty (champ « Membre de l'espace »).
3. **Adresse des notifications** : copier l'adresse de la fonction `zadarma-webhook` dans Twenty (Paramètres → Applications → ESME Executive Education, onglet Vue d'ensemble, « App URL », puis ajouter `/zadarma/webhook`). Dans Zadarma : Paramètres → Intégrations et API → Notifications, coller l'adresse, puis cocher fin d'appel entrant (NOTIFY_END), fin d'appel sortant (NOTIFY_OUT_END), enregistrement prêt (NOTIFY_RECORD) et reconnaissance vocale (SPEECH_RECOGNITION).
4. **Enregistrement** : dans le standard Zadarma, activer l'enregistrement des appels sur les postes concernés, avec stockage dans le cloud. Laisser la reconnaissance vocale automatique désactivée : Twenty la demande lui-même, uniquement pour les appels enregistrés (sinon elle serait facturée deux fois).
5. **Information de l'interlocuteur (RGPD)** : activer dans Zadarma un message d'accueil « cet appel peut être enregistré » ; à défaut, le conseiller l'annonce oralement en début d'appel.

### Coûts à vérifier avant d'activer

- Le standard Zadarma est gratuit, mais les communications sortantes, le stockage des enregistrements et surtout la **transcription** (facturée à la minute) dépendent de l'offre Zadarma. Pour couper la transcription : variable `ZADARMA_DEMANDER_TRANSCRIPTION` = faux.
- Le résumé consomme des **crédits IA** de l'espace Twenty.

### Limites connues

- La transcription Zadarma ne sait pas qui parle : elle est présentée en « Voix 1 / Voix 2 ».
- Le lien d'écoute expire après 60 jours (limite Zadarma) ; la transcription et le résumé restent dans Twenty.
- Un appel passé directement depuis le téléphone, sans le bouton, est rattaché grâce au numéro (si un seul contact a ce numéro) et à son affaire en cours la plus récente.
- Test de bout en bout impossible sans compte Zadarma : seuls les éléments ci-dessous ont été vérifiés.

### Ce qui a été vérifié

- Calcul des signatures Zadarma, numéros, heures de Paris, statuts : 8 tests unitaires (`app/src/lib/__tests__/zadarma.test.ts`).
- Création des objets natifs Appel, Cible, Participant, Enregistrement (avec résumé et lien) par l'API : test réalisé puis supprimé.
- Adresse de notification déployée : elle répond au test d'adresse de Zadarma, et refuse les notifications tant que les clés ne sont pas saisies.

## Choisir une date de session sur une affaire

Twenty ne propose pas de liste déroulante qui se filtre selon un autre champ. Les sessions sont donc
nommées « CODE – Ville – JJ/MM/AAAA » (ex. « HT 300 – Paris – 31/05/2027 ») : dans le champ **Session**
de l'affaire, taper le code de la formation (« HT 300 ») n'affiche que ses dates. La formation de
l'affaire se remplit alors toute seule, et une tâche d'alerte est créée si la session choisie ne
correspond pas à la formation, est annulée ou est complète.

Mettre à jour le calendrier : modifier `config/sessions_inter_2027.csv` (ou renvoyer le fichier Excel),
puis `python scripts/14_import_sessions_inter.py` (seules les nouvelles sessions sont créées).

## Formulaire « Nouveau contact » et fiche Entreprise

### Où le trouver
- **Fiche d'une entreprise** : bouton **« Ajouter des contacts »**. On saisit un ou plusieurs contacts
  (« + Ajouter un autre contact »), qui sont rattachés directement à cette entreprise.
- **Liste Entreprises** : bouton **« Nouvelle entreprise »** : SIRET, puis les contacts, en une fois.
- **Liste Personnes** : bouton **« Nouveau contact »** : contact d'entreprise ou particulier.
- Partout : **Cmd+K**, puis « Nouveau contact (formulaire) ».

### Ce qu'il fait
- **Entreprise** : recherche par SIRET (14 chiffres, clé vérifiée) ou par nom et ville/code postal
  (API Recherche d'entreprises de l'État, appelée depuis les serveurs de Twenty). Il remplit la
  raison sociale, le secteur « code NAF – libellé », l'effectif INSEE et son année, la taille pour le
  financement et l'adresse. Tout reste modifiable. Si le SIRET est déjà dans le CRM, les contacts sont
  ajoutés à la fiche existante. Les entreprises de la liste « Ne pas prospecter » sont marquées.
- **Recherche en direct** : dès 3 lettres du nom, les établissements et leurs SIRET s'affichent ;
  un SIRET complet (14 chiffres) affiche directement l'entreprise.
- **OPCO automatique** : déduit de la convention collective (IDCC) de l'établissement (sinon du
  siège, sinon de l'entreprise) avec la table officielle de France compétences
  (`app/src/data/idcc-opco.ts`, 1 115 conventions, régénérée par `scripts/17_table_idcc_opco.py`).
  « À vérifier » si pas de convention, convention à deux OPCO, ou plusieurs OPCO possibles.

### Remplissage automatique dans Twenty, sans le formulaire
- Une entreprise **créée avec un SIRET** (bouton « + Nouveau », import) ou dont on **saisit le SIRET**
  se complète seule : secteur, effectif et année, taille, OPCO, adresse, ville, région.
  Seuls les champs vides (ou « À vérifier ») sont remplis.
- Bouton **« Compléter depuis le SIRET »** sur une fiche ou une sélection d'entreprises.
- `scripts/19_completer_entreprises.py` : rattrapage de toutes les entreprises qui ont un SIRET.
- **Contact** : civilité, nom, prénom, poste obligatoires, au moins un téléphone ou un mail.
  **Particulier** : mail, téléphone, statut et métier obligatoires, champs selon le statut.
- **Doublons** : un mail déjà connu bloque (lien vers la fiche existante) ; un téléphone déjà connu
  demande une confirmation.
- Porteur d'affaires (la personne connectée par défaut), origine, commentaire (devient une note),
  « Ne pas contacter ». Le consentement de prospection n'est **jamais** coché par le formulaire.

### Fiche Entreprise allégée (`scripts/18_fiche_entreprise.py`)
La fiche, la liste et le formulaire « + Nouveau » n'affichent que : SIRET, secteur, OPCO, effectif,
année de l'effectif, taille, adresse (+ « Ne pas prospecter » sur la fiche), puis les blocs
**Contacts** et **Affaires**. Les autres champs sont **masqués, pas supprimés** : leurs données restent.

### Workflow « Create company when adding a new person » (laissé actif, choix d'ESME)
Ce workflow de Twenty crée une entreprise à partir du domaine du mail (ex. « gmail.com ») et y rattache
le contact. La fonction `personne-entreprise-protegee` remet l'entreprise d'origine quand le contact en
avait déjà une : il reste donc dans la bonne entreprise. L'entreprise créée par le workflow, elle, reste
dans la liste (rien n'est supprimé automatiquement).

## Nom automatique des opportunités
Le nom d'une opportunité se calcule tout seul : **code(s) formation – entreprise – participants – montant**,
par exemple « HT 300 + IA 300 – Thales – 8 participants – 12 000 € ».
- Codes : ceux des **lignes de formation** (plusieurs si plusieurs lignes), sinon la formation de
  l'opportunité ; « Sur-mesure » pour une demande sur mesure.
- Participants : total des lignes de formation (recopié dans « Participants prévus »), sinon ce champ.
- Recalculé à chaque changement de formation, d'entreprise, de participants, de montant ou de ligne.
- Les opportunités de test gardent « TEST – » au début. Un nom saisi à la main est remplacé au prochain changement.
- Les lignes de formation sont nommées aussi : « HT 300 – 4 participants ».
