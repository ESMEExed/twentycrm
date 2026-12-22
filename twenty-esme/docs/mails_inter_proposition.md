# Pipeline Inter : proposition de mails automatiques

> **Statut : installé en MODE TEST.** Choix ESME du 22/12/2026 : même en mode test, les leads venus du site internet (source « Site web ») reçoivent le mail à l'adresse saisie sur le formulaire.
> Les mails partent seulement pour les fiches TEST, vers l'adresse de test.
> Les textes restent des propositions : modifiez-les librement, puis relancez `scripts/35_gen_mails_app.py` et `npx twenty app apply`.
> Chaque mail (prévu, envoyé, bloqué, annulé) est visible dans Twenty, objet « Envois de mails ».

## Le parcours

**Lead entrant** (site internet, demande par mail, visite en centre)
1. Le lead arrive → un premier mail part tout de suite → l'opportunité passe seule en « Contacté ».
   - **Entreprise** → **mail 1**.
   - **Particulier demandeur d'emploi** → **mail 1-DE** (financement France Travail).
   - **Particulier salarié** → **mail 1-SAL** (financement par son employeur).
   - **Autre particulier** (indépendant, gérant, intérimaire…) → **mail 1-AUT**.
2. Pas de réponse après 3 jours ouvrés → **mail 2** (entreprise) ou **mail 2-PART** (particulier).

Twenty sait qui est qui grâce aux champs « Type de contact » et « Statut professionnel » de la fiche.

