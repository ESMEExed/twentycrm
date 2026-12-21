# Connexion des boîtes Outlook ESME à Twenty : demande au service informatique

## Le blocage
Quand un conseiller connecte sa boîte Outlook (Microsoft 365) dans Twenty
(Paramètres → Préférences des applications → Ajouter un compte → Microsoft), Microsoft affiche
« Approbation de l'administrateur requise ». Le tenant ESME n'autorise pas les utilisateurs à
donner eux-mêmes leur accord à une application externe : un administrateur doit l'approuver une fois.

## Ce que l'on demande à l'administrateur Microsoft 365
Approuver l'application **Twenty** (éditeur Twenty.com) pour l'organisation, de l'une de ces façons :

1. **Depuis la demande envoyée par l'utilisateur** : centre d'administration Microsoft Entra →
   Applications → Applications d'entreprise → **Demandes de consentement administrateur** →
   ouvrir la demande « Twenty » → vérifier les autorisations → **Approuver**.
2. **Ou directement** : l'administrateur ouvre Twenty avec son propre compte, lance
   « Ajouter un compte → Microsoft », et coche **« Consentir au nom de votre organisation »**
   avant d'accepter.

Option plus restrictive : après approbation, dans Applications d'entreprise → Twenty → Propriétés,
activer « Affectation requise » et n'affecter que les conseillers concernés
(Yousra Ouaaddi, Lorenzo De Araujo, Marie N'Dri).

## Ce que fait Twenty avec la boîte
- Il synchronise les mails et le calendrier pour les afficher sur les fiches contacts, entreprises et
  affaires. Les autorisations exactes sont celles affichées sur l'écran de consentement Microsoft :
  l'administrateur les vérifie avant d'approuver.
- **Aucun envoi automatique n'est configuré** depuis les boîtes Outlook. Les envois ne partent que
  si un conseiller clique lui-même sur « Envoyer » dans Twenty.
- Chaque conseiller peut limiter ce que ses collègues voient (objet seulement, ou contenu) et doit
  désactiver la création automatique de contacts (RGPD).

## Après l'approbation
Chaque conseiller reconnecte sa boîte : Paramètres → Préférences des applications → Ajouter un
compte → Microsoft. Il n'y a rien d'autre à modifier dans Twenty.
