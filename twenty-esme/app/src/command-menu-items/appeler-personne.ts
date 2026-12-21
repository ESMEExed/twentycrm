import { defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { ZADARMA } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: ZADARMA.cmdAppelerPersonne,
  label: 'Appeler (Zadarma)',
  shortLabel: 'Appeler',
  isPinned: true,
  availabilityType: 'RECORD_SELECTION',
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
  frontComponentUniversalIdentifier: ZADARMA.frontAppeler,
});
