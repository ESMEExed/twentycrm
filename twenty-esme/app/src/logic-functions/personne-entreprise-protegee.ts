// Le workflow de Twenty « Create company when adding a new person » (laissé actif) crée une entreprise
// à partir du domaine du mail et y rattache le contact, MÊME si le contact avait déjà son entreprise.
// Cette garde remet l'entreprise d'origine dans ce seul cas : contact qui avait une entreprise,
// déplacé vers une entreprise que ce workflow vient de créer. Les autres changements ne sont pas touchés.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { LF_PERSONNE_ENTREPRISE_PROTEGEE } from 'src/constants/universal-identifiers';
import { getRecord, updateRecord } from 'src/lib/crm';

const NOM_WORKFLOW = 'Create company when adding a new person';

export const creeeParLeWorkflow = (c: any, maintenant = Date.now()): boolean =>
  c?.createdBy?.source === 'WORKFLOW' &&
  c?.createdBy?.name === NOM_WORKFLOW &&
  maintenant - new Date(c?.createdAt ?? 0).getTime() < 10 * 60_000;

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Record<string, any>>>) => {
  const avant = event.properties.before?.companyId;
  const apres = event.properties.after?.companyId;
  if (!avant || !apres || avant === apres) return { action: 'aucune' };
  const nouvelle = await getRecord('companies', apres);
  if (!creeeParLeWorkflow(nouvelle)) return { action: 'aucune' };
  await updateRecord('people', event.recordId, { companyId: avant });
  return { action: 'entreprise d’origine remise', personne: event.recordId };
};

export default defineLogicFunction({
  universalIdentifier: LF_PERSONNE_ENTREPRISE_PROTEGEE,
  name: 'personne-entreprise-protegee',
  description: 'Garde l’entreprise d’un contact face au workflow « Create company when adding a new person »',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'person.updated', updatedFields: ['company', 'companyId'] },
});
