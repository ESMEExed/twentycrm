// Bouton « Compléter depuis le SIRET » (fiche Entreprise) et rattrapage des fiches existantes.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { RoutePayload } from 'twenty-sdk/logic-function';

import { COMPLETER_ENTREPRISE } from 'src/constants/universal-identifiers';
import { completerEntreprise } from 'src/lib/enrichissement';

const handler = async (event: RoutePayload<{ id?: string }>) => {
  const id = (event.body as { id?: string } | undefined)?.id;
  if (!id) return { ok: false, message: 'Ouvrez une fiche Entreprise.' };
  return completerEntreprise(id);
};

export default defineLogicFunction({
  universalIdentifier: COMPLETER_ENTREPRISE.lfRoute,
  name: 'entreprise-completer',
  description: 'Complète une fiche Entreprise à partir de son SIRET',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: { path: '/entreprises/completer', httpMethod: 'POST', isAuthRequired: true },
});
