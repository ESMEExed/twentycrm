// Ligne de formation modifiée : nom de l’opportunité recalculé
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { NOM_AFFAIRE } from 'src/constants/universal-identifiers';
import { renommerAffaire } from 'src/lib/nom-affaire';

const handler = async (event: DatabaseEventPayload<any>) => {
  const ids = new Set<string>([event.properties?.after?.affaireId, event.properties?.before?.affaireId].filter(Boolean));
  const r = [];
  for (const id of ids) r.push(await renommerAffaire(id));
  return r;
};

export default defineLogicFunction({
  universalIdentifier: NOM_AFFAIRE.lfLigneModifiee,
  name: 'ligne-formation-modifiee',
  description: 'Ligne de formation modifiée : nom de l’opportunité recalculé',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'ligneFormation.updated', updatedFields: ['formation', 'formationId', 'nbParticipants', 'affaire', 'affaireId', 'demandeSurMesure', 'prixHt'] },
});
