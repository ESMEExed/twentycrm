// Quand on choisit (ou change) la session ou la formation d'une affaire.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { verifierSessionAffaire } from 'src/lib/session-affaire';
import { LF_AFFAIRE_SESSION_MODIFIEE } from 'src/constants/universal-identifiers';

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Record<string, any>>>) =>
  verifierSessionAffaire({ ...event.properties.after, id: event.recordId });

export default defineLogicFunction({
  universalIdentifier: LF_AFFAIRE_SESSION_MODIFIEE,
  name: 'affaire-session-modifiee',
  description: 'Affaire : formation remplie depuis la session, alertes de cohérence',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: {
    eventName: 'opportunity.updated',
    updatedFields: ['session', 'sessionId', 'formation', 'formationId'],
  },
});
