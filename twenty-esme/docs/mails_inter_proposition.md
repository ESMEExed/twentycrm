# Pipeline Inter : proposition de mails par étape

> **Statut : PROPOSITION à relire et corriger.** Rien n'est installé ni envoyé.
> Les textes ci-dessous sont des brouillons : modifiez-les librement.

## Comment ça marchera (une fois validé)

- Quand une opportunité Inter passe à une étape, Twenty prépare le mail de cette étape.
- **Mode conseillé : brouillon.** Le mail est préparé dans la boîte du conseiller (le « porteur » de l'opportunité). Le conseiller relit, puis clique sur Envoyer.
- **Aucun mail ne part si :**
  - le contact est marqué « Ne plus contacter » ;
  - l'entreprise est marquée « Ne pas prospecter » ;
  - le contact est un particulier sans consentement (case cochée + date) ;
  - le contact n'a pas d'adresse mail.
- **Pendant les tests**, les mails ne partent que vers les adresses marquées « TEST », depuis la boîte Gmail de test.

## Champs de personnalisation

Écrivez-les entre accolades dans le texte. Twenty les remplace par la valeur de la fiche.

| Dans le mail | Ce que ça affiche | Où Twenty le prend |
|---|---|---|
| `{Civilité}` | Madame / Monsieur | Personne → Civilité |
| `{Prénom}` | Prénom du contact | Personne → Nom |
| `{Nom}` | Nom du contact | Personne → Nom |
| `{Entreprise}` | Raison sociale | Entreprise → Nom |
| `{OPCO}` | OPCO de l'entreprise | Entreprise → OPCO de rattachement |
| `{Formation}` | Titre de la formation | Opportunité → Formation → Nom |
| `{Code formation}` | Ex. HT 300 | Formation → Code |
| `{Durée}` | Ex. 3 jours (21 h) | Formation → Durée (jours) et Durée (heures) |
| `{Prix inter}` | Prix affiché par personne | Formation → Prix inter affiché |
| `{Date début}` | Ex. lundi 31 mai 2027 | Session → Date de début |
| `{Date fin}` | Ex. jeudi 3 juin 2027 | Session → Date de fin |
| `{Lieu}` | Paris ou Lyon | Session → Lieu |
| `{Salle}` | Adresse / salle | Session → Salle |
| `{Créneau}` | Journée / matin / après-midi | Session → Créneau |
| `{Formateur}` | Nom du formateur | Session → Formateur |
| `{Nb participants}` | Ex. 3 | Opportunité → Participants prévus |
| `{Montant}` | Ex. 4 500 € | Opportunité → Montant |
| `{Réf. devis}` | Numéro Queoval | Opportunité → Réf. devis Queoval |
| `{Conseiller}` | Prénom Nom du porteur | Opportunité → Porteur (Owner) |
| `{Tél. conseiller}` | Téléphone du conseiller | Fiche conseiller |

**Formule d'appel automatique :** « Bonjour {Civilité} {Nom}, » (si la civilité est vide : « Bonjour {Prénom} {Nom}, »).

---

## INTER_MAIL_1 · Lead entrant / identifié

**Quand :** dès que l'opportunité est créée à l'étape « Lead ».
**Objet :** Votre demande d'information : {Formation}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre intérêt pour la formation **{Formation}** ({Code formation}) d'ESME Executive Education.
>
> Je suis {Conseiller}, votre interlocuteur. Je vous appelle dans les prochains jours pour mieux comprendre votre besoin. Vous pouvez aussi me joindre directement au {Tél. conseiller}.
>
> Bien cordialement,
> {Conseiller}
> ESME Executive Education

## INTER_MAIL_2 · Contacté

**Quand :** passage à « Contacté » (après un premier échange).
**Objet :** Suite à notre échange : {Formation}

> Bonjour {Civilité} {Nom},
>
> Merci pour notre échange. Comme convenu, vous trouverez en pièce jointe le programme de la formation **{Formation}** ({Durée}).
>
> Les prochaines sessions inter ont lieu à Paris et à Lyon, en petits groupes de 12 personnes maximum.
>
> Je reste à votre disposition pour fixer un rendez-vous et en parler plus en détail.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_3 · RDV planifié

**Quand :** passage à « RDV planifié ».
**Objet :** Confirmation de notre rendez-vous

> Bonjour {Civilité} {Nom},
>
> Je vous confirme notre rendez-vous pour échanger sur la formation **{Formation}**. Vous recevez en parallèle l'invitation dans votre agenda.
>
> Pour bien le préparer, pouvez-vous me dire :
> - combien de personnes seraient concernées ;
> - à quelle période vous souhaitez les former ;
> - si un financement par votre OPCO est envisagé.
>
> À très bientôt,
> {Conseiller}

## INTER_MAIL_4 · Qualifié

**Quand :** passage à « Qualifié » (la session est choisie).
**Objet :** {Formation} : session du {Date début} au {Date fin} à {Lieu}

> Bonjour {Civilité} {Nom},
>
> Suite à nos échanges, voici la session qui correspond à votre besoin :
>
> - **Formation :** {Formation} ({Code formation})
> - **Dates :** du {Date début} au {Date fin} ({Créneau})
> - **Lieu :** {Lieu}
> - **Nombre de participants :** {Nb participants}
>
> Je vous envoie le devis très prochainement. Les places étant limitées à 12 personnes par session, je vous conseille de valider rapidement.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_5 · Devis envoyé (Queoval)

**Quand :** passage à « Devis envoyé ».
**Objet :** Votre devis {Réf. devis} : {Formation}

> Bonjour {Civilité} {Nom},
>
> Vous trouverez ci-joint notre devis n° {Réf. devis} pour la formation **{Formation}** :
>
> - du {Date début} au {Date fin} à {Lieu}
> - {Nb participants} participant(s)
> - montant : {Montant} HT
>
> Cette formation peut être prise en charge par votre OPCO ({OPCO}). Je peux vous accompagner dans la demande.
>
> Pour valider, il suffit de me retourner le devis signé.
>
> Bien cordialement,
> {Conseiller}

**Relance proposée (INTER_MAIL_5B) :** 5 jours ouvrés après, si l'étape n'a pas changé.
**Objet :** Relance : votre devis {Réf. devis}

> Bonjour {Civilité} {Nom},
>
> Je me permets de revenir vers vous au sujet du devis n° {Réf. devis} pour la formation **{Formation}** (session du {Date début}).
>
> Avez-vous pu en prendre connaissance ? Je reste disponible pour répondre à vos questions.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_6 · Financement en cours

**Quand :** passage à « Financement en cours ».
**Objet :** Prise en charge OPCO : {Formation}

> Bonjour {Civilité} {Nom},
>
> Pour la demande de prise en charge auprès de {OPCO}, vous aurez besoin :
> - du devis n° {Réf. devis} ;
> - du programme de la formation ;
> - des dates : du {Date début} au {Date fin}.
>
> Pensez à déposer la demande le plus tôt possible : certains OPCO demandent un délai avant le début de la formation.
>
> N'hésitez pas à m'appeler si besoin.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_7 · Gagné

**Quand :** passage à « Gagné ».
**Objet :** Merci pour votre confiance : {Formation}

> Bonjour {Civilité} {Nom},
>
> Merci pour votre confiance. L'inscription de {Nb participants} participant(s) à la formation **{Formation}** du {Date début} au {Date fin} à {Lieu} est bien enregistrée.
>
> La session sera confirmée au plus tard 15 jours ouvrés avant son début. Vous recevrez alors la convocation avec toutes les informations pratiques.
>
> Pouvez-vous m'envoyer les noms, prénoms et adresses mail des participants ?
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_8 · Session confirmée (J-15)

**Quand :** passage à « Session confirmée ».
**Objet :** Convocation : {Formation} du {Date début} au {Date fin}

> Bonjour {Civilité} {Nom},
>
> Nous avons le plaisir de vous confirmer la tenue de la session :
>
> - **Formation :** {Formation}
> - **Dates :** du {Date début} au {Date fin} ({Créneau})
> - **Lieu :** {Lieu}, {Salle}
> - **Formateur :** {Formateur}
>
> Merci de transmettre ces informations aux participants. Une convocation individuelle leur sera envoyée.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_9 · Fin de formation

**Quand :** passage à « Fin de formation ».
**Objet :** Votre avis sur la formation {Formation}

> Bonjour {Civilité} {Nom},
>
> La formation **{Formation}** s'est terminée le {Date fin}. Merci à vous et aux participants.
>
> Votre avis nous aide à nous améliorer : pouvez-vous prendre 2 minutes pour répondre au questionnaire de satisfaction ? [lien à ajouter]
>
> Je reste à votre disposition pour vos prochains projets de formation.
>
> Bien cordialement,
> {Conseiller}

## INTER_MAIL_10 · Perdu

**Quand :** passage à « Perdu ».
**Objet :** {Formation} : restons en contact

> Bonjour {Civilité} {Nom},
>
> Je comprends que le projet de formation **{Formation}** ne se fera pas pour le moment.
>
> Si votre besoin évolue, de nouvelles sessions ont lieu régulièrement à Paris et à Lyon. Je reste à votre disposition.
>
> Bien cordialement,
> {Conseiller}

---

## Étapes sans mail (proposé)

| Étape | Pourquoi pas de mail |
|---|---|
| Entrée en formation | La convocation (mail 8) a déjà tout donné. |
| Facturé | La facture part de Queoval. |

## À décider par vous

1. Garder, modifier ou supprimer chaque mail.
2. Mode : **brouillon à relire** (conseillé) ou **envoi automatique**.
3. Garder la relance du devis (5 jours ouvrés) ?
4. Ajouter le lien du questionnaire de satisfaction (mail 9).
