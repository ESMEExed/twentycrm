// Recalcule le nom d'une opportunité (rattrapage des opportunités existantes).
import { defineLogicFunction } from 'twenty-sdk/define';
import type { RoutePayload } from 'twenty-sdk/logic-function';

import { NOM_AFFAIRE } from 'src/constants/universal-identifiers';
import { renommerAffaire } from 'src/lib/nom-affaire';

export default defineLogicFunction({
  universalIdentifier: NOM_AFFAIRE.lfRoute,
  name: 'affaire-renommer',
  description: 'Recalcule le nom automatique d’une opportunité',
  timeoutSeconds: 30,
  handler: async (event: RoutePayload<{ id?: string }>) => {
    const id = (event.body as { id?: string } | undefined)?.id;
    return id ? { ok: true, ...(await renommerAffaire(id)) } : { ok: false, message: 'id manquant' };
  },
  httpRouteTriggerSettings: { path: '/affaires/renommer', httpMethod: 'POST', isAuthRequired: true },
});
