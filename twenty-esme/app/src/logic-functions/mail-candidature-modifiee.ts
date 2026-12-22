// Candidature POEI qui change de statut : le mail correspondant au candidat est mis dans la file.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { MAILS_CANDIDAT } from 'src/lib/mails';
import { mettreCandidatureEnFile } from 'src/lib/mails-crm';

type Rec = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Rec>>) => {
  const { before, after } = event.properties;
  const cand: Rec = { ...after, id: event.recordId };
  if (!cand.statut || cand.statut === before?.statut || !MAILS_CANDIDAT[cand.statut]) return { ignore: true };
  return { file: await mettreCandidatureEnFile(cand, cand.statut) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfCandidatureModifiee,
  name: 'mail-candidature-modifiee',
  description: 'Met en file le mail au candidat POEI quand le statut de sa candidature change',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'candidature.updated', updatedFields: ['statut'] },
});
