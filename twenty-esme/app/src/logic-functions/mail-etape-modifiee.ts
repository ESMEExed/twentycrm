// Opportunité Inter qui change d'étape : le mail de la nouvelle étape est mis dans la file.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { DECLENCHEURS_ETAPE } from 'src/lib/mails';
import { mettreEnFile } from 'src/lib/mails-crm';

type Opp = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Opp>>) => {
  const { before, after } = event.properties;
  const opp: Opp = { ...after, id: event.recordId };
  if (opp.dispositif !== 'INTER' || before?.etapeInter === after?.etapeInter) return { ignore: true };
  if (!(DECLENCHEURS_ETAPE as readonly string[]).includes(opp.etapeInter)) return { ignore: true };
  return { file: await mettreEnFile(opp, opp.etapeInter) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEtapeModifiee,
  name: 'mail-etape-modifiee',
  description: 'Met en file le mail automatique de la nouvelle étape Inter',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.updated', updatedFields: ['etapeInter', 'dispositif'] },
});
