# Suivi des clics et règle du « lead chaud »

> **Statut : installé en MODE TEST** (fonctionne aussi pour les vrais contacts dès que le mode test sera coupé).

## Comment ça marche

1. À l'envoi d'un mail automatique, chaque lien (fiche programme, catalogue, prise de RDV, simulateur…) est remplacé
   par un lien qui passe par Twenty : `https://esme-executive-education.withtwenty.com/clic?t=…`.
2. Quand le contact clique, Twenty note le clic puis l'envoie tout de suite sur la vraie page.
3. Il n'y a **pas de suivi des ouvertures** (pas d'image invisible) : ce n'est pas fiable et la CNIL demande
   en général l'accord de la personne.
4. Les clics dans les **2 minutes** qui suivent l'envoi ne comptent pas : ce sont les robots de sécurité des messageries.

## Où voir les clics

- **Envois de mails** : colonnes « Clics », « Dernier clic », « Liens cliqués ».
- **Opportunité** : « Température du lead », « Score d'intérêt (14 j) », « Dernier clic dans un mail ».

## La règle

Sur les **14 derniers jours**, chaque lien ne compte qu'une fois :

| Lien cliqué | Points |
| --- | --- |
| Prise de RDV (Bookings) | 5 |
| Simulateur plan de développement des compétences | 3 |
| Fiche programme | 2 |
| Catalogue | 1 |
| Autre lien | 1 |
| Lien de visio, questionnaire de satisfaction | 0 |

| Score | Température |
| --- | --- |
| 0 à 1 | Froid |
| 2 à 4 | Tiède |
| 5 et plus | **Chaud** |

Exemples : un clic sur le lien de RDV → chaud tout de suite. Deux fiches programme + le catalogue → chaud.
Une seule fiche programme → tiède.

## L'action commerciale automatique

Quand une opportunité devient **chaude** (et qu'elle n'est pas encore gagnée, perdue ou en formation) :

- une tâche **« Lead chaud : appeler … »** est créée pour le conseiller de l'opportunité ;
- échéance : le jour même à 18 h si le clic arrive avant 16 h un jour ouvré, sinon le jour ouvré suivant à 10 h ;
- la tâche donne le téléphone du contact et la liste des clics ;
- si le contact a cliqué sur le lien de RDV : vérifier s'il a réservé un créneau, sinon l'appeler pour en fixer un ;
- au plus une tâche par opportunité tous les 14 jours.

Chaque jour, les leads sans nouveau clic « refroidissent » (le score ne garde que les 14 derniers jours).

Les clics des candidats POEI sont notés sur le mail, mais ne comptent pas pour la température de l'entreprise.

## À vérifier avec la personne chargée du RGPD

Le suivi des clics est une mesure d'audience. Il est conseillé de le mentionner dans la politique de confidentialité
ou en bas des mails (« Les liens de ce mail nous indiquent les pages consultées, pour mieux vous conseiller »).

## Fichiers

- `scripts/37_champs_clics.py` : champs (relançable sans doublon).
- `app/src/lib/clics.ts` : règle (points, seuils, reconnaissance des liens).
- `app/src/logic-functions/mail-clic.ts` : lien public `/clic`.
- `app/src/lib/mails-crm.ts` : enregistrement du clic, tâche « Lead chaud », refroidissement quotidien.
