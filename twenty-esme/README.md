# twenty-esme : paramétrage du CRM Twenty pour ESME Executive Education

Scripts versionnés et relançables pour paramétrer l'espace Twenty `esme-executive-education.twenty.com`.

## Avancement

| Phase | État |
|---|---|
| 0. État des lieux | Fait : `docs/phase0_rapport.md`. En attente de validation. |
| 1 à 6 | Non commencées (feu vert requis) |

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
| `scripts/00_etat_des_lieux.py` | Version, objets, champs, volumes, workflows, membres, comptes mail | Non (lecture seule) |

Sorties dans `out/` (non versionné : peut contenir des données personnelles).

## Contraintes techniques retenues

- Limite API offre Pro : 50 appels/minute, gérée par `scripts/lib/twenty.py` (cadence ~46/min, reprise sur 429).
- Crons Twenty en UTC : heure de Paris contrôlée dans le code.

## Constats clés de la phase 0

- Twenty Cloud v2.74.0, offre Pro, 1 membre, données de démo uniquement.
- Les workflows ne sont **pas** accessibles par clé API : ils seront livrés sous forme d'application Twenty (`twenty app apply`), voir `docs/phase0_rapport.md` §5.
