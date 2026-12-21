import { defineCommandMenuItem, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { ZADARMA } from 'src/constants/universal-identifiers';

export default defineCommandMenuItem({
  universalIdentifier: ZADARMA.cmdAppelerAffaire,
  label: 'Appeler (Zadarma)',
  shortLabel: 'Appeler',
  isPinned: true,
  availabilityType: 'RECORD_SELECTION',
  availabilityObjectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
  frontComponentUniversalIdentifier: ZADARMA.frontAppeler,
});
