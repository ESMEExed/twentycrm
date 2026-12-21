import { defineApplicationRole, SystemPermissionFlag } from 'twenty-sdk/define';

import {
  APP_DISPLAY_NAME,
  DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplicationRole({
  universalIdentifier: DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
  label: `${APP_DISPLAY_NAME} default function role`,
  description: `${APP_DISPLAY_NAME} default function role`,
  recordsPermissions: {
    canReadAllRecords: true,
    canUpdateAllRecords: true,
    canSoftDeleteAllRecords: true,
    canDestroyAllRecords: false,
  },
  // Résumé IA des appels (crédits IA de l'espace Twenty) ; envoi des mails automatiques par workflow
  permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI, SystemPermissionFlag.SEND_EMAIL_TOOL],
  canBeAssignedToUsers: false,
  canBeAssignedToApiKeys: false,
});
