# Pipeline Intra : proposition de mails automatiques

> **Statut : installé en MODE TEST.** Les mails partent seulement pour les fiches TEST, vers l'adresse de test.
> Les textes restent des propositions : modifiez-les librement, puis relancez `scripts/35_gen_mails_app.py` et `npx twenty app apply`.
> Chaque mail (prévu, envoyé, bloqué, annulé) est visible dans Twenty, objet « Envois de mails ».

## Le parcours

En Intra, **le client est toujours une entreprise** : il n'y a pas de version « particulier ».

**Lead entrant** (site internet, demande par mail, visite en centre, téléphone…)
1. La demande arrive → **mail 1** part tout de suite → l'opportunité passe seule en « Contacté ».
2. Pas de réponse après 3 jours ouvrés → **mail 3**.

**Lead identifié** (prospection à froid : la source du lead est « Prospection sortante »)
1. Le lead est ajouté → **mail 2** part → l'opportunité passe seule en « Contacté ».
2. Pas de réponse après 5 jours ouvrés → **mail 4**.
3. Toujours rien après 10 jours ouvrés → **mail 5** (dernier message).

Le pipeline Intra n'a qu'une étape « Lead entrant / identifié » : Twenty fait la différence grâce à la **source du lead** (« Prospection sortante » = lead identifié).

**Ensuite** : un mail à chaque étape (mails 6 à 13).

**Intra sur mesure** : quand la case « Sur mesure » est cochée sur l'opportunité, les étapes où le travail est différent ont leur propre mail, dont le nom finit par **SM** :
- RDV de découverte (mail 6-SM) ;
- Analyse du besoin (mail 7-SM) ;
- Proposition envoyée (mail 8-SM) ;
- Planification (mail 11-SM).

Pour les autres étapes, le mail est le même que pour l'Intra catalogue.

**Les relances s'arrêtent dès que** l'opportunité change d'étape, que le contact est marqué « Ne plus contacter », ou qu'il répond STOP.

## Règles de sécurité (toujours actives)

- Aucun mail si le contact est « Ne plus contacter » ou si l'entreprise est « Ne pas prospecter ».
- Prospection à froid : uniquement des contacts professionnels, et chaque mail contient la phrase pour se désinscrire.
- Les mails partent du lundi au vendredi, entre 8 h 30 et 10 h, jamais un jour férié.
- **Mode test** : tant que vous ne l'avez pas levé, les mails ne partent que vers les adresses « TEST ».

## Champs de personnalisation

Les mêmes que pour l'Inter (Civilité, Nom, Poste, Entreprise, OPCO, Formation cliquable, Code formation, Durée, Lien RDV, Lien catalogue, Lien simulateur, Conseiller, Fonction, Tél. conseiller…), plus :

| Dans le mail | Ce que ça affiche | Où Twenty le prend |
|---|---|---|
| `{Formations demandées}` | Les formations de l'opportunité, une par ligne, chaque nom cliquable (fiche programme) | Opportunité → Lignes de formation |
| `{Nb participants}` | Ex. 8 | Opportunité → Participants prévus |
| `{Lieu de réalisation}` | Adresse où se déroule la formation | Opportunité → Lieu de réalisation |
| `{Dates}` | Dates retenues pour la formation | Opportunité → Date d'entrée et date de fin de formation |
| `{Montant}` | Ex. 9 800 € | Opportunité → Montant |
| `{Réf. devis}` | Numéro Queoval | Opportunité → Réf. devis Queoval |
| `{Besoin}` | Résumé de la demande sur mesure | Ligne de formation → Demande sur mesure |

---

## INTRA_MAIL_1 · Lead entrant

**Quand :** dès que la demande arrive (source autre que « Prospection sortante »). Puis passage automatique en « Contacté ».
**Objet :** Votre projet de formation pour les équipes de {Entreprise}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre demande de formation pour les équipes de {Entreprise}. Je suis {Conseiller}, {fonction} chez ESME Executive Education, et je serai votre interlocuteur tout au long du projet.
>
> **Les formations qui vous intéressent**
> {Formations demandées}
>
> **Comment se passe une formation intra ?**
> - elle est réservée à vos collaborateurs, en groupe de 12 personnes maximum ;
> - elle a lieu dans vos locaux ou dans les nôtres, à Paris ou à Lyon ;
> - vous choisissez les dates ;
> - nous adaptons les exemples et les exercices à votre activité.
>
> **Le financement**
> La formation peut être prise en charge par votre OPCO ({OPCO}). Je vous accompagne dans la demande.
>
> **La suite**
> Je vous propose un premier échange de 30 minutes, par téléphone ou en visio, pour comprendre vos objectifs, le profil des participants et vos contraintes de calendrier. Je vous enverrai ensuite une proposition détaillée.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> 👉 **Toutes nos formations : {Lien catalogue}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_2 · Lead identifié (prospection à froid)

