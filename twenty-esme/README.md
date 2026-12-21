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

Les tâches ne sont jamais créées deux fois (clé d'unicité dans le stockage clé-valeur de l'application).

## Où régler les délais

Dans Twenty, objet **Paramètres** (menu de gauche). Modifier la colonne « Valeur (nombre) » ou « Valeur (texte) » : effet immédiat, sans redéploiement. Les jours fériés français sont calculés automatiquement ; les fermetures ESME s'ajoutent dans `FERMETURES`.
