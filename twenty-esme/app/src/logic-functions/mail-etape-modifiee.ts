// Opportunité (Inter, Intra, POEI) qui change d'étape : le mail de la nouvelle étape est mis dans la file.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { PIPELINES_MAILS, etapeDe } from 'src/lib/mails';
import { envoyerMaintenant, mettreEnFile } from 'src/lib/mails-crm';

type Opp = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Opp>>) => {
  const { before, after } = event.properties;
  const opp: Opp = { ...after, id: event.recordId };
  const etape = etapeDe(opp);
  if (!etape || etape === etapeDe(before ?? {})) return { ignore: true };
  if (!PIPELINES_MAILS[opp.dispositif].etapes.includes(etape)) return { ignore: true };
  const id = await mettreEnFile(opp, etape);
  return { file: id, envoi: await envoyerMaintenant(id) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEtapeModifiee,
  name: 'mail-etape-modifiee',
  description: 'Met en file le mail automatique de la nouvelle étape (Inter, Intra, POEI)',
  timeoutSeconds: 60,
  handler,
  databaseEventTriggerSettings: {
    eventName: 'opportunity.updated',
    updatedFields: [...new Set(Object.values(PIPELINES_MAILS).map((p) => p.champ)), 'dispositif'],
  },
});