**Quand :** dès que le lead identifié est ajouté (source « Prospection sortante »). Puis passage automatique en « Contacté ».
**Objet :** {Entreprise} : une formation conçue pour vos équipes, chez vous

> Bonjour {Civilité} {Nom},
>
> En tant que {Poste} chez {Entreprise}, vous avez peut-être des collaborateurs à faire monter en compétences en {Domaine}.
>
> ESME Executive Education, le centre de formation continue de l'école d'ingénieurs ESME, organise des formations **intra** : une session réservée à vos équipes, aux dates qui vous conviennent, dans vos locaux ou dans les nôtres.
>
> Quelques formations souvent demandées dans votre secteur :
> {Formations proposées}
>
> 👉 **Découvrir toutes nos formations en {Domaine} : {Lien catalogue}**
>
> **Pourquoi l'intra ?**
> - un seul groupe, jusqu'à 12 personnes : le coût par participant baisse ;
> - un programme adapté à vos équipements et à vos cas concrets ;
> - une prise en charge possible par votre OPCO ({OPCO}).
>
> Et si aucune formation du catalogue ne correspond exactement, nous pouvons construire un programme **sur mesure**.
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
> Vous recevez ce message car votre fonction est en lien avec ce sujet. Si vous ne souhaitez plus recevoir nos messages, répondez simplement « STOP ».

## INTRA_MAIL_3 · Relance lead entrant

**Quand :** 3 jours ouvrés après le mail 1, si l'opportunité est toujours en « Contacté ».
**Objet :** Votre projet de formation : on en parle ?

> Bonjour {Civilité} {Nom},
>
> Je reviens vers vous au sujet de votre projet de formation pour les équipes de {Entreprise}.
>
> Pour vous préparer une proposition adaptée, j'ai besoin de quelques informations :
> - le nombre de participants et leur niveau actuel ;
> - les objectifs que vous visez à l'issue de la formation ;
> - la période souhaitée et le lieu (vos locaux ou les nôtres).
>
> Vous pouvez me répondre directement par mail, ou réserver un créneau pour en parler : {Lien RDV}
>
> **Vous préparez votre plan de développement des compétences ?**
> Notre simulateur vous aide à estimer vos besoins et leur financement : {Lien simulateur}
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTRA_MAIL_4 · Relance prospection à froid

**Quand :** 5 jours ouvrés après le mail 2, sans réponse.
**Objet :** RE: {Entreprise} : une formation conçue pour vos équipes, chez vous

> Bonjour {Civilité} {Nom},
>
> Je me permets de revenir vers vous au sujet de la formation de vos équipes en {Domaine}.
>
> Une formation intra est souvent la solution la plus simple quand plusieurs collaborateurs ont le même besoin : un seul déplacement du formateur, des dates choisies par vous, et des exercices sur vos propres cas.
>
> **Vous préparez le plan de développement des compétences de {Entreprise} ?**
> Notre simulateur vous aide à estimer vos besoins de formation et leur financement en quelques minutes : {Lien simulateur}
>
> Si le sujet ne vous concerne pas directement, pouvez-vous m'indiquer la bonne personne à contacter ?
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## INTRA_MAIL_5 · Dernier message prospection à froid

**Quand :** 10 jours ouvrés après le mail 2, sans réponse.
**Objet :** Dernier message concernant la formation de vos équipes

