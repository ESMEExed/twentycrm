# Audit de l'application « twenty-zadarma » (Nik1125/twenty-zadarma)

Date : 21/12/2026. Version examinée : 0.30.3 (dernier commit le 22/07/2026). Notre Twenty : 2.74.0 (cloud).

## Verdict

**Ne pas l'installer.** Un pont équivalent, plus simple, a été construit dans notre application `app/` (voir README, « Téléphonie Zadarma »).

## Constats

### Sécurité

| Point | Constat |
|---|---|
| Vérification des notifications Zadarma | **Défaillante.** Le code ne vérifie la signature que si un en-tête `Authorization` est présent, et le laisse passer sinon. Or Zadarma signe ses notifications d'appel avec l'en-tête `Signature` (formule propre à chaque événement, d'après la documentation Zadarma). En pratique, les vraies notifications ne sont jamais vérifiées, et n'importe qui connaissant l'adresse peut créer de faux appels. |
| Création automatique de contacts | Un appel depuis un numéro inconnu crée une Personne. Cela pollue la base et pose question au regard du RGPD. |
| Envoi de données vers un autre CRM | À chaque création de Personne, nom et téléphone peuvent être poussés vers « TeamSale », le CRM de Zadarma. La fonction n'est active que si une adresse TeamSale est saisie, mais ce n'est pas souhaitable. |
| Clés | Correct : stockées dans les variables secrètes de l'application, pas dans le code. |
| Code dangereux | Aucun (pas d'`eval` ni d'exécution de commandes). Les appels sortants vont seulement vers api.zadarma.com et TeamSale. |

### Compatibilité avec Twenty 2.74

- Prévue pour le SDK Twenty 2.3.0 et l'ancien outil de déploiement (`build --tarball`, `deploy`, `install`).
- Recompilée avec le SDK 2.74 : le code TypeScript passe, mais la construction échoue tant que la configuration n'est pas corrigée (105 erreurs de configuration), avec une dizaine d'avertissements d'éléments dépréciés (mises en page).
- Ses tests unitaires passent (336/336), mais ses tests d'intégration ne démarrent plus (module `twenty-sdk/cli` disparu).

### Fonctionnel

- **Pas d'appel en un clic** (annoncé « à venir » dans sa documentation).
- **Pas de résumé IA intégré** : il faut un service externe (n8n, Retell, Vapi…).
- Elle ajoute 2 objets (journal d'appels, journal de SMS) et une vingtaine de champs sur Personne, qui doublonnent nos champs « Date du dernier contact » et « Ne plus contacter », et n'utilise pas les objets natifs Appel / Enregistrement de Twenty.

### Maintenance

- Un seul auteur, projet créé en mai 2026, aucune version depuis juillet 2026 (5 mois), alors que Twenty publie très souvent.
- Licence MIT : réutilisation libre. Nous n'avons repris que la logique publique de signature décrite par Zadarma.

## Pont retenu (dans `app/`)

| Besoin | Réponse |
|---|---|
| Appel en un clic | Bouton « Appeler » sur Personne et Affaire → API Zadarma « callback » : le poste du conseiller qui clique sonne, puis le contact est appelé |
| Enregistrement | Lien d'écoute Zadarma (60 jours) sur l'objet natif Enregistrement |
| Transcription | Reconnaissance vocale Zadarma, demandée seulement pour les appels enregistrés |
| Résumé IA | IA intégrée à Twenty (pas de clé supplémentaire), note sur la personne, l'affaire et l'entreprise |
| Date du dernier contact | Mise à jour sur personne, affaire et entreprise quand l'appel a abouti |
| Sécurité | Signature Zadarma obligatoire ; la transcription n'est jamais lue depuis la notification mais relue auprès de l'API ; aucun contact créé automatiquement |
| Règles ESME | Blocage « Ne plus contacter » et « Ne pas prospecter » |
