// Bouton « Nouvelle entreprise » sur la liste Entreprises : SIRET puis contacts.
import { CommandMenuItemAvailabilityType, defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: FORMULAIRE_CONTACT.cmdEntreprisesListe,
  label: 'Nouvelle entreprise et ses contacts',
  shortLabel: 'Nouvelle entreprise',
  isPinned: true,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.company.universalIdentifier,
  frontComponentUniversalIdentifier: FORMULAIRE_CONTACT.front,
});
