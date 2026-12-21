import { defineWorkflow } from 'twenty-sdk/define';

import { MAILS } from 'src/constants/universal-identifiers';

// Envoie les mails préparés par l'application (événement « Mail automatique prêt »)
// depuis la boîte mail connectée du conseiller qui porte l'opportunité.
export default defineWorkflow({
  universalIdentifier: MAILS.workflow,
  name: 'Envoi des mails automatiques',
  version: {
    trigger: {
      universalIdentifier: MAILS.trigger,
      name: 'Mail automatique prêt',
      type: 'APP_EVENT',
      settings: { eventUniversalIdentifier: MAILS.evenement },
      nextStepIds: [MAILS.envoi],
    },
    steps: [
      {
        universalIdentifier: MAILS.envoi,
        name: 'Envoyer le mail',
        type: 'SEND_EMAIL',
        input: {
          connectedAccountId: '{{trigger.properties.expediteurMembreId}}',
          recipients: { to: '{{trigger.properties.destinataire}}' },
          subject: '{{trigger.properties.objet}}',
          // Twenty attend un « document mail » : un bloc HTML qui reçoit le corps tel quel.
          body: JSON.stringify({
            type: 'doc',
            attrs: { schemaVersion: 1 },
            content: [
              {
                type: 'htmlDocument',
                attrs: { html: '{{trigger.properties.corps}}' },
              },
            ],
          }),
        },
        nextStepIds: [],
      },
    ],
  },
});