**Lead identifié** (prospection à froid : c'est nous qui avons trouvé le contact)
1. Le lead est ajouté → **mail 3** part → l'opportunité passe seule en « Contacté ».
2. Pas de réponse après 5 jours ouvrés → **mail 4**.
3. Toujours rien après 10 jours ouvrés → **mail 5** (dernier message).

**Dans tous les mails**, le nom de la formation est un lien : en cliquant dessus, le client ouvre la fiche programme (PDF).

**Ensuite** : un mail à chaque étape. Les entreprises reçoivent les mails 6 à 14. Les particuliers reçoivent leur version, dont le nom finit par PART, DE, SAL ou AUT.

**Les relances s'arrêtent dès que** l'opportunité change d'étape, que le contact est marqué « Ne plus contacter », ou qu'il répond STOP.

## Règles de sécurité (toujours actives)

- Aucun mail si le contact est « Ne plus contacter » ou si l'entreprise est « Ne pas prospecter ».
- Prospection à froid : **uniquement des contacts professionnels** (jamais de particuliers), et chaque mail contient la phrase pour se désinscrire.
- Un particulier ne reçoit de mail automatique que s'il a donné son accord (case + date). Le formulaire du site doit donc avoir cette case. Sans accord, le conseiller reçoit une tâche « Répondre à la demande » et répond lui-même.
- Les mails partent du lundi au vendredi, entre 8 h 30 et 10 h, jamais un jour férié.
- **Mode test** : tant que vous ne l'avez pas levé, les mails ne partent que vers les adresses « TEST ».

## Champs de personnalisation

| Dans le mail | Ce que ça affiche | Où Twenty le prend |
|---|---|---|
| `{Civilité}` | Madame / Monsieur | Personne → Civilité |
| `{Prénom}` | Prénom du contact | Personne → Nom |
| `{Nom}` | Nom du contact | Personne → Nom |
| `{Poste}` | Ex. Responsable maintenance | Personne → Poste / métier |
| `{Entreprise}` | Raison sociale | Entreprise → Nom |
| `{Secteur}` | Ex. Production d'électricité | Entreprise → Secteur |
| `{OPCO}` | OPCO de l'entreprise | Entreprise → OPCO de rattachement |
| `{Formation}` | Titre de la formation, **cliquable : il ouvre la fiche programme (PDF)** | Opportunité → Formation (+ Lien du programme) |
| `{Code formation}` | Ex. HT 300 | Formation → Code |
| `{Durée}` | Ex. 4 jours (28 h) | Formation → Durée |
| `{Prix inter}` | Prix par personne | Formation → Prix inter affiché |
| `{Prochaines sessions}` | Liste des 3 prochaines sessions (dates + ville + places restantes) | Sessions de la formation |
| `{Date début}` / `{Date fin}` | Dates de la session choisie | Opportunité → Session |
| `{Lieu}` / `{Salle}` / `{Créneau}` / `{Formateur}` | Infos pratiques | Session |
| `{Nb participants}` | Ex. 3 | Opportunité → Participants prévus |
| `{Montant}` | Ex. 10 800 € | Opportunité → Montant |
| `{Réf. devis}` | Numéro Queoval | Opportunité → Réf. devis Queoval |
| `{Financeur}` | France Travail / votre employeur / votre fonds de formation | Selon le statut professionnel du particulier |
| `{Domaine}` | Ex. énergies & services | Domaine ESME visé de l'entreprise, déduit de son code NAF (modifiable) |
| `{Formations proposées}` | 3 formations du domaine, avec leur prochaine session ; chaque nom est cliquable (fiche programme) | Formation de l'opportunité si elle est choisie, sinon les formations du domaine qui ont une session bientôt |
| `{Statut}` | Demandeur d'emploi, salarié… | Personne → Statut professionnel |
| `{Lien programme}` | « programme HT 300 (PDF) », cliquable | Formation → Lien du programme (fiche PDF en ligne sur le site du catalogue) |
| `{Lien catalogue}` | Catalogue du domaine qui correspond à l'entreprise | Paramètres (un lien par domaine, voir plus bas) |
| `{Lien RDV}` | Page de prise de RDV du conseiller (téléphone ou visio) | Fiche conseiller → Lien Bookings (Microsoft Bookings) |
| `{Lien simulateur}` | Simulateur de plan de développement des compétences | Paramètres → LIEN_SIMULATEUR_PDC |
| `{Conseiller}` | Prénom Nom du conseiller ou de la conseillère | Opportunité → Porteur |
| `{Fonction}` / `{fonction}` | « Conseillère formation » ou « Conseiller formation » (avec ou sans majuscule) | Fiche conseiller → Fonction (signature des mails) |
| `{Tél. conseiller}` | Téléphone du conseiller | Fiche conseiller → Téléphone |
| `{Date RDV}` | Ex. mardi 5 janvier 2027 à 14 h 30 | Opportunité → Date et heure du RDV |
| `{Modalité RDV}` | « en visio : rejoindre la réunion » (lien cliquable), « par téléphone : je vous appellerai au 06… » ou « en présentiel : adresse » | Opportunité → Type de RDV, Lien de connexion (visio), Adresse du RDV ; Personne → Téléphone |

---

## INTER_MAIL_1 · Lead entrant

**Quand :** dès que le lead arrive (site internet, mail, visite en centre). Puis passage automatique en « Contacté ».
**Objet :** {Formation} : les informations que vous avez demandées

> Bonjour {Civilité} {Nom},
>
> Merci pour votre intérêt pour la formation **{Formation}** ({Code formation}). Je suis {Conseiller}, {fonction} chez ESME Executive Education, et je serai votre interlocuteur tout au long de votre projet.
>
> **La formation en bref**
> - Durée : {Durée}
> - Format : en présentiel, en petit groupe de 12 personnes maximum
> - Lieux : Paris et Lyon
> - Tarif inter : {Prix inter} HT par participant
>
> **Les prochaines sessions**
> {Prochaines sessions}
>
> **Le financement**
> Cette formation peut être prise en charge par l'OPCO de votre entreprise. Je peux vous accompagner dans la demande, de la constitution du dossier jusqu'à l'accord.
>
> **La suite**
> Je vous propose un court échange de 15 minutes, par téléphone ou en visio, pour vérifier que la formation correspond bien à vos objectifs et à ceux de vos équipes.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> 👉 **Découvrir toutes nos formations dans votre domaine : {Lien catalogue}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTER_MAIL_2 · Relance lead entrant

**Quand :** 3 jours ouvrés après le mail 1, si l'opportunité est toujours en « Contacté ».
**Objet :** Avez-vous pu consulter le programme {Code formation} ?

> Bonjour {Civilité} {Nom},
>
> Je reviens vers vous suite à votre demande concernant la formation **{Formation}**.
>
> Avez-vous pu consulter le programme ? Nous pouvons en parler ensemble, notamment pour :
> - vérifier que le contenu correspond à votre besoin ;
> - choisir la session la plus adaptée ;
> - préparer la demande de prise en charge par votre OPCO.
>
> Les groupes étant limités à 12 personnes, les places partent parfois vite. Voici les prochaines sessions :
> {Prochaines sessions}
>
> 👉 **Choisir un créneau pour en parler : {Lien RDV}**
>
> **Vous préparez votre plan de développement des compétences ?**
> Notre simulateur vous aide à estimer vos besoins de formation et leur financement en quelques minutes : {Lien simulateur}
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_1_DE · Lead entrant particulier, demandeur d'emploi

**Quand :** dès que la demande arrive, si le contact est un particulier demandeur d'emploi (et a donné son accord). Puis passage automatique en « Contacté ».
**Objet :** {Formation} : votre demande et le financement par France Travail

> Bonjour {Civilité} {Nom},
>
> Merci pour votre intérêt pour la formation **{Formation}** ({Code formation}). Je suis {Conseiller}, {fonction} chez ESME Executive Education, et je vous accompagne dans votre projet.
>
> **La formation en bref**
> - Durée : {Durée}
> - Format : en présentiel, en petit groupe de 12 personnes maximum
> - Lieux : Paris et Lyon
>
> **Les prochaines sessions**
> {Prochaines sessions}
>
> **Bonne nouvelle : votre formation peut être financée**
> En tant que demandeur d'emploi, votre formation peut être prise en charge par **France Travail** (ex-Pôle emploi), sous conditions. Voici comment faire :
> - parlez de votre projet à votre conseiller France Travail ;
> - je vous envoie le devis et le programme à lui transmettre ;
> - la demande doit être acceptée **avant** le début de la formation : mieux vaut s'y prendre tôt.
>
> [si CPF] Vous pouvez aussi utiliser votre Compte personnel de formation (CPF), seul ou en complément.
>
> **La suite**
> Je vous propose un échange de 15 minutes, par téléphone ou en visio, pour faire le point sur votre projet et préparer votre dossier de financement ensemble.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> 👉 **Découvrir toutes nos formations : {Lien catalogue}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTER_MAIL_1_SAL · Lead entrant particulier, salarié

**Quand :** dès que la demande arrive, si le contact est un particulier salarié (et a donné son accord). Puis passage automatique en « Contacté ».
**Objet :** {Formation} : votre demande et son financement par votre entreprise

> Bonjour {Civilité} {Nom},
>
> Merci pour votre intérêt pour la formation **{Formation}** ({Code formation}). Je suis {Conseiller}, {fonction} chez ESME Executive Education, et je vous accompagne dans votre projet.
>
> **La formation en bref**
> - Durée : {Durée}
> - Format : en présentiel, en petit groupe de 12 personnes maximum
> - Lieux : Paris et Lyon
> - Tarif : {Prix inter} HT
>
> **Les prochaines sessions**
> {Prochaines sessions}
>
> **Votre formation peut être financée par votre entreprise**
> En tant que salarié(e), votre employeur peut prendre en charge votre formation dans le cadre de son plan de développement des compétences, avec l'aide de son OPCO. Pour en faire la demande :
> - parlez-en à votre manager ou à votre service RH ;
> - je peux vous préparer un devis et le programme à leur transmettre ;
> - si besoin, je peux échanger directement avec votre service RH.
>
> [si CPF] Vous pouvez aussi utiliser votre Compte personnel de formation (CPF), seul ou en complément.
>
> **La suite**
> Je vous propose un échange de 15 minutes, par téléphone ou en visio, pour faire le point sur votre projet et préparer la demande à votre employeur.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> 👉 **Découvrir toutes nos formations : {Lien catalogue}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTER_MAIL_1_AUT · Lead entrant particulier, autre situation

**Quand :** dès que la demande arrive, si le contact est un particulier indépendant, gérant, intérimaire ou autre (et a donné son accord). Puis passage automatique en « Contacté ».
**Objet :** {Formation} : votre demande et les solutions de financement

> Bonjour {Civilité} {Nom},
>
> Merci pour votre intérêt pour la formation **{Formation}** ({Code formation}). Je suis {Conseiller}, {fonction} chez ESME Executive Education, et je vous accompagne dans votre projet.
>
> **La formation en bref**
> - Durée : {Durée}
> - Format : en présentiel, en petit groupe de 12 personnes maximum
> - Lieux : Paris et Lyon
> - Tarif : {Prix inter} HT
>
> **Les prochaines sessions**
> {Prochaines sessions}
>
> **Des solutions de financement existent**
> Selon votre situation, votre formation peut être financée de différentes façons :
> - indépendant ou gérant : par le fonds d'assurance formation auquel vous cotisez ;
> - intérimaire : par les dispositifs de formation de l'intérim, via votre agence ;
> [si CPF] - dans tous les cas : par votre Compte personnel de formation (CPF).
>
> Je vous aide à trouver la solution adaptée et à monter votre dossier.
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> 👉 **Découvrir toutes nos formations : {Lien catalogue}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}

