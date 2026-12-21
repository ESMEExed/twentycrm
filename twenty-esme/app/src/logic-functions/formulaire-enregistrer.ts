// Formulaire « Nouveau contact » : contrôle, doublons, puis création de l'entreprise et de la personne.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { LogicFunctionExecutionContext, RoutePayload } from 'twenty-sdk/logic-function';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';
import { enregistrerContact, type SaisieContact } from 'src/lib/contact';
import { getRecord } from 'src/lib/crm';

const handler = async (event: RoutePayload<SaisieContact>, ctx: LogicFunctionExecutionContext) => {
  const saisie = (event.body ?? {}) as SaisieContact;
  if (!saisie.porteurAffairesId && ctx?.workspaceMemberId) saisie.porteurAffairesId = ctx.workspaceMemberId;
  const membre = ctx?.workspaceMemberId ? await getRecord('workspaceMembers', ctx.workspaceMemberId) : null;
  const auteur = membre ? `${membre.name?.firstName ?? ''} ${membre.name?.lastName ?? ''}`.trim() : null;
  return enregistrerContact(saisie, auteur);
};

export default defineLogicFunction({
  universalIdentifier: FORMULAIRE_CONTACT.lfEnregistrer,
  name: 'formulaire-enregistrer',
  description: 'Crée le contact (et son entreprise) saisi dans le formulaire « Nouveau contact »',
  timeoutSeconds: 30,
  handler,
  httpRouteTriggerSettings: { path: '/formulaires/contact', httpMethod: 'POST', isAuthRequired: true },
});
