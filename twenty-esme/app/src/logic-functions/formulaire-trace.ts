// Diagnostic : dernières demandes reçues par les fonctions du formulaire « Nouveau contact ».
import { defineLogicFunction } from 'twenty-sdk/define';

import { LF_FORMULAIRE_TRACE } from 'src/constants/universal-identifiers';
import { lireTrace } from 'src/lib/trace';

export default defineLogicFunction({
  universalIdentifier: LF_FORMULAIRE_TRACE,
  name: 'formulaire-trace',
  description: 'Diagnostic : dernières demandes reçues par le formulaire',
  timeoutSeconds: 5,
  handler: async () => ({ ok: true, trace: await lireTrace() }),
  httpRouteTriggerSettings: { path: '/formulaires/trace', httpMethod: 'GET', isAuthRequired: true },
});