## INTER_MAIL_2_PART · Relance lead entrant particulier

**Quand :** 3 jours ouvrés après le mail 1-DE, 1-SAL ou 1-AUT, si l'opportunité est toujours en « Contacté ».
**Objet :** Votre projet de formation {Code formation} : où en êtes-vous ?

> Bonjour {Civilité} {Nom},
>
> Je reviens vers vous suite à votre demande concernant la formation **{Formation}**.
>
> Avez-vous pu consulter le programme ? Je peux vous aider à :
> - vérifier que la formation correspond à votre projet ;
> - choisir la session la plus adaptée ;
> - monter votre dossier de financement.
>
> Les groupes étant limités à 12 personnes, voici les prochaines sessions :
> {Prochaines sessions}
>
> 👉 **Choisir un créneau pour en parler : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_3 · Lead identifié (prospection à froid)

**Quand :** dès que le lead identifié est ajouté. Puis passage automatique en « Contacté ».
**Objet :** {Entreprise} : former vos équipes en {Domaine}

> Bonjour {Civilité} {Nom},
>
> En tant que {Poste} chez {Entreprise}, vous êtes peut-être confronté(e) à la question de la montée en compétences de vos équipes en {Domaine}.
>
> ESME Executive Education, le centre de formation continue de l'école d'ingénieurs ESME, propose des formations courtes, conçues pour des professionnels en poste. Celles-ci pourraient vous intéresser :
> {Formations proposées}
>
> 👉 **Découvrir toutes nos formations en {Domaine} : {Lien catalogue}**
>
> **Pourquoi nous ?**
> - des groupes de 12 personnes maximum, pour un apprentissage concret ;
> - des sessions à Paris et à Lyon, ou directement dans vos locaux (intra) ;
> - une prise en charge possible par votre OPCO ({OPCO}).
>
> Seriez-vous disponible pour un échange de 15 minutes, afin de voir si l'une de ces formations peut répondre à vos besoins ?
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Fonction}, ESME Executive Education
> {Tél. conseiller}
>
> Vous recevez ce message car votre fonction est en lien avec ce sujet. Si vous ne souhaitez plus recevoir nos messages, répondez simplement « STOP ».

