// Bouton « Ajouter des contacts » sur une fiche Entreprise.
import { CommandMenuItemAvailabilityType, defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: FORMULAIRE_CONTACT.cmdEntrepriseFiche,
  label: 'Ajouter des contacts à cette entreprise',
  shortLabel: 'Ajouter des contacts',
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  frontComponentUniversalIdentifier: FORMULAIRE_CONTACT.front,
});
