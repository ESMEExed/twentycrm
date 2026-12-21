# Plan : formulaires « Nouveau contact » et « Nouveau lead »

Statut : **proposition, rien n'est modifié dans le CRM** (en attente d'accord).
Version de Twenty : 2.74 (cloud). Documentation lue le 21/12/2026.

## 1. Ce que Twenty sait faire nativement, et ce qu'il ne sait pas

Le formulaire natif de Twenty est une étape « Formulaire » d'un workflow lancé à la main (Cmd+K).
D'après la documentation actuelle :

| Besoin | Formulaire natif |
|---|---|
| Champs obligatoires | **Non** (« les champs ne peuvent pas être rendus obligatoires ») |
| Champs conditionnels (Entreprise / Particulier, statut pro…) | **Non** |
| Remplissage en direct à partir du SIRET | **Non** (le workflow ne peut agir qu'après l'envoi) |
| Recherche par nom + ville et choix de l'établissement | **Non** |
| Plusieurs lignes (formations, postes) | **Non** |
| Contrôles (14 chiffres, au moins un téléphone ou un mail) | **Non** |

**Proposition : un formulaire dédié, mais à l'intérieur de Twenty.** C'est un panneau latéral
(composant de notre application `app/`), ouvert par un bouton « Nouveau contact » épinglé sur les
listes Personnes et Entreprises, et par Cmd+K. Il utilise les composants graphiques de Twenty
(même apparence, thème clair ou sombre) et écrit directement dans les objets Twenty. Il n'y a
ni site externe ni compte à gérer.

Il permet tout ce qui est demandé : champs conditionnels, obligatoires, remplissage en direct,
plusieurs lignes, contrôles avant l'enregistrement.

Le bouton natif « + Nouveau » de Twenty reste disponible et ne peut pas être masqué. Pour éviter
les fiches incomplètes créées par ce bouton, j'ajoute des **règles de validation** côté données :
SIRET à 14 chiffres et unique, au moins un téléphone ou un mail.

## 2. Remplissage à partir du SIRET : sources et limites

- **API Recherche d'entreprises** (État, data.gouv.fr) : gratuite, sans clé, limitée à 7 appels
  par seconde. Elle permet la recherche par SIRET, ou par nom avec un filtre sur la ville ou le
  code postal (liste des établissements correspondants). Elle donne la raison sociale, l'adresse
  de l'établissement, le code NAF, la tranche d'effectif **de l'entreprise entière (SIREN)** avec
  son année, et les conventions collectives (IDCC).
- **Effectif** : l'INSEE ne publie pas l'effectif exact, seulement une **tranche** (ex. « 50 à 99
  salariés », année 2023). C'est cette tranche qui sera affichée, avec l'année.
- **Taille pour le financement**, calculée à partir de la tranche :

  | Tranche INSEE | Taille |
  |---|---|
  | 0, 1-2, 3-5, 6-9 salariés | Moins de 11 |
  | 10-19 | **À vérifier** (chevauche deux tailles) |
  | 20-49 | 11 à 49 |
  | 50-99, 100-199, 200-249 | 50 à 299 |
  | 250-499 | **À vérifier** |
  | 500 et plus | 300 et plus |
  | inconnue ou non diffusée | **À vérifier** |

- **Libellé NAF** : l'API donne seulement le code. J'intègre la nomenclature NAF de l'INSEE dans
  l'application pour afficher « 62.01Z – Programmation informatique ». À noter : l'INSEE bascule
  vers la NAF 2025 à partir de 2027, et la table sera à mettre à jour à ce moment-là.
- **OPCO** : aucune API publique ne donne l'OPCO directement. Je le déduis de la convention
  collective (IDCC) avec la table de correspondance IDCC → OPCO de France compétences, intégrée
  dans l'application. Sans IDCC, ou avec plusieurs IDCC menant à des OPCO différents, la valeur
  est « À vérifier ». Le lien « Quel est mon OPCO » (France compétences) sera rappelé à côté du
  champ.
- Tout ce qui est rempli automatiquement reste modifiable avant l'enregistrement.
- Les appels à l'API partent des serveurs de Twenty, pas du poste de l'utilisateur. Si l'API est
  saturée, le formulaire le signale et tout peut être saisi à la main.

