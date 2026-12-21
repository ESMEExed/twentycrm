import { defineWorkflow, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { LF_RDV_PLANIFIE, WF_RDV } from 'src/constants/universal-identifiers';

// Bouton épinglé sur une affaire : « RDV planifié ».
export default defineWorkflow({
  universalIdentifier: WF_RDV.workflow,
  name: 'RDV planifié',
  version: {
    trigger: {
      universalIdentifier: WF_RDV.trigger,
      name: 'Bouton RDV planifié',
      type: 'MANUAL',
      settings: {
        availability: {
          type: 'SINGLE_RECORD',
          objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.opportunity.universalIdentifier,
        },
        icon: 'IconCalendarCheck',
        isPinned: true,
      },
      nextStepIds: [WF_RDV.step],
    },
    steps: [
      {
        universalIdentifier: WF_RDV.step,
        name: 'Passer en RDV planifié et préparer le RDV',
        type: 'LOGIC_FUNCTION',
        logicFunctionUniversalIdentifier: LF_RDV_PLANIFIE,
        input: { affaireId: '{{trigger.id}}' },
        nextStepIds: [],
      },
    ],
  },
});
