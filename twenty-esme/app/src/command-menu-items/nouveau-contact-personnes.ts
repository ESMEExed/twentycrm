// Bouton « Nouveau contact » sur la liste Personnes.
import { CommandMenuItemAvailabilityType, defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: FORMULAIRE_CONTACT.cmdPersonnes,
  label: 'Nouveau contact (formulaire)',
  shortLabel: 'Nouveau contact',
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  frontComponentUniversalIdentifier: FORMULAIRE_CONTACT.front,
});
