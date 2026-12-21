// Opportunité créée : nom automatique (codes formation – entreprise – participants – montant)
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { NOM_AFFAIRE } from 'src/constants/universal-identifiers';
import { renommerAffaire } from 'src/lib/nom-affaire';

const handler = async (event: DatabaseEventPayload<any>) => {
  return renommerAffaire(event.recordId);
};

export default defineLogicFunction({
  universalIdentifier: NOM_AFFAIRE.lfAffaireCreee,
  name: 'affaire-nom-creee',
  description: 'Opportunité créée : nom automatique (codes formation – entreprise – participants – montant)',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.created' },
});
