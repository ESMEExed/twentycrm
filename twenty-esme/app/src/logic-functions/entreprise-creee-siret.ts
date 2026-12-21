// Entreprise créée avec un SIRET (bouton « + Nouveau », import…) : remplissage automatique.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';

import { COMPLETER_ENTREPRISE } from 'src/constants/universal-identifiers';
import { completerEntreprise } from 'src/lib/enrichissement';

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Record<string, any>>>) =>
  event.properties.after?.siret ? completerEntreprise(event.recordId) : { ok: true, message: 'Pas de SIRET.' };

export default defineLogicFunction({
  universalIdentifier: COMPLETER_ENTREPRISE.lfCreee,
  name: 'entreprise-creee-siret',
  description: 'Entreprise créée avec un SIRET : secteur, effectif, taille, OPCO et adresse remplis automatiquement',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'company.created' },
});
