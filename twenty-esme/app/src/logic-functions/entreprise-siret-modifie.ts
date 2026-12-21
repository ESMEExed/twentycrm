// SIRET saisi ou corrigé sur une fiche Entreprise : remplissage automatique des champs vides.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { COMPLETER_ENTREPRISE } from 'src/constants/universal-identifiers';
import { completerEntreprise } from 'src/lib/enrichissement';

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Record<string, any>>>) =>
  event.properties.after?.siret ? completerEntreprise(event.recordId) : { ok: true, message: 'SIRET vidé.' };

export default defineLogicFunction({
  universalIdentifier: COMPLETER_ENTREPRISE.lfSiretModifie,
  name: 'entreprise-siret-modifie',
  description: 'SIRET saisi sur une entreprise : secteur, effectif, taille, OPCO et adresse remplis automatiquement',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'company.updated', updatedFields: ['siret'] },
});
