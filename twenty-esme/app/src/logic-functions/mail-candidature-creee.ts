// Nouvelle candidature POEI : le mail « candidature reçue » (ou celui de son statut) est mis dans la file.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { MAILS_CANDIDAT } from 'src/lib/mails';
import { mettreCandidatureEnFile } from 'src/lib/mails-crm';

type Rec = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Rec>>) => {
  const cand: Rec = { ...event.properties.after, id: event.recordId };
  const statut = cand.statut ?? 'A_QUALIFIER';
  if (!MAILS_CANDIDAT[statut]) return { ignore: true };
  return { file: await mettreCandidatureEnFile(cand, statut) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfCandidatureCreee,
  name: 'mail-candidature-creee',
  description: 'Met en file le mail au candidat POEI quand sa candidature est créée',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'candidature.created' },
});