## 3. Modèle de données : ce qui existe déjà, ce qui manque

Règle suivie : réutiliser l'existant, ne rien supprimer.

### Entreprise

| Champ du formulaire | Existant | Action |
|---|---|---|
| SIRET | `siret` (texte) | Le rendre **unique**, avec une règle de validation à 14 chiffres (espaces retirés) |
| Raison sociale | `name` (natif) | Réutilisé |
| Secteur (NAF + libellé) | `secteur` (texte) | Réutilisé, au format « 62.01Z – Programmation informatique » |
| OPCO | `opco` (liste) | Réutilisé, avec une valeur **« À vérifier »** ajoutée |
| Effectif + année | — | **Nouveaux** : `effectifInsee` (texte, ex. « 50 à 99 salariés ») et `anneeEffectif` (nombre) |
| Taille pour le financement | — (l'actuel « Taille (effectif) » a d'autres tranches) | **Nouveau** : `tailleFinancement` (Moins de 11 / 11 à 49 / 50 à 299 / 300 et plus / À vérifier). L'ancien champ « Taille (effectif) », vide, serait masqué (pas supprimé) |
| Adresse postale | `address` (natif) | Réutilisé ; `ville` et `region` remplis à partir de l'adresse |

### Personne

| Champ du formulaire | Existant | Action |
|---|---|---|
| Entreprise / Particulier | — | **Nouveau** : `typeContact` (Contact d'entreprise / Particulier) |
| Civilité, nom, prénom | `civilite`, `name` | Réutilisés |
| Poste / métier actuel ou dernier métier | `jobTitle` (natif) | Réutilisé (libellé « Poste / métier ») |
| Téléphone, mail | `phones`, `emails` (natifs, mail unique) | Réutilisés |
| Rôle | `rolesContact` (RH_RECRUTEMENT, DECIDEUR_METIER, PRESCRIPTEUR, PARTICIPANT, PARTICULIER, CANDIDAT_POEI) | **Options à ajuster** : Décideur / RH ou formation / Recruteur / Manager métier. On garde Participant et Candidat POEI ; « Particulier » passe dans `typeContact` |
| Statut professionnel | `statutPro` (SALARIE, DEMANDEUR_EMPLOI, INDEPENDANT, AUTRE) | **Options à compléter** : Intérimaire, Freelance ou indépendant, Gérant |
| Adresse postale | — | **Nouveau** : `adressePostale` |
| Projet | — | **Nouveau** : `projet` (Montée en compétences / Reconversion / VAE / Recherche d'emploi) |
| Niveau de diplôme | — | **Nouveau** : `niveauDiplome` (Sans diplôme / CAP-BEP / Bac / Bac+2 / Bac+3 / Bac+5 et plus) |
| Disponibilité, zone de mobilité | — | **Nouveaux** : `disponibilite`, `zoneMobilite` (texte) |
| CV | Pièces jointes (natif) | Réutilisé, sans nouveau champ |
| Intéressé par une POEI | — | **Nouveau** : `interessePoei` (case) |
| Employeur ou agence (salarié, intérimaire) | `employeur` (relation « transition pro ») | **Nouveau** : `nomEmployeur` (texte). L'employeur n'a pas à exister comme fiche Entreprise |
| SIRET (freelance, gérant) | — | **Nouveau** : `siretIndependant` |
| Rattacher plus tard à une entreprise | `company` (natif) | Réutilisé : il suffit de remplir l'entreprise sur la fiche, sans recréer la personne |
| Porteur d'affaires | — (seules les affaires ont un « Owner ») | **Nouveau** : relation `porteurAffaires` vers les membres de l'espace, avec par défaut la personne connectée |
| Origine | `sourceLead` (11 valeurs) | Réutilisé, avec la valeur **« Autre »** ajoutée ; le formulaire ne propose que les 7 valeurs demandées |
| LinkedIn | `linkedinLink` (natif) | Réutilisé |
| Commentaires | Notes (natif) | Réutilisé : le commentaire devient une note sur la fiche, datée et signée |
| Ne pas contacter | `nePlusContacter` | Réutilisé |

### Structure (section 1 de la demande)

| Élément | Existant | Proposition |
|---|---|---|
| Entreprise → plusieurs contacts | Natif | Rien à faire |
| Opportunité (lead) → Personne et Entreprise | Natif (`pointOfContact`, `company`) | Rien à faire |
| Formation | `formation` (prix inter / intra, CPF, durée, domaine) | Rien à faire |
| Session (type Inter / POEI) | `sessionFormation` | **Nouveau** : `typeSession` (Inter / POEI). Les « parcours » existent déjà via le type de formation |
| Ligne de formation | — (une affaire n'a qu'**une** formation et une case « sur-mesure ») | **Nouvel objet** `ligneFormation` : affaire, formation **ou** demande sur-mesure (texte), session (facultatif), nombre de participants, prix HT. Voir la question 3 |
| Poste POEI | Objet « Offre d'emploi » (entreprise, lien, ville, nombre de postes, affaires) | **Réutiliser et renommer** en « Poste POEI », et le relier au lead POEI. Voir la question 4 |
| Candidature | — | **Nouvel objet** `candidature` : particulier, poste POEI, statut, date |

## 4. Fonctionnement du formulaire « Nouveau contact »

1. Premier choix obligatoire : **Entreprise** ou **Particulier**. Seuls les champs utiles s'affichent.
2. **Entreprise** : on saisit le SIRET (les espaces sont retirés). Le formulaire vérifie qu'il
   fait 14 chiffres et contrôle sa clé (algorithme de Luhn). Il vérifie aussi qu'il n'existe pas
   déjà dans Twenty : si c'est le cas, il propose d'ajouter le contact à l'entreprise existante.
   Il remplit ensuite raison sociale, secteur, OPCO, effectif (avec l'année), taille et adresse.
   Sans SIRET : recherche par nom et ville, liste des établissements, choix, puis même remplissage.
   On saisit ensuite le contact : civilité, nom, prénom, poste, téléphone et/ou mail, rôle.
3. **Particulier** : identité, mail, téléphone, statut, métier. Les champs liés au statut
   apparaissent selon le cas : « Intéressé par une POEI » pour un demandeur d'emploi, employeur
   ou agence pour un salarié ou un intérimaire, SIRET pour un freelance ou un gérant. Le CV
   s'ajoute en pièce jointe. Aucune entreprise n'est créée.
4. **Pour tous** : porteur d'affaires (la personne connectée par défaut), origine, LinkedIn,
   commentaire, « Ne pas contacter ».
5. **Doublons** : avant l'enregistrement, le formulaire vérifie le mail (unique dans Twenty) et
   le téléphone. Si la personne existe déjà, il propose d'ouvrir sa fiche.
6. **Enregistrer** : création de la fiche (et de l'entreprise), puis ouverture de la fiche créée.
   Les automatismes existants s'appliquent ensuite.

RGPD : le formulaire ne coche jamais le consentement de prospection d'un particulier. Ce
consentement reste une action explicite, avec sa date.

## 5. Formulaire « Nouveau lead »

**La demande est coupée** après la section 2C : la partie sur le formulaire « Nouveau lead »
n'est pas arrivée. Je la détaillerai dès réception. Ce qui est prévu à ce stade : création
d'une affaire reliée à la personne (et à son entreprise), choix du dispositif (le bon pipeline),
plusieurs **lignes de formation**, et des postes POEI si le dispositif est POEI.

## 6. Étapes, après accord

1. Modèle de données : ajouts listés ci-dessus (script relançable, rien n'est supprimé).
2. Recherche d'entreprise : fonction serveur, tables NAF et IDCC → OPCO, tests sur des SIRET réels.
3. Formulaire « Nouveau contact » dans le panneau latéral, avec ses boutons.
4. Règles de validation (SIRET, téléphone ou mail).
5. Formulaire « Nouveau lead ».
6. Tests, avec données marquées TEST. **Ce que je ne peux pas faire moi-même** : ouvrir le
   formulaire dans votre navigateur. Je teste la recherche et l'enregistrement par l'API, et
   vous testez l'affichage.
