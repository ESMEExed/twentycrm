// Filet de sécurité, toutes les 15 minutes : pour les enregistrements des 7 derniers jours
// encore « en traitement », récupère le lien, demande puis relit la transcription.
// Utile si une notification Zadarma s'est perdue.
import { defineLogicFunction } from 'twenty-sdk/define';

import { traiterEnregistrement, traiterTranscription } from 'src/lib/appels';
import { findRecords } from 'src/lib/crm';
import { identifiants } from 'src/lib/zadarma';
import { ZADARMA } from 'src/constants/universal-identifiers';

const handler = async () => {
  if (!identifiants()) return { ignore: 'clés Zadarma non renseignées' };
  const depuis = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const avant = new Date(Date.now() - 2 * 60_000).toISOString(); // laisser 2 min à Zadarma
  const recs = await findRecords(
    'callRecordings',
    `and(status[eq]:"PROCESSING",externalRecordingId[is]:NOT_NULL,createdAt[gte]:"${depuis}",createdAt[lte]:"${avant}",deletedAt[is]:NULL)`,
    20,
  );
  const bilan: Record<string, unknown>[] = [];
  for (const r of recs) {
    await traiterEnregistrement(r.externalRecordingId);
    bilan.push({ id: r.id, ...(await traiterTranscription(r.externalRecordingId)) });
  }
  return { traites: bilan.length, bilan };
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfSuivi,
  name: 'zadarma-suivi',
  description: 'Rattrape les enregistrements et transcriptions Zadarma en attente',
  timeoutSeconds: 120,
  handler,
  cronTriggerSettings: { pattern: '*/15 * * * *' },
});