## INTER_MAIL_4 · Relance prospection à froid

**Quand :** 5 jours ouvrés après le mail 3, sans réponse.
**Objet :** RE: {Entreprise} : faire monter vos équipes en compétences sur {Formation}

> Bonjour {Civilité} {Nom},
>
> Je me permets de revenir vers vous au sujet de nos formations en {Domaine}.
>
> Beaucoup d'entreprises choisissent d'abord d'inscrire un ou deux collaborateurs à une session inter, pour évaluer la formation, avant d'organiser une session dédiée à leurs équipes.
>
> **Vous préparez le plan de développement des compétences de {Entreprise} ?**
> Notre simulateur vous aide à estimer vos besoins de formation et leur financement en quelques minutes : {Lien simulateur}
>
> Si le sujet n'est pas prioritaire pour vous aujourd'hui, pouvez-vous me dire qui serait la bonne personne à contacter chez {Entreprise} ?
>
> 👉 **Choisir un créneau : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## INTER_MAIL_5 · Dernier message prospection à froid

**Quand :** 10 jours ouvrés après le mail 3, sans réponse.
**Objet :** Dernier message concernant nos formations en {Domaine}

> Bonjour {Civilité} {Nom},
>
> Je ne souhaite pas vous déranger davantage : c'est mon dernier message à ce sujet.
>
> Si la formation de vos équipes en {Domaine} devient un sujet chez {Entreprise}, je reste à votre disposition. Vous pouvez réserver un créneau quand vous le souhaitez : {Lien RDV}
>
> Et pour garder nos formations sous la main : {Lien catalogue}
>
> Je vous souhaite une très belle continuation.
>
> Bien cordialement,
> {Conseiller}
>
> Si vous ne souhaitez plus recevoir nos messages, répondez « STOP ».

## INTER_MAIL_6 · RDV planifié

**Quand :** passage à « RDV planifié ».
**Objet :** Confirmation de notre rendez-vous : {Formation}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre retour. Je vous confirme notre rendez-vous pour échanger sur la formation **{Formation}**.
>
> **Notre rendez-vous**
> - date : {Date RDV}
> - {Modalité RDV}
>
> En cas d'empêchement, prévenez-moi simplement par retour de mail.
>
> Pour que cet échange soit le plus utile possible, pouvez-vous réfléchir à ces quelques points ?
> - Combien de personnes seraient concernées, et sur quels postes ?
> - Quels sont les objectifs attendus à l'issue de la formation ?
> - À quelle période souhaitez-vous les former ?
> - Un financement par votre OPCO ({OPCO}) est-il envisagé ?
>
> À très bientôt,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_7 · Qualifié

