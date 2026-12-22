// Brouillon de mail de suivi validé par le conseiller (statut passé à « À envoyer ») : il part tout de suite.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { envoyerMaintenant } from 'src/lib/mails-crm';

type Ligne = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Ligne>>) => {
  const { before, after } = event.properties;
  if (after?.statut !== 'A_ENVOYER' || before?.statut !== 'BROUILLON') return { ignore: true };
  return { envoi: await envoyerMaintenant(event.recordId) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfBrouillonValide,
  name: 'mail-brouillon-valide',
  description: 'Envoie tout de suite un brouillon de mail de suivi validé par le conseiller',
  timeoutSeconds: 60,
  handler,
  databaseEventTriggerSettings: { eventName: 'envoiMail.updated', updatedFields: ['statut'] },
});
