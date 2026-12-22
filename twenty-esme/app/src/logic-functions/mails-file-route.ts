// Passage immédiat de la file des mails (pour les essais), même traitement que le passage automatique.
import { defineLogicFunction } from 'twenty-sdk/define';

import { MAILS } from 'src/constants/universal-identifiers';
import { traiterFile } from 'src/lib/mails-crm';

export default defineLogicFunction({
  universalIdentifier: MAILS.lfFileRoute,
  name: 'mails-file-maintenant',
  description: 'Passe la file des mails automatiques tout de suite',
  timeoutSeconds: 120,
  // corps { "relances": true } : recalcule aussi les relances tout de suite
  handler: async (event: any) => traiterFile(event?.body?.relances === true),
  httpRouteTriggerSettings: { path: '/mails/traiter', httpMethod: 'POST', isAuthRequired: true },
});
