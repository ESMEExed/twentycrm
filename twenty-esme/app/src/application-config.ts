import { defineApplication } from 'twenty-sdk/define';

import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
  ZADARMA,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,
  // Clés et réglages saisis dans Twenty (Paramètres → Applications → ESME Executive Education),
  // jamais dans le code. Les clés secrètes ne sont lisibles que par les fonctions serveur.
  applicationVariables: {
    ZADARMA_API_KEY: {
      universalIdentifier: ZADARMA.varCleApi,
      label: 'Zadarma : clé API (Key)',
      description: 'my.zadarma.com → Paramètres → Intégrations et API → Clés API',
      isSecret: true,
    },
    ZADARMA_API_SECRET: {
      universalIdentifier: ZADARMA.varSecretApi,
      label: 'Zadarma : clé secrète (Secret)',
      description: 'Sert aussi à vérifier la signature des notifications Zadarma',
      isSecret: true,
    },
    ZADARMA_DEMANDER_TRANSCRIPTION: {
      universalIdentifier: ZADARMA.varTranscription,
      label: 'Zadarma : demander la transcription des appels enregistrés',
      description: 'La transcription est facturée par Zadarma à la minute',
      type: 'BOOLEAN',
      value: true,
    },
    ZADARMA_LANGUE: {
      universalIdentifier: ZADARMA.varLangue,
      label: 'Zadarma : langue de transcription',
      description: 'Laisser vide : langue réglée dans le compte Zadarma (recommandé).',
      type: 'TEXT',
      value: '',
    },
  },
});
