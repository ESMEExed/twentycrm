// Nouvelle opportunité Inter créée directement en « Lead entrant » ou « Lead identifié » :
// le premier mail est mis dans la file (il part au prochain passage, voir mails-file).
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { DECLENCHEURS_ETAPE } from 'src/lib/mails';
import { mettreEnFile } from 'src/lib/mails-crm';

type Opp = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Opp>>) => {
  const opp: Opp = { ...event.properties.after, id: event.recordId };
  if (opp.dispositif !== 'INTER' || !(DECLENCHEURS_ETAPE as readonly string[]).includes(opp.etapeInter)) return { ignore: true };
  return { file: await mettreEnFile(opp, opp.etapeInter) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEtapeCreee,
  name: 'mail-etape-creee',
  description: 'Met en file le premier mail automatique d’une opportunité Inter créée',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.created' },
});
