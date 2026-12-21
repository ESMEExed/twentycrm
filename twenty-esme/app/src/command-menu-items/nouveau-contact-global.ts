// Commande Cmd+K « Nouveau contact », disponible partout.
import { CommandMenuItemAvailabilityType, defineCommandMenuItem } from 'twenty-sdk/define';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: FORMULAIRE_CONTACT.cmdGlobal,
  label: 'Nouveau contact (formulaire)',
  shortLabel: 'Nouveau contact',
  isPinned: false,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  frontComponentUniversalIdentifier: FORMULAIRE_CONTACT.front,
});
