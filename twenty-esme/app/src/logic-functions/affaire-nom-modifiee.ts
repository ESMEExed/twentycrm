// Opportunité modifiée (formation, entreprise, participants, montant) : nom recalculé
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { NOM_AFFAIRE } from 'src/constants/universal-identifiers';
import { renommerAffaire } from 'src/lib/nom-affaire';

const handler = async (event: DatabaseEventPayload<any>) => {
  return renommerAffaire(event.recordId);
};

export default defineLogicFunction({
  universalIdentifier: NOM_AFFAIRE.lfAffaireModifiee,
  name: 'affaire-nom-modifiee',
  description: 'Opportunité modifiée (formation, entreprise, participants, montant) : nom recalculé',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.updated', updatedFields: ['company', 'companyId', 'formation', 'formationId', 'nbParticipants', 'amount', 'surMesure'] },
});
