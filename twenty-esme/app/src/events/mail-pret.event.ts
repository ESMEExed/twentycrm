import { defineEvent } from 'twenty-sdk/define';

import { MAILS } from 'src/constants/universal-identifiers';

// Un mail automatique prêt à partir. Émis seulement par l'application, après tous les contrôles
// (Ne plus contacter, Ne pas prospecter, consentement, mode test) ; le workflow « Envoi des mails
// automatiques » l'envoie depuis la boîte mail du conseiller (expediteurMembreId).
export default defineEvent({
  universalIdentifier: MAILS.evenement,
  name: 'mailPret',
  label: 'Mail automatique prêt',
  description: "Mail préparé par l'application ESME, à envoyer depuis la boîte du conseiller",
  icon: 'IconMailForward',
  schema: {
    type: 'object',
    properties: {
      envoiId: { type: 'string', label: 'Clé de l’envoi (journal)' },
      destinataire: { type: 'string', label: 'Destinataire' },
      objet: { type: 'string', label: 'Objet' },
      corps: { type: 'string', label: 'Corps (HTML)' },
      expediteurMembreId: { type: 'string', format: 'uuid', label: 'Conseiller expéditeur (membre)' },
    },
    required: ['envoiId', 'destinataire', 'objet', 'corps', 'expediteurMembreId'],
  },
});
