// Bouton « Compléter depuis le SIRET » sur une fiche (ou une sélection) Entreprise.
import { CommandMenuItemAvailabilityType, defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { COMPLETER_ENTREPRISE } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: COMPLETER_ENTREPRISE.cmd,
  label: 'Compléter depuis le SIRET',
  shortLabel: 'Compléter (SIRET)',
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  frontComponentUniversalIdentifier: COMPLETER_ENTREPRISE.front,
});