> Bonjour {Civilité} {Nom},
>
> C'est mon dernier message à ce sujet : je ne souhaite pas vous déranger davantage.
>
> Si la formation de vos équipes devient un sujet chez {Entreprise}, je reste à votre disposition. Vous pouvez réserver un créneau quand vous le souhaitez : {Lien RDV}
>
> Et pour garder nos formations sous la main : {Lien catalogue}
>
> Je vous souhaite une très belle continuation.
>
> Bien cordialement,
> {Conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## INTRA_MAIL_6 · RDV de découverte planifié

**Quand :** passage à « RDV de découverte planifié ».
**Objet :** Préparation de notre rendez-vous : formation des équipes de {Entreprise}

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
> - les objectifs de la formation : que doivent savoir faire vos collaborateurs à la fin ?
> - les participants : combien, quels postes, quel niveau de départ ?
> - le format : dates souhaitées, durée, lieu (vos locaux ou les nôtres) ;
> - le financement : OPCO, plan de développement des compétences.
>
> Les formations dont nous parlerons :
> {Formations demandées}
>
> Si vous avez des documents utiles (fiches de poste, référentiel interne, matériel utilisé), n'hésitez pas à me les envoyer avant notre échange.
>
> À très bientôt,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_6_SM · RDV de découverte planifié (sur mesure)

**Quand :** passage à « RDV de découverte planifié », si l'opportunité est « Sur mesure ».
**Objet :** Préparation de notre rendez-vous : votre formation sur mesure

> Bonjour {Civilité} {Nom},
>
> Merci d'avoir accepté ce rendez-vous. Votre projet demande un programme construit pour vous : ce premier échange nous permettra d'en poser les bases.
>
> **Notre rendez-vous**
> - date : {Date RDV}
> - {Modalité RDV}
>
> En cas d'empêchement, prévenez-moi simplement par retour de mail.
>
> **Ce que nous aborderons**
> - la situation de départ : pourquoi cette formation, pourquoi maintenant ?
> - les compétences visées : que doivent savoir faire vos collaborateurs à la fin ?
> - les participants : combien, quels postes, quel niveau ?
> - les contraintes : équipements, sécurité, calendrier, lieu ;
> - le financement : OPCO, plan de développement des compétences.
>
> **Ce que vous pouvez préparer**
> Fiches de poste, procédures internes, exemples de situations réelles, photos ou schémas des installations : tout ce qui nous aide à construire des exercices proches de votre réalité.
>
> Votre demande, telle que je l'ai notée :
> {Besoin}
>
> À très bientôt,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_7 · Analyse du besoin

**Quand :** passage à « Analyse du besoin ».
**Objet :** Votre formation intra : je prépare votre proposition

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Voici ce que j'en retiens.
>
> **Formation(s)**
> {Formations demandées}
>
> **Organisation**
> - nombre de participants : {Nb participants}
> - lieu : {Lieu de réalisation}
>
> Je prépare votre proposition (programme, dates possibles, tarif) et je vous l'envoie dans les prochains jours.
>
> Si un point est inexact ou incomplet, répondez simplement à ce mail.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_7_SM · Analyse du besoin (sur mesure)

**Quand :** passage à « Analyse du besoin », si l'opportunité est « Sur mesure ».
**Objet :** Votre formation sur mesure : nous construisons votre programme

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Voici ce que j'en retiens :
> {Besoin}
> - nombre de participants : {Nb participants}
> - lieu : {Lieu de réalisation}
>
> **La suite**
> 1. Nos experts construisent un programme adapté : objectifs, contenu, exercices, durée.
> 2. Je vous envoie ce programme avec le devis.
> 3. Vous le relisez : nous l'ajustons avec vous si besoin, avant de fixer les dates.
>
> Si un point est inexact ou si vous pensez à une information utile, répondez simplement à ce mail.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_8 · Proposition envoyée

**Quand :** passage à « Proposition / devis envoyé ».
**Objet :** Votre proposition de formation intra : devis n° {Réf. devis}

> Bonjour {Civilité} {Nom},
>
> Vous trouverez ci-joint notre proposition pour la formation des équipes de {Entreprise} (devis n° {Réf. devis}).
>
> **Formation(s)**
> {Formations demandées}
>
> **En résumé**
> - participants : {Nb participants}
> - lieu : {Lieu de réalisation}
> - montant : {Montant} HT
>
> **Le financement**
> Si vous faites une demande de prise en charge auprès de votre OPCO ({OPCO}), pensez à la déposer avant le début de la formation. Je peux vous aider à constituer le dossier.
>
> Je reste disponible pour toute question ou pour ajuster la proposition : {Lien RDV}
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_8_SM · Proposition envoyée (sur mesure)

**Quand :** passage à « Proposition / devis envoyé », si l'opportunité est « Sur mesure ».
**Objet :** Votre programme sur mesure et votre devis n° {Réf. devis}

> Bonjour {Civilité} {Nom},
>
> Vous trouverez ci-joint le programme construit pour les équipes de {Entreprise}, avec le devis correspondant (n° {Réf. devis}).
>
> **En résumé**
> - participants : {Nb participants}
> - lieu : {Lieu de réalisation}
> - montant : {Montant} HT
>
> **Ce programme est une base de travail.** Si un point ne correspond pas tout à fait à vos attentes (contenu, durée, exercices), dites-le-moi : nous l'ajustons avec vous avant de fixer les dates.
>
> **Le financement**
> Si vous faites une demande de prise en charge auprès de votre OPCO ({OPCO}), pensez à la déposer avant le début de la formation. Je peux vous aider à constituer le dossier.
>
> 👉 **Prendre un créneau pour en parler : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_9 · Relance de la proposition

**Quand :** 5 jours ouvrés après le mail 8 ou 8-SM, si l'opportunité est toujours en « Proposition / devis envoyé ».
**Objet :** Votre proposition n° {Réf. devis} : avez-vous des questions ?

> Bonjour {Civilité} {Nom},
>
> Avez-vous pu consulter notre proposition n° {Réf. devis} ?
>
> Si vous avez des questions, ou si un point doit être ajusté (dates, nombre de participants, contenu), je suis à votre disposition.
>
> 👉 **Prendre un créneau pour en parler : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTRA_MAIL_10 · Gagné

**Quand :** passage à « Gagné ».
**Objet :** Merci pour votre confiance : formation des équipes de {Entreprise}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre confiance. Nous sommes ravis d'accompagner les équipes de {Entreprise}.
>
> **Les prochaines étapes**
> 1. Vous recevez la convention de formation à signer.
> 2. Nous fixons ensemble les dates définitives et l'organisation pratique.
> 3. Vous m'envoyez la liste des participants (nom, prénom, poste, adresse mail).
> 4. Si votre OPCO ({OPCO}) prend en charge la formation, nous lui transmettons les documents demandés.
>
> Je reviens vers vous très vite pour la planification.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_11 · Planification

**Quand :** passage à « Planification ».
**Objet :** Votre formation intra : dates et organisation

> Bonjour {Civilité} {Nom},
>
> Voici l'organisation de la formation des équipes de {Entreprise}.
>
> **Formation(s)**
> {Formations demandées}
>
> **Organisation**
> - dates : {Dates}
> - lieu : {Lieu de réalisation}
> - participants : {Nb participants}
>
> **De votre côté**, merci de prévoir :
> - une salle avec un vidéoprojecteur et une connexion internet ;
> - l'accès au site pour le formateur (badge, consignes de sécurité) ;
> - la liste des participants, si vous ne me l'avez pas encore envoyée.
>
> Chaque participant recevra sa convocation avant le début de la formation.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_11_SM · Planification (sur mesure)

**Quand :** passage à « Planification », si l'opportunité est « Sur mesure ».
**Objet :** Votre formation sur mesure : programme final, dates et organisation

> Bonjour {Civilité} {Nom},
>
> Le programme de votre formation sur mesure est validé. Voici l'organisation :
> - dates : {Dates}
> - lieu : {Lieu de réalisation}
> - participants : {Nb participants}
>
> **De votre côté**, merci de prévoir :
> - une salle avec un vidéoprojecteur et une connexion internet ;
> - l'accès au site pour le formateur (badge, consignes de sécurité) ;
> - si le programme le prévoit, l'accès aux équipements utilisés pour les exercices pratiques ;
> - la liste des participants, si vous ne me l'avez pas encore envoyée.
>
> Le formateur pourra vous contacter avant la formation pour caler les derniers détails.
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_12 · Fin de formation

**Quand :** passage à « Fin de formation ».
**Objet :** La formation de vos équipes est terminée : votre avis compte

> Bonjour {Civilité} {Nom},
>
> La formation des équipes de {Entreprise} est terminée. Merci pour votre accueil et pour la confiance que vous nous avez accordée.
>
> Les participants recevront leur attestation de fin de formation. Pouvez-vous prendre 2 minutes pour répondre au questionnaire de satisfaction ? {Lien questionnaire}
>
> **Et la suite ?**
> Si d'autres collaborateurs ont le même besoin, ou si vous souhaitez aller plus loin, je peux vous proposer un deuxième groupe ou un module complémentaire.
>
> Pour préparer votre prochain plan de développement des compétences : {Lien simulateur}
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTRA_MAIL_13 · Perdu

**Quand :** passage à « Perdu ».
**Objet :** Votre projet de formation : restons en contact

> Bonjour {Civilité} {Nom},
>
> Je comprends que notre proposition ne correspond pas à vos besoins pour le moment. Merci pour le temps que vous nous avez accordé.
>
> Si votre projet évolue, ou si un nouveau besoin apparaît, je serai ravi(e) d'en reparler : {Lien RDV}
>
> Pour préparer vos futurs besoins de formation : {Lien simulateur}
>
> Je vous souhaite une très belle continuation.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

---

## Étapes sans mail

| Étape | Pourquoi |
|---|---|
| Contacté | Les mails 1 à 5 s'en occupent. |
| Négociation | Échange direct entre le conseiller et le client. |
| Entrée en formation | Le mail de planification (11) et les convocations ont tout donné. |
| Facturé | La facture part de Queoval. |

## À compléter par vous

1. Les mêmes liens que pour l'Inter (Bookings, catalogue, simulateur, questionnaire).
2. Faut-il donner un **tarif indicatif** dans le mail 1 ? Le champ « Tarif intra » existe sur les formations, mais je ne sais pas s'il est par jour ou par groupe : je ne l'ai pas mis.
3. Les mails 8 et 8-SM disent « ci-joint » : le devis part de Queoval. Soit le conseiller ajoute le devis en pièce jointe, soit on remplace par « vous avez reçu notre proposition ». À vous de choisir.