**Quand :** passage à « Qualifié » (la session est choisie).
**Objet :** Votre session {Code formation} du {Date début} au {Date fin} à {Lieu}

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Voici le récapitulatif de la session qui correspond à votre besoin :
>
> **Votre session**
> - Formation : {Formation} ({Code formation})
> - Dates : du {Date début} au {Date fin} ({Créneau})
> - Lieu : {Lieu}
> - Nombre de participants : {Nb participants}
>
> **Les prochaines étapes**
> - Je vous envoie le devis sous 48 heures.
> - Si vous le souhaitez, je vous aide à préparer la demande de prise en charge auprès de votre OPCO.
> - La session est confirmée 15 jours ouvrés avant son début.
>
> Les groupes étant limités à 12 personnes, je vous conseille de valider rapidement pour réserver vos places.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_8 · Devis envoyé

**Quand :** passage à « Devis envoyé ».
**Objet :** Votre devis n° {Réf. devis} : {Formation}

> Bonjour {Civilité} {Nom},
>
> Comme convenu, vous trouverez ci-joint notre devis n° **{Réf. devis}**.
>
> **Récapitulatif**
> - Formation : {Formation} ({Durée})
> - Dates : du {Date début} au {Date fin} à {Lieu}
> - Participants : {Nb participants}
> - Montant : {Montant} HT
>
> **Financement**
> Cette formation peut être prise en charge par votre OPCO ({OPCO}). Je peux vous transmettre tous les documents nécessaires à la demande.
>
> **Pour valider**
> Il vous suffit de me retourner le devis signé. Vos places seront alors réservées.
>
> Je reste à votre disposition pour toute question.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_9 · Relance du devis

**Quand :** 5 jours ouvrés après le mail 8, si l'opportunité est toujours en « Devis envoyé ».
**Objet :** Votre devis n° {Réf. devis} : avez-vous des questions ?

> Bonjour {Civilité} {Nom},
>
> Je me permets de revenir vers vous au sujet du devis n° {Réf. devis} pour la formation **{Formation}** (session du {Date début} à {Lieu}).
>
> Avez-vous pu en prendre connaissance ? Si un point doit être ajusté (nombre de participants, dates, modalités), je peux vous envoyer une nouvelle version rapidement.
>
> Pour rappel, la session est confirmée 15 jours ouvrés avant son début et les places sont limitées à 12 personnes.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_10 · Financement en cours

**Quand :** passage à « Financement en cours ».
**Objet :** Votre demande de prise en charge {OPCO} : {Formation}

> Bonjour {Civilité} {Nom},
>
> Pour faciliter votre demande de prise en charge auprès de **{OPCO}**, voici les éléments dont vous aurez besoin :
> - le devis n° {Réf. devis} ;
> - le programme de la formation : {Lien programme} ;
> - les dates : du {Date début} au {Date fin} ;
> - la liste des participants.
>
> **Conseil** : déposez la demande le plus tôt possible. Certains OPCO demandent que le dossier soit déposé plusieurs semaines avant le début de la formation.
>
> Dès que vous recevez l'accord, transmettez-le-moi : je m'occupe de la suite avec {OPCO}.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_11 · Gagné

**Quand :** passage à « Gagné ».
**Objet :** Merci pour votre confiance : inscription à {Formation}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre confiance ! L'inscription de **{Nb participants} participant(s)** à la formation **{Formation}** est bien enregistrée.
>
> **Rappel de la session**
> - Dates : du {Date début} au {Date fin}
> - Lieu : {Lieu}
>
> **Ce dont j'ai besoin de votre part**
> Merci de m'envoyer, pour chaque participant : nom, prénom, poste et adresse mail.
>
> **La suite**
> La session sera confirmée au plus tard 15 jours ouvrés avant son début. Vous recevrez alors la convocation avec toutes les informations pratiques.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_12 · Session confirmée (J-15)

**Quand :** passage à « Session confirmée ».
**Objet :** Convocation : {Formation} du {Date début} au {Date fin}

> Bonjour {Civilité} {Nom},
>
> Nous avons le plaisir de vous confirmer la tenue de la session.
>
> **Informations pratiques**
> - Formation : {Formation}
> - Dates : du {Date début} au {Date fin} ({Créneau})
> - Lieu : {Lieu}, {Salle}
> - Formateur : {Formateur}
>
> Merci de transmettre ces informations aux participants. Chacun recevra également une convocation individuelle.
>
> En cas d'empêchement d'un participant, prévenez-moi au plus vite : un remplacement est possible.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_13 · Fin de formation

**Quand :** passage à « Fin de formation ».
**Objet :** Votre avis sur la formation {Formation}

