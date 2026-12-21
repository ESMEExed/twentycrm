# Phase 0 : état des lieux (version provisoire, 21/12/2026)

> Statut : **terminé, en attente de votre validation.**
> Rien n'a été modifié dans Twenty.

Espace : `esme-executive-education.twenty.com` (cloud). Offre constatée sur la capture des paramètres : **Pro** (SSO, journaux d'audit marqués « Organisation »).
Sources : documentation officielle docs.twenty.com et twenty.com/pricing, consultées le 21/12/2026. Version relevée sur l'espace : **v2.74.0** (dernière version publiée).

## 1. Coût par utilisateur (avant d'inviter l'équipe)

| Offre | Prix | Inclus utile pour nous |
|---|---|---|
| **Pro** (actuelle) | **9 $ / utilisateur / mois en annuel** (≈ 12 $ en mensuel, l'annuel étant à −25 %) | Sync mail et agenda Google/Microsoft, workflows, agents IA, tableaux de bord illimités, API 50 appels/min, rôles Admin et Membre seulement, ≈ 100 tâches IA perso/semaine, **1 crédit d'espace/utilisateur/mois** (≈ 10 000 étapes de workflow) |
| Organization | 39 $ / utilisateur / mois en annuel | Rôles personnalisés, permissions par champ et par ligne, SSO, journaux d'audit, 4 crédits/utilisateur/mois, API 100 appels/min |

Pour 3 conseillers + vous (4 sièges) en Pro annuel : environ **36 $/mois, soit ≈ 432 $/an HT**. Les agents IA des workflows consomment les crédits d'espace. Packs supplémentaires : 1 $ le crédit, à partir de 20 $/mois. À vérifier dans **Paramètres → Facturation** : si l'abonnement est marqué « Early », les conditions diffèrent (5 crédits/mois forfaitaires).

## 2. Fonctionnalités : natif, contournement, absent

| Besoin | État dans Twenty | Conséquence |
|---|---|---|
| Déclencheurs : fiche créée / mise à jour / supprimée, planifié, manuel, webhook | **Natif** | OK |
| Planifié à 8 h | Natif, mais **les crons tournent en UTC** | Un cron horaire + contrôle « heure de Paris » dans une étape de code (gère l'heure d'été) |
| Actions : créer / modifier / rechercher / upsert, délai, formulaire, code JS, requête HTTP, agent IA, si/sinon, itérateur, filtre, attente d'événement | **Natif** | OK |
| Bouton « RDV planifié » | Natif : déclencheur manuel sur une fiche, épinglable dans la barre | OK |
| Envoi de mail au nom du conseiller attribué | Natif : « From » = variable membre, utilise **sa** boîte connectée | Bloqué tant qu'Outlook n'est pas autorisé ; tests via la boîte Gmail |
| Relance **en réponse au mail d'origine** | Natif : champ « In-Reply-To » (headerMessageId) ; objet « Re: … » obligatoire pour Gmail | OK une fois les boîtes synchronisées |
| Brouillon à valider | Natif : action « Draft Email » (brouillon dans la boîte du conseiller) | Tant qu'Outlook est bloqué : brouillon dans le corps d'une tâche |
| Signature HTML | Impossible | Sans objet (pas de signature voulue) |
| Lien texte cliquable avec URL variable (Bookings) | Éditeur riche ; URL dynamique dans un lien **à tester** | Sinon corps construit en étape de code |
| Détection « mail non remis » | **Pas de champ natif** | Workflow sur les messages entrants (expéditeur postmaster / mailer-daemon) qui coche « Adresse non remise » |
| Arrêt de séquence si réponse | Possible : déclencheur sur l'objet Message → mise à jour de « dernier contact » | Nécessite la synchronisation des boîtes |
| Jours ouvrés et fériés français | **Absent** | Fonction de calcul (Pâques, Ascension, Pentecôte) en étape de code + table de fermetures |
| Champs calculés (places restantes, J-15 ouvrés, CA cumulé) | **Pas de formules** | Calculés et écrits par workflow |
| Champ obligatoire conditionnel (motif de perte) | **Absent** | Workflow : si Perdu sans motif, retour à l'étape précédente + tâche d'alerte |
| Blocage d'une affaire sur entreprise « prise en charge » | Pas de blocage natif | Alerte (tâche + notification) à la création |
| Relations, objets personnalisés, objet de liaison | **Natif**, illimité | OK |
| Plusieurs champs de sélection servant d'étapes + Kanban groupé dessus | **Natif** (Kanban groupé par n'importe quel champ de sélection) | Architecture 4.3 validée |
| Tableaux de bord | Natif : barres, secteurs, courbes, valeurs agrégées (somme / moyenne / nombre), tableaux, iframe | Totaux par agrégats ; « délai avant 1er contact » à stocker en champ numérique |
| Tag « TEST » | Pas de tags transverses natifs | Champ booléen « Donnée de test » sur chaque objet |
| Lien Bookings par membre | Les workflows ne peuvent pas écrire sur les membres | Objet **Conseillers** (lien membre, lien Bookings, ordre et actif dans le tourniquet) |
| Agents IA, génération, sortie structurée | Natif | Sur le cloud, **pas de clé IA personnelle** : choix des modèles dans Paramètres → IA (Anthropic à sélectionner s'il est proposé) |
| Droits des agents limités | Onglet Permissions de l'étape ou de l'agent | Les rôles personnalisés fins relèvent de l'offre Organization : à vérifier en Pro |
| Sync Microsoft 365 | Natif (« Connect with Microsoft ») | Twenty demande toujours Mail.ReadWrite, Mail.Send, Calendars.ReadWrite, User.Read, offline_access. Si le tenant bloque le consentement : erreur AADSTS90094 → **consentement administrateur** par la DSI ESME |
| Serveur MCP | Natif : `https://esme-executive-education.twenty.com/mcp`, OAuth ou clé API | Disponible (domaine à autoriser dans la session si on l'utilise) |
| Webhook entrant (formulaires) | Natif, mais **authentification « à venir »** | Jeton secret dans le corps, vérifié en étape de code, ou relais (Make / n8n / petit worker) |
| Microsoft Bookings | Aucune intégration | Bouton manuel « RDV planifié » ; plus tard, via la synchronisation de l'agenda |
| Téléphonie | Allo / Aircall par iframe ou application ; « Call Recorder » au catalogue | Préparé en phase 4, rien de branché |

## 3. Recommandation d'architecture (4.3)

**Validée sur le principe** : un seul objet **Affaires** (Opportunités) avec le champ « Dispositif » et un champ d'étape par dispositif (`etapeInter`, `etapeIntra`, `etapePoei`, `etapeAo`, `etapeReconversion`) ; 5 vues Kanban filtrées sur le dispositif et groupées sur leur étape.

Ajouts proposés :
- **Phase globale** : nouveau champ alimenté par workflow, plutôt que de détourner le champ natif « Stage ». À trancher : masquer « Stage » ou le recycler en Phase globale (en remplaçant ses options).
- Objet **Paramètres** : délais par pipeline et par étape, seuil N d'inscrits, dates de fermeture, mode « brouillon / envoi auto » par étape, liste blanche des destinataires de test.
- Objet **Conseillers** : tourniquet et lien Bookings.
- Champ **« Donnée de test »** sur tous les objets, pour un nettoyage sûr.
- Garde-fou dans chaque envoi : tant que le mode test est actif, le code refuse tout destinataire absent de la liste blanche TEST.

## 4. Relevé de l'espace (API, 21/12/2026)

- Connexion OK, version **v2.74.0**, offre Pro.
- **Membres** : 1 seul, « ESME ExEd » (executive-education@esme.fr). Aucun conseiller invité : le tourniquet ne pourra être testé qu'après les invitations (ou avec des conseillers fictifs dans l'objet Conseillers).
- **Comptes mail connectés** : non lisibles avec une clé API. La boîte Gmail de test est à vérifier dans Paramètres → Préférences des applications.
- **Objets métier** : uniquement les objets natifs. Aucun objet ni champ personnalisé.

| Objet | Enregistrements | Contenu |
|---|---|---|
| Entreprises | 5 | Démo : Notion, Stripe, Figma, Airbnb, Anthropic |
| Personnes | 5 | Démo : Ivan Zhao, Dario Amodei, Brian Chesky, Dylan Field, Patrick Collison |
| Opportunités | 6 | Démo : API Integration Deal, Workspace Expansion, Platform Migration, Design Partnership, Enterprise Plan Upgrade, AI Model Training |
| Tâches, Notes | 0 | |
| Tableaux de bord | 1 | « My First Dashboard » |

- Champs natifs utiles : Personne (nom, e-mails, téléphones, LinkedIn, poste, entreprise) ; Entreprise (nom, domaine, adresse, LinkedIn, CA annuel, responsable du compte) ; Opportunité (nom, montant, date de clôture, **Stage** = New / Screening / Meeting / Proposal / Customer, entreprise, contact principal, responsable).
- **Objets système natifs à exploiter** : `call` + `callRecording` (sens, statut, issue, enregistrement, transcription, **résumé**). Notre objet « Appels » n'est donc peut-être pas nécessaire : à décider quand l'outil téléphonique sera choisi. `messageCampaign` compte les mails « bounced », mais pour des campagnes, pas pour des mails unitaires.
- **Workflows** : **non lisibles ni scriptables avec une clé API** en v2.74 (« endpoint not available to this caller »). Aucune exécution enregistrée (0 run). Les 2 workflows d'exemple sont à confirmer à l'écran.
- **Agents IA** : aucun.
- **Rôles** : Admin, Member, plus des rôles techniques (« Exa », « Workspace Custom Application »).
- ⚠️ **La clé API créée expire en 2126**, soit pratiquement jamais. Recommandation : la régénérer avec une expiration courte, ou la supprimer à la fin du paramétrage.

## 5. Conséquence majeure : comment scripter les workflows

Les workflows ne passent pas par l'API à clé. La voie officielle, versionnée et relançable, c'est une **application Twenty** (SDK TypeScript, commande `twenty app apply`) dans `twenty-esme/app/`. Elle déclare dans le code :
- les objets et champs, les vues Kanban et la navigation ;
- les **workflows** (déclencheurs, étapes, si/sinon, délais, envoi de mail, agent IA) ;
- les **fonctions logiques** (jours ouvrés, tourniquet, garde-fous RGPD) ;
- les agents IA et leurs rôles (les rôles personnalisés d'agents sont permis en Pro).

`app plan` prévisualise les changements et `app apply` est idempotent : on peut relancer sans créer de doublons. L'authentification se fait par clé API (`--with-token`). Il faudra autoriser le domaine `esme-executive-education.twenty.com` dans l'environnement de la session.

Point d'attention : ce qu'une application « possède » disparaît si on la désinstalle. Deux options :
- **A (recommandée)** : le modèle de données (objets, champs) créé par l'API Metadata reste propriété de l'espace, et l'application ne porte que les workflows, fonctions, agents et vues. Les données ne dépendent pas de l'application.
- **B** : tout dans l'application. Plus simple à maintenir, mais une désinstallation effacerait les données.

## 6. Décisions attendues de votre part

1. Valider l'architecture 4.3 (un objet Affaires, 5 champs d'étape, 5 Kanban).
2. Le champ natif **Stage** : (a) le recycler en « Phase globale » en remplaçant ses options, ou (b) le masquer et créer un champ « Phase globale ».
3. Option **A ou B** (section 5).
4. Ajout des objets techniques **Paramètres** et **Conseillers**, et du champ « Donnée de test ».
5. Feu vert pour supprimer les données de démo listées ci-dessus, le tableau de bord « My First Dashboard » et les 2 workflows d'exemple.
6. Autoriser le domaine `esme-executive-education.twenty.com` pour la session (CLI de l'application, serveur MCP).
