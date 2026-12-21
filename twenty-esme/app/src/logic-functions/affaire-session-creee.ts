// Même contrôle quand l'affaire est créée avec une session déjà choisie.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';

import { verifierSessionAffaire } from 'src/lib/session-affaire';
import { LF_AFFAIRE_SESSION_CREEE } from 'src/constants/universal-identifiers';

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Record<string, any>>>) =>
  verifierSessionAffaire({ ...event.properties.after, id: event.recordId });

export default defineLogicFunction({
  universalIdentifier: LF_AFFAIRE_SESSION_CREEE,
  name: 'affaire-session-creee',
  description: 'Affaire créée avec une session : mêmes contrôles',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.created' },
});
