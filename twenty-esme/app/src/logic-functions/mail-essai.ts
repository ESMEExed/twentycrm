// Essai d'envoi : un mail TEST, uniquement vers une adresse de la liste blanche de test.
import { defineLogicFunction } from 'twenty-sdk/define';
import { emitEvent } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { lireParametres } from 'src/lib/crm';

const handler = async (event: any) => {
  const b = (event?.body ?? {}) as Record<string, string>;
  const p = await lireParametres();
  const blanche = String(p.get('LISTE_BLANCHE_TEST')?.valeur ?? '')
    .split(/[\s,;]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const dest = String(b.destinataire ?? '').trim().toLowerCase();
  if (!dest || !blanche.includes(dest)) {
    return { ok: false, message: `Adresse refusée : seules les adresses de LISTE_BLANCHE_TEST sont autorisées (${blanche.join(', ') || 'liste vide'}).` };
  }
  const envoiId = `essai-${Date.now()}`;
  const r = await emitEvent({
    eventUniversalIdentifier: MAILS.evenement,
    id: envoiId,
    properties: {
      envoiId,
      destinataire: dest,
      objet: `[TEST CRM] ${b.objet ?? 'Essai d’envoi'}`,
      corps: b.corps ?? '<p>Essai TEST.</p>',
      expediteurMembreId: b.expediteurMembreId,
    },
  });
  return { ok: true, ...r };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEssai,
  name: 'mail-essai',
  description: 'Envoi d’un mail TEST vers une adresse de la liste blanche (vérification du workflow)',
  timeoutSeconds: 15,
  handler,
  httpRouteTriggerSettings: { path: '/mails/essai', httpMethod: 'POST', isAuthRequired: true },
});
