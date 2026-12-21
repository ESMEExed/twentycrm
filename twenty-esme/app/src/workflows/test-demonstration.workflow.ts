import { defineWorkflow, STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-sdk/define';

import { WF_TEST } from 'src/constants/universal-identifiers';

// Workflow de démonstration : lancé à la main (Cmd+K), il crée une note
// « TEST ». Aucun mail, aucune donnée réelle touchée. À supprimer après validation.
export default defineWorkflow({
  universalIdentifier: WF_TEST.workflow,
  name: 'TEST – Workflow de démonstration',
  version: {
    trigger: {
      universalIdentifier: WF_TEST.trigger,
      name: 'Lancement manuel',
      type: 'MANUAL',
      settings: { availability: { type: 'GLOBAL' }, icon: 'IconFlask', isPinned: false },
      nextStepIds: [WF_TEST.createNote],
    },
    steps: [
      {
        universalIdentifier: WF_TEST.createNote,
        name: 'Créer une note TEST',
        type: 'CREATE_RECORD',
        input: {
          objectUniversalIdentifier: STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.note.universalIdentifier,
          objectRecord: { title: 'TEST – le workflow de démonstration fonctionne' },
        },
        nextStepIds: [],
      },
    ],
  },
});