> Bonjour {Civilité} {Nom},
>
> La formation **{Formation}** s'est terminée le {Date fin}. Merci à vous et aux participants pour votre confiance.
>
> **Votre avis compte**
> Pouvez-vous prendre 2 minutes pour répondre au questionnaire de satisfaction ? {Lien questionnaire}
>
> **Et après ?**
> Si d'autres collaborateurs sont intéressés, ou si vous souhaitez une session dédiée à vos équipes dans vos locaux, parlons-en avec plaisir.
>
> Pour préparer vos prochaines formations, notre simulateur de plan de développement des compétences vous aide à estimer vos besoins et leur financement : {Lien simulateur}
>
> Toutes nos formations dans votre domaine : {Lien catalogue}
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_14 · Perdu

**Quand :** passage à « Perdu ».
**Objet :** {Formation} : restons en contact

> Bonjour {Civilité} {Nom},
>
> Je comprends que le projet de formation **{Formation}** ne se fera pas pour le moment.
>
> Si votre besoin évolue, de nouvelles sessions ont lieu tout au long de l'année à Paris et à Lyon, et nous pouvons aussi organiser une session dans vos locaux. Je reste à votre disposition.
>
> Quand vous préparerez votre prochain plan de développement des compétences, notre simulateur pourra vous aider : {Lien simulateur}
>
> Toutes nos formations : {Lien catalogue}
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

---

# Versions pour les particuliers (mails 6 à 14)

Mêmes étapes que pour les entreprises, mais écrites pour une personne qui se forme elle-même : pas d'OPCO, pas d'« équipes ».

`{Financeur}` vaut :
- demandeur d'emploi : « France Travail » ;
- salarié : « votre employeur » ;
- indépendant, gérant, intérimaire, autre : « votre fonds de formation ».

## INTER_MAIL_6_PART · RDV planifié (particulier)

**Quand :** passage à « RDV planifié », si le contact est un particulier.
**Objet :** Confirmation de notre rendez-vous : votre projet {Code formation}

> Bonjour {Civilité} {Nom},
>
> Je vous confirme notre rendez-vous pour parler de votre projet de formation **{Formation}**.
>
> **Notre rendez-vous**
> - date : {Date RDV}
> - {Modalité RDV}
>
> En cas d'empêchement, prévenez-moi simplement par retour de mail.
>
> Pour que cet échange soit le plus utile possible, pouvez-vous réfléchir à ces quelques points ?
> - Quel est votre objectif : évoluer dans votre poste, changer de métier, retrouver un emploi ?
> - Quelles sont vos expériences dans ce domaine ?
> - Quelle session vous conviendrait le mieux ?
> - Avez-vous déjà parlé du financement avec {Financeur} ?
>
> À très bientôt,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_7_PART · Qualifié (particulier)

**Quand :** passage à « Qualifié », si le contact est un particulier.
**Objet :** Votre session {Code formation} du {Date début} au {Date fin} à {Lieu}

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Voici le récapitulatif de la session choisie :
>
> **Votre session**
> - Formation : {Formation} ({Code formation})
> - Dates : du {Date début} au {Date fin} ({Créneau})
> - Lieu : {Lieu}
>
> **Les prochaines étapes**
> - Je vous envoie le devis sous 48 heures.
> - Vous le transmettez à {Financeur} pour la demande de financement : je vous aide si besoin.
> - La session est confirmée 15 jours ouvrés avant son début.
>
> Les groupes étant limités à 12 personnes, je vous conseille de lancer la demande de financement rapidement.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_8_PART · Devis envoyé (particulier)

**Quand :** passage à « Devis envoyé », si le contact est un particulier.
**Objet :** Votre devis n° {Réf. devis} : {Formation}

> Bonjour {Civilité} {Nom},
>
> Comme convenu, vous trouverez ci-joint votre devis n° **{Réf. devis}**.
>
> **Récapitulatif**
> - Formation : {Formation} ({Durée})
> - Dates : du {Date début} au {Date fin} à {Lieu}
> - Montant : {Montant} HT
>
> **Pour le financement**
> Transmettez ce devis et le programme ({Lien programme}) à {Financeur}. La demande doit être acceptée **avant** le début de la formation.
>
> [si CPF] Si vous utilisez votre CPF, l'inscription se fait sur le site Mon Compte Formation : je vous indique la marche à suivre.
>
> Je reste à votre disposition pour toute question.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_9_PART · Relance du devis (particulier)

**Quand :** 5 jours ouvrés après le mail 8-PART, si l'opportunité est toujours en « Devis envoyé ».
**Objet :** Votre devis n° {Réf. devis} : où en est votre demande de financement ?

