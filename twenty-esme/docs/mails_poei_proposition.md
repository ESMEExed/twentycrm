# Pipeline POEI : proposition de mails automatiques

> **Statut : installé en MODE TEST.** Les mails partent seulement pour les fiches TEST, vers l'adresse de test.
> Les textes restent des propositions : modifiez-les librement, puis relancez `scripts/35_gen_mails_app.py` et `npx twenty app apply`.
> Chaque mail (prévu, envoyé, bloqué, annulé) est visible dans Twenty, objet « Envois de mails ».

## Le principe

La POEI (préparation opérationnelle à l'emploi individuelle) sert à **recruter** : une entreprise a des postes à pourvoir et ne trouve pas les bons profils. ESME Executive Education trouve des demandeurs d'emploi, les forme au métier, puis l'entreprise les embauche. La formation est financée par France Travail, avec parfois un complément de l'OPCO.

Il y a donc **deux types de mails** :
- **les mails à l'entreprise qui recrute** (POEI_MAIL), à chaque étape de l'opportunité ;
- **les mails aux candidats** (POEI_CAND), à chaque changement de statut de leur candidature.

## Le parcours de l'entreprise

1. **Offre d'emploi repérée** (prospection à froid : nous avons trouvé l'offre sur Indeed, France Travail, l'APEC…) → **mail 1** à la personne qui recrute → l'opportunité passe seule en « Entreprise contactée ».
2. Pas de réponse après 5 jours ouvrés → **mail 2**.
3. Toujours rien après 10 jours ouvrés → **mail 3** (dernier message).
4. Ensuite, un mail à chaque étape : RDV planifié (4), Besoin validé (5), Montage du financement (6), Gagné (7), Sourcing (8), Entrée en formation (9), Fin de formation (10), Embauches confirmées (11), Perdu (12).

## Le parcours du candidat

| Statut de la candidature | Mail |
|---|---|
| À qualifier (candidature reçue) | POEI_CAND_1 |
| Présélectionné | POEI_CAND_2 |
| Entretien | POEI_CAND_3 |
| Retenu | POEI_CAND_4 |
| Non retenu | POEI_CAND_5 |
| Désisté | pas de mail |

## Règles de sécurité (toujours actives)

- Aucun mail si le contact est « Ne plus contacter » ou si l'entreprise est « Ne pas prospecter ».
- Prospection à froid (mails 1 à 3) : uniquement des contacts professionnels, et chaque mail contient la phrase pour se désinscrire.
- **Candidats** : ce sont des particuliers. Comme pour l'Inter, ils ne reçoivent de mail automatique que s'ils ont donné leur accord (case + date). Le formulaire de candidature doit donc avoir cette case. Sans accord, le conseiller reçoit une tâche et écrit lui-même. *(Règle validée.)*
- Les mails partent du lundi au vendredi, entre 8 h 30 et 10 h, jamais un jour férié.
- **Mode test** : tant que vous ne l'avez pas levé, les mails ne partent que vers les adresses « TEST ».

## Champs de personnalisation

Les mêmes que pour l'Inter (Civilité, Nom, Entreprise, OPCO, Formation cliquable, Durée, Lien RDV, Conseiller, Fonction, Tél. conseiller…), plus :

| Dans le mail | Ce que ça affiche | Où Twenty le prend |
|---|---|---|
| `{Poste}` | Intitulé du poste à pourvoir | Opportunité → Poste visé (ou Poste POEI → Nom) |
| `{Ville du poste}` | Ex. Lyon | Opportunité → Ville du poste |
| `{Nb postes}` | Ex. 4 | Opportunité → Nombre de postes |
| `{Public}` | accès ingénieur / accès technicien | Opportunité → Public POEI |
| `{Date début}` / `{Date fin}` | Dates de la formation | Session POEI de l'opportunité |
| `{Lieu}` | Paris ou Lyon | Session POEI |
| `{Source de l'offre}` | Ex. Indeed | Poste POEI → Source |
| `{Prénom}` (candidat) | Prénom du candidat | Candidature → Personne |

---

## POEI_MAIL_1 · Offre d'emploi repérée (prospection à froid)

**Quand :** dès que l'opportunité est créée à l'étape « Offre d'emploi repérée ». Puis passage automatique en « Entreprise contactée ».
**Objet :** Votre recrutement {Poste} à {Ville du poste} : des candidats formés pour vous

> Bonjour {Civilité} {Nom},
>
> J'ai vu que {Entreprise} recrute pour le poste de {Poste} à {Ville du poste}. Ces profils sont souvent difficiles à trouver.
>
> ESME Executive Education, le centre de formation continue de l'école d'ingénieurs ESME, vous propose une autre façon de recruter : la **POEI** (préparation opérationnelle à l'emploi).
>
> **Comment ça marche ?**
> 1. Vous nous décrivez le poste et les compétences attendues.
> 2. Nous recherchons et présélectionnons des demandeurs d'emploi motivés ; vous choisissez ceux que vous voulez rencontrer.
> 3. Nous les formons au métier, sur un programme construit avec vous.
> 4. Vous les embauchez à l'issue de la formation.
>
> **Pour vous**
> - des candidats opérationnels dès leur arrivée ;
> - une formation financée par France Travail, et parfois complétée par votre OPCO ;
> - un seul interlocuteur, du recrutement jusqu'à l'embauche.
>
> Seriez-vous disponible pour un échange de 15 minutes ?
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}
>
> Vous recevez ce message car votre entreprise a publié une offre d'emploi en lien avec nos formations. Si vous ne souhaitez plus recevoir nos messages, répondez simplement « STOP ».

## POEI_MAIL_2 · Relance prospection

**Quand :** 5 jours ouvrés après le mail 1, sans réponse, si l'opportunité est toujours en « Entreprise contactée ».
**Objet :** RE: Votre recrutement {Poste} à {Ville du poste}

> Bonjour {Civilité} {Nom},
>
> Je reviens vers vous au sujet de votre recrutement {Poste}.
>
> Avec la POEI, vous ne payez pas la formation de vos futurs collaborateurs : elle est financée par France Travail. Vous gardez la main à chaque étape : vous choisissez les candidats, vous validez le programme, et vous embauchez à la fin.
>
> Si le poste est déjà pourvu, ou si ce n'est pas vous qui gérez ce recrutement, pouvez-vous me dire à qui m'adresser ?
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## POEI_MAIL_3 · Dernier message prospection

**Quand :** 10 jours ouvrés après le mail 1, sans réponse.
**Objet :** Dernier message concernant votre recrutement {Poste}

> Bonjour {Civilité} {Nom},
>
> C'est mon dernier message à ce sujet : je ne souhaite pas vous déranger davantage.
>
> Si vous avez de nouveau des postes difficiles à pourvoir, la POEI peut vous aider à former vos futurs collaborateurs. Vous pouvez réserver un créneau quand vous le souhaitez : {Lien RDV}
>
> Je vous souhaite un bon recrutement.
>
> Bien cordialement,
> {Conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## POEI_MAIL_4 · RDV planifié

**Quand :** passage à « RDV planifié ».
**Objet :** Préparation de notre rendez-vous : votre recrutement {Poste}

> Bonjour {Civilité} {Nom},
>
> Merci d'avoir accepté ce rendez-vous.
>
> **Notre rendez-vous**
> - date : {Date RDV}
> - {Modalité RDV}
>
> En cas d'empêchement, prévenez-moi simplement par retour de mail.
>
> Pour qu'il soit le plus utile possible, voici les points que nous aborderons :
> - le poste : missions, compétences attendues, environnement de travail ;
> - le nombre de postes à pourvoir et la date d'embauche souhaitée ;
> - le profil recherché : niveau de diplôme, expérience, mobilité ;
> - le contrat proposé à l'issue de la formation.
>
> Si vous avez une fiche de poste ou l'annonce publiée, n'hésitez pas à me l'envoyer avant notre échange.
>
> À très bientôt,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_5 · Besoin de recrutement validé

**Quand :** passage à « Besoin de recrutement validé ».
**Objet :** Votre recrutement {Poste} : ce que nous avons convenu

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Voici ce que nous avons convenu :
> - poste : {Poste}
> - nombre de postes : {Nb postes}
> - lieu de travail : {Ville du poste}
> - public : {Public}
> - formation : {Formation} ({Durée})
>
> **La suite**
> 1. Je prépare le dossier de financement avec France Travail.
> 2. Vous déposez votre offre auprès de France Travail, si ce n'est pas déjà fait : c'est une condition de la POEI.
> 3. Nous lançons la recherche de candidats.
>
> Si un point est inexact, répondez simplement à ce mail.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_6 · Montage du financement

**Quand :** passage à « Montage du financement ».
**Objet :** Votre POEI {Poste} : le dossier de financement est lancé

> Bonjour {Civilité} {Nom},
>
> Le dossier de financement de votre POEI est lancé auprès de France Travail.
>
> **Ce dont nous avons besoin de votre part**
> - l'offre d'emploi déposée auprès de France Travail (son numéro) ;
> - votre engagement d'embauche à l'issue de la formation ;
> - les coordonnées de la personne qui signera la convention.
>
> Si votre OPCO ({OPCO}) peut compléter le financement, je m'occupe aussi de cette demande.
>
> Je vous tiens informé(e) dès que le financement est accordé.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_7 · Gagné (accord)

**Quand :** passage à « Gagné (accord) ».
**Objet :** C'est parti : votre POEI {Poste}

> Bonjour {Civilité} {Nom},
>
> Bonne nouvelle : tout est en place pour votre POEI. Merci pour votre confiance.
>
> **Le calendrier**
> - recherche et présélection des candidats : dès maintenant ;
> - formation : du {Date début} au {Date fin}, à {Lieu} ;
> - embauche : à l'issue de la formation.
>
> Je vous envoie très vite les premiers profils.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_8 · Sourcing et présélection

**Quand :** passage à « Sourcing et présélection ».
**Objet :** Votre POEI {Poste} : la recherche de candidats est lancée

> Bonjour {Civilité} {Nom},
>
> La recherche de candidats pour vos {Nb postes} postes de {Poste} est lancée.
>
> **Comment nous procédons**
> 1. Nous diffusons l'offre et recevons les candidatures.
> 2. Nous vérifions la motivation, le projet et les prérequis de chaque candidat.
> 3. Nous vous envoyons une liste de candidats présélectionnés.
> 4. Vous rencontrez ceux qui vous intéressent et vous faites votre choix.
>
> Pour organiser les entretiens, pouvez-vous m'indiquer vos disponibilités des deux prochaines semaines ? {Lien RDV}
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_9 · Entrée en formation

**Quand :** passage à « Entrée en formation ».
**Objet :** Votre POEI {Poste} : vos futurs collaborateurs sont en formation

> Bonjour {Civilité} {Nom},
>
> Vos futurs collaborateurs ont commencé leur formation {Formation}, à {Lieu}, jusqu'au {Date fin}.
>
> **Pendant la formation**
> - je vous propose un point à mi-parcours pour faire le bilan de leurs progrès ;
> - si votre programme prévoit une période en entreprise, nous l'organisons avec vous ;
> - au moindre souci (absence, difficulté), je vous préviens.
>
> N'hésitez pas à me contacter à tout moment.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_10 · Fin de formation

**Quand :** passage à « Fin de formation ».
**Objet :** Votre POEI {Poste} : la formation est terminée

> Bonjour {Civilité} {Nom},
>
> La formation de vos futurs collaborateurs est terminée. Ils sont prêts à vous rejoindre.
>
> **Pour l'embauche**
> - le contrat de travail doit être signé dès la fin de la formation ;
> - merci de me confirmer la date d'arrivée de chacun : France Travail nous la demande pour clôturer le dossier.
>
> Pouvez-vous aussi prendre 2 minutes pour répondre au questionnaire de satisfaction ? {Lien questionnaire}
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_11 · Embauches confirmées

**Quand :** passage à « Embauches confirmées ».
**Objet :** Bienvenue à vos nouveaux collaborateurs

> Bonjour {Civilité} {Nom},
>
> Vos nouveaux collaborateurs ont pris leur poste. Merci pour votre confiance tout au long de ce projet.
>
> Je reprendrai contact avec vous dans quelques semaines pour savoir comment se passe leur intégration.
>
> **Et pour vos prochains recrutements ?**
> Si vous avez d'autres postes difficiles à pourvoir, ou si vos équipes ont besoin de formation, je suis à votre disposition : {Lien RDV}
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_MAIL_12 · Perdu

**Quand :** passage à « Perdu ».
**Objet :** Votre recrutement {Poste} : restons en contact

> Bonjour {Civilité} {Nom},
>
> Je comprends que la POEI ne correspond pas à votre besoin pour le moment. Merci pour le temps que vous nous avez accordé.
>
> Si vous avez de nouveau des postes difficiles à pourvoir, je serai ravi(e) d'en reparler : {Lien RDV}
>
> Je vous souhaite un bon recrutement.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

---

# Mails aux candidats

Ils partent quand le statut de la candidature change. Le candidat est un demandeur d'emploi : les mails le vouvoient, avec des phrases courtes et simples.

## POEI_CAND_1 · Candidature reçue

**Quand :** création de la candidature (statut « À qualifier »).
**Objet :** Votre candidature au poste de {Poste} : bien reçue

> Bonjour {Prénom},
>
> Merci pour votre candidature au poste de **{Poste}** chez {Entreprise}, à {Ville du poste}.
>
> **Comment se passe ce recrutement ?**
> Il s'agit d'une **POEI** : avant de prendre votre poste, vous suivez une formation de {Durée}, financée par France Travail. Vous gardez vos droits de demandeur d'emploi pendant la formation, et l'entreprise vous embauche à la fin.
>
> **La suite**
> 1. J'étudie votre candidature.
> 2. Si votre profil correspond, je vous appelle pour un premier échange.
> 3. Vous rencontrez ensuite l'entreprise.
>
> Pour que votre candidature soit prise en compte, vous devez être inscrit(e) à France Travail.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_CAND_2 · Présélectionné

**Quand :** passage au statut « Présélectionné ».
**Objet :** Votre candidature {Poste} : passons à l'étape suivante

> Bonjour {Prénom},
>
> Bonne nouvelle : votre candidature au poste de {Poste} a retenu notre attention.
>
> Je vous propose un échange de 20 minutes par téléphone pour parler de votre parcours, de votre motivation et de la formation.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Préparez si possible :
> - votre CV à jour ;
> - votre numéro d'identifiant France Travail.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## POEI_CAND_3 · Entretien avec l'entreprise

**Quand :** passage au statut « Entretien ».
**Objet :** Votre entretien avec {Entreprise} pour le poste de {Poste}

> Bonjour {Prénom},
>
> Votre candidature a été transmise à {Entreprise}, qui souhaite vous rencontrer. Je vous contacte très vite pour fixer la date et l'heure de l'entretien.
>
> **Pour bien vous préparer**
> - renseignez-vous sur l'entreprise et son activité ;
> - relisez l'offre du poste de {Poste} ;
> - préparez des exemples concrets de ce que vous avez déjà fait ;
> - pensez aux questions que vous voulez poser.
>
> Si vous avez un empêchement, prévenez-moi au plus vite.
>
> Bonne préparation,
> {Conseiller}
> {Tél. conseiller}

## POEI_CAND_4 · Retenu

**Quand :** passage au statut « Retenu ».
**Objet :** Félicitations : vous êtes retenu(e) pour le poste de {Poste}

> Bonjour {Prénom},
>
> Félicitations : {Entreprise} vous a retenu(e) pour le poste de {Poste}.
>
> **Votre formation**
> - formation : {Formation}
> - dates : du {Date début} au {Date fin}
> - lieu : {Lieu}
>
> **Ce que vous devez faire maintenant**
> 1. Me confirmer votre participation en répondant à ce mail.
> 2. Rester inscrit(e) à France Travail pendant toute la formation.
> 3. Préparer une pièce d'identité et votre attestation d'inscription à France Travail : je vous les demanderai pour votre dossier.
>
> Vous recevrez votre convocation avant le début de la formation.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## POEI_CAND_5 · Non retenu

**Quand :** passage au statut « Non retenu ».
**Objet :** Votre candidature au poste de {Poste}

> Bonjour {Prénom},
>
> Merci pour l'intérêt que vous avez porté au poste de {Poste}. Après étude, votre candidature n'a pas été retenue pour ce recrutement.
>
> Cette décision ne remet pas en cause vos qualités. Nous recrutons régulièrement pour d'autres entreprises : si vous êtes d'accord, je garde votre candidature et je vous recontacte dès qu'un poste correspond à votre profil.
>
> Je vous souhaite bonne chance dans vos recherches.
>
> Bien cordialement,
> {Conseiller}

---

## Étapes sans mail

| Étape | Pourquoi |
|---|---|
| Entreprise contactée | Les mails 1 à 3 s'en occupent. |
| Facturé | La facture part de Queoval. |
| Candidature « Désisté » | Le candidat a lui-même renoncé. |

## À compléter par vous

1. Les mêmes liens que pour l'Inter (Bookings, simulateur, questionnaire).
2. **Les règles de la POEI** (durée maximale, contrat attendu, montants pris en charge) : je ne les ai pas écrites dans les mails, car elles changent. À vérifier avec vos interlocuteurs France Travail avant l'envoi.
3. **POEI_MAIL_1** part vers la personne qui a publié l'offre (champ « Publié par » du Poste POEI) ou le contact principal de l'opportunité.
