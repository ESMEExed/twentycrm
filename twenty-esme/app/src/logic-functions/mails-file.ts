// Toutes les 5 minutes : envoie les mails en attente (et calcule les relances une fois par jour).
// Hors mode test, rien ne part en dehors des jours ouvrés et de la fenêtre ENVOI_FENETRE.
import { defineLogicFunction } from 'twenty-sdk/define';

import { MAILS } from 'src/constants/universal-identifiers';
import { traiterFile } from 'src/lib/mails-crm';

export default defineLogicFunction({
  universalIdentifier: MAILS.lfFile,
  name: 'mails-file',
  description: 'Envoie les mails automatiques en attente (contrôles RGPD et mode test)',
  timeoutSeconds: 120,
  handler: async () => traiterFile(),
  cronTriggerSettings: { pattern: '*/5 * * * *' },
});