> Bonjour {Civilité} {Nom},
>
> Je reviens vers vous au sujet de votre devis n° {Réf. devis} pour la formation **{Formation}** (session du {Date début} à {Lieu}).
>
> Avez-vous pu le transmettre à {Financeur} ? Si vous avez besoin d'un document en plus, ou si les dates doivent changer, dites-le-moi : je vous envoie une nouvelle version rapidement.
>
> 👉 **Faire le point ensemble : {Lien RDV}**
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_10_DE · Financement en cours (demandeur d'emploi)

**Quand :** passage à « Financement en cours », si le contact est un particulier demandeur d'emploi.
**Objet :** Votre demande de financement France Travail : {Formation}

> Bonjour {Civilité} {Nom},
>
> Pour votre demande de financement auprès de **France Travail**, voici les éléments à donner à votre conseiller :
> - le devis n° {Réf. devis} ;
> - le programme de la formation : {Lien programme} ;
> - les dates : du {Date début} au {Date fin}.
>
> **Important** : la demande doit être validée par France Travail **avant** le premier jour de la formation. Pensez à prendre rendez-vous avec votre conseiller France Travail rapidement.
>
> Dès que vous avez une réponse, prévenez-moi : je m'occupe de la suite.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_10_SAL · Financement en cours (salarié)

**Quand :** passage à « Financement en cours », si le contact est un particulier salarié.
**Objet :** La demande de financement à votre employeur : {Formation}

> Bonjour {Civilité} {Nom},
>
> Pour faire votre demande de financement à votre employeur, voici ce qu'il faut transmettre à votre manager ou à votre service RH :
> - le devis n° {Réf. devis} ;
> - le programme de la formation : {Lien programme} ;
> - les dates : du {Date début} au {Date fin}, pendant lesquelles vous serez absent(e) de votre poste.
>
> **Conseil** : votre entreprise peut demander une prise en charge à son OPCO. Plus la demande est faite tôt, plus elle a de chances d'aboutir.
>
> Si votre service RH a des questions, je peux l'appeler directement : il suffit de me donner ses coordonnées.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_10_AUT · Financement en cours (autre situation)

**Quand :** passage à « Financement en cours », si le contact est un particulier indépendant, gérant, intérimaire ou autre.
**Objet :** Votre demande de financement : {Formation}

> Bonjour {Civilité} {Nom},
>
> Pour votre demande de financement auprès de {Financeur}, voici les éléments dont vous aurez besoin :
> - le devis n° {Réf. devis} ;
> - le programme de la formation : {Lien programme} ;
> - les dates : du {Date début} au {Date fin}.
>
> La demande doit être acceptée **avant** le début de la formation : mieux vaut la déposer dès maintenant.
>
> Si vous ne savez pas à quel organisme vous adresser, appelez-moi : nous trouverons ensemble.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_11_PART · Gagné (particulier)

**Quand :** passage à « Gagné », si le contact est un particulier.
**Objet :** Votre inscription à {Formation} est enregistrée

> Bonjour {Civilité} {Nom},
>
> Félicitations ! Votre inscription à la formation **{Formation}** est bien enregistrée.
>
> **Rappel de votre session**
> - Dates : du {Date début} au {Date fin}
> - Lieu : {Lieu}
>
> **La suite**
> La session sera confirmée au plus tard 15 jours ouvrés avant son début. Vous recevrez alors votre convocation avec toutes les informations pratiques : adresse, horaires, formateur.
>
> D'ici là, n'hésitez pas à me contacter pour toute question.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_12_PART · Convocation (particulier)

**Quand :** passage à « Session confirmée », si le contact est un particulier.
**Objet :** Votre convocation : {Formation} du {Date début} au {Date fin}

> Bonjour {Civilité} {Nom},
>
> Nous avons le plaisir de vous confirmer la tenue de votre session de formation.
>
> **Informations pratiques**
> - Formation : {Formation}
> - Dates : du {Date début} au {Date fin} ({Créneau})
> - Lieu : {Lieu}, {Salle}
> - Formateur : {Formateur}
>
> **À prévoir**
> - Une pièce d'identité le premier jour.
> - De quoi prendre des notes.
>
> En cas d'empêchement, prévenez-moi au plus vite.
>
> Nous vous souhaitons une excellente formation !
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_13_PART · Fin de formation (particulier)

**Quand :** passage à « Fin de formation », si le contact est un particulier.
**Objet :** Votre avis sur la formation {Formation}

> Bonjour {Civilité} {Nom},
>
> Votre formation **{Formation}** s'est terminée le {Date fin}. Bravo pour votre parcours !
>
> **Votre avis compte**
> Pouvez-vous prendre 2 minutes pour répondre au questionnaire de satisfaction ? {Lien questionnaire}
>
> **Et après ?**
> Si vous souhaitez continuer à vous former, découvrez nos autres formations : {Lien catalogue}
>
> Je reste à votre disposition pour la suite de votre projet.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

## INTER_MAIL_14_PART · Perdu (particulier)

**Quand :** passage à « Perdu », si le contact est un particulier.
**Objet :** Votre projet de formation : restons en contact

> Bonjour {Civilité} {Nom},
>
> Je comprends que votre projet de formation **{Formation}** ne se fera pas pour le moment.
>
> Si votre situation évolue, de nouvelles sessions ont lieu tout au long de l'année à Paris et à Lyon, et je vous accompagnerai avec plaisir, y compris pour trouver un financement.
>
> Toutes nos formations : {Lien catalogue}
>
> Je vous souhaite une très belle continuation.
>
> Bien cordialement,
> {Conseiller}
> {Tél. conseiller}

---

## Le mail « RDV planifié »

Avant de passer l'opportunité en « RDV planifié », le conseiller remplit sur l'opportunité :
- **Date et heure du RDV** ;
- **Type de RDV** : téléphone, visio ou présentiel ;
- selon le type : le **lien de connexion** (visio) ou l'**adresse** (présentiel). Pour le téléphone, le mail reprend le numéro du contact.

Si la date n'est pas remplie, le mail attend (il ne part pas sans date) et le conseiller reçoit la tâche « Renseigner la date du RDV ».

Quand le client réserve lui-même par Microsoft Bookings, Bookings envoie déjà sa propre confirmation avec le lien Teams : le conseiller peut recopier la date et le lien dans l'opportunité.

## Étapes sans mail

| Étape | Pourquoi |
|---|---|
| Contacté | Les mails 1 à 5 s'en occupent. |
| Entrée en formation | La convocation (mail 12) a déjà tout donné. |
| Facturé | La facture part de Queoval. |

## Prospection à froid : comment Twenty connaît le secteur ?

1. L'entreprise a un SIRET. Twenty récupère son code d'activité (NAF) auprès de l'État.
2. Il en déduit le domaine ESME : énergie, eau, BTP → Énergies & services ; industrie → Industrie ; informatique, télécoms → Numérique.
3. Le mail présente **3 formations de ce domaine**, choisies parmi celles qui ont une session prochainement, plus le lien du catalogue du domaine.
4. Si le conseiller a choisi une formation précise sur l'opportunité, c'est celle-là qui est présentée en premier.

Le domaine reste modifiable à la main dans la fiche entreprise.

## Quel catalogue pour quelle entreprise ?

Twenty choisit le lien du catalogue selon le domaine :
1. le domaine de la formation de l'opportunité, s'il y en a une ;
2. sinon, le « Domaine ESME visé » de l'entreprise ;
3. sinon, le catalogue général.

| Domaine | Paramètre à remplir |
|---|---|
| Énergies & services | LIEN_CATALOGUE_ENERGIES_SERVICES |
| Industrie | LIEN_CATALOGUE_INDUSTRIE |
| Numérique | LIEN_CATALOGUE_NUMERIQUE |
| Management de la transformation | LIEN_CATALOGUE_MANAGEMENT_TRANSFORMATION |
| Tous domaines | LIEN_CATALOGUE_GENERAL |

## Où mettre le simulateur ?

Il est placé là où le contact réfléchit à ses besoins, sans action urgente à faire :
- mail 2 (relance lead entrant) et mail 4 (relance à froid) : il apporte quelque chose d'utile au lieu d'une simple relance ;
- mail 13 (fin de formation) et mail 14 (perdu) : il aide à préparer la suite.

Il n'est **pas** dans les mails 1 et 3 : un premier mail doit avoir un seul objectif clair, prendre rendez-vous.

## Les lignes « [si CPF] »

Elles n'apparaissent que si la formation est cochée « Éligible CPF » dans Twenty. Sinon, elles sont retirées du mail.

## À compléter par vous

1. Pour chaque formation : le lien de sa page programme, ou son PDF (fiche Formation → « Lien du programme » ou « Fiche programme (PDF) »).
2. Les 5 liens de catalogue (tableau ci-dessus).
3. Dans chaque fiche conseiller : le lien Bookings, la fonction et le téléphone.
4. Le lien du simulateur de plan de développement des compétences.
5. Le lien du questionnaire de satisfaction (mail 13), dans Paramètres → LIEN_QUESTIONNAIRE_SATISFACTION.
