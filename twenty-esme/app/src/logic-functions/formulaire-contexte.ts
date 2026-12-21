// Formulaire « Nouveau contact » : liste des porteurs d'affaires et personne connectée.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { LogicFunctionExecutionContext, RoutePayload } from 'twenty-sdk/logic-function';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';
import { findRecords } from 'src/lib/crm';
import { tracer } from 'src/lib/trace';

const handler = async (_event: RoutePayload, ctx: LogicFunctionExecutionContext) => {
  const membres = await findRecords('workspaceMembers', 'deletedAt[is]:NULL', 100);
  await tracer('ouverture', { membre: Boolean(ctx?.workspaceMemberId) });
  return {
    ok: true,
    moi: ctx?.workspaceMemberId ?? null,
    membres: membres
      .map((m) => ({ id: m.id as string, nom: `${m.name?.firstName ?? ''} ${m.name?.lastName ?? ''}`.trim() || (m.userEmail as string) || 'Sans nom' }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr')),
  };
};

export default defineLogicFunction({
  universalIdentifier: FORMULAIRE_CONTACT.lfContexte,
  name: 'formulaire-contexte',
  description: 'Porteurs d’affaires possibles et personne connectée',
  timeoutSeconds: 10,
  handler,
  httpRouteTriggerSettings: { path: '/formulaires/contexte', httpMethod: 'GET', isAuthRequired: true },
});
