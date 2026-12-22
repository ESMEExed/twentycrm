// Nouvelle opportunité (Inter, Intra, POEI) créée directement à une étape qui envoie un mail
// (ex. « Lead entrant », « Offre d'emploi repérée ») : le mail est mis dans la file (voir mails-file).
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { PIPELINES_MAILS, etapeDe } from 'src/lib/mails';
import { envoyerMaintenant, mettreEnFile } from 'src/lib/mails-crm';

type Opp = Record<string, any>;

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Opp>>) => {
  const opp: Opp = { ...event.properties.after, id: event.recordId };
  const etape = etapeDe(opp);
  if (!etape || !PIPELINES_MAILS[opp.dispositif].etapes.includes(etape)) return { ignore: true };
  const id = await mettreEnFile(opp, etape);
  return { file: id, envoi: await envoyerMaintenant(id) };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEtapeCreee,
  name: 'mail-etape-creee',
  description: 'Met en file le premier mail automatique d’une opportunité créée',
  timeoutSeconds: 60,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.created' },
});
