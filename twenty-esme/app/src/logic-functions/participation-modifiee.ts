// Recompte les inscrits d'une session quand une participation change, puis alerte à 10/12 et à 12/12.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { creerTache, findRecords, getRecord, lireParametres, paramNombre, updateRecord } from 'src/lib/crm';

const STATUTS_COMPTES = ['INSCRIT', 'EN_FORMATION', 'TERMINE'];

const recompter = async (sessionId: string) => {
  const parts = await findRecords('participations', `sessionId[eq]:${sessionId}`);
  const inscrits = parts.filter((p) => STATUTS_COMPTES.includes(p.statut) && !p.deletedAt).length;
  const session = await getRecord('sessionsFormation', sessionId);
  if (!session) return;
  if (session.inscrits !== inscrits) await updateRecord('sessionsFormation', sessionId, { inscrits });
  const max = session.placesMax ?? 12;
  const p = await lireParametres();
  const seuil = paramNombre(p, 'SESSION_ALERTE_REMPLISSAGE', 10);
  if (inscrits >= max) {
    await creerTache({
      titre: `Session complète (${inscrits}/${max}) : ${session.name ?? ''}`,
      corps: 'Ne plus inscrire de participant sur cette session : proposer une autre date ou un intra.',
      cible: { plural: 'sessionsFormation', id: sessionId },
      cleUnique: `complet:${sessionId}`,
    });
  } else if (inscrits >= seuil) {
    await creerTache({
      titre: `Session presque complète (${inscrits}/${max}) : ${session.name ?? ''}`,
      cible: { plural: 'sessionsFormation', id: sessionId },
      cleUnique: `presque:${sessionId}`,
    });
  }
};

const handler = async (event: DatabaseEventPayload<any>) => {
  const ids = new Set<string>();
  for (const r of [event.properties.before, event.properties.after]) if (r?.sessionId) ids.add(r.sessionId);
  for (const id of ids) await recompter(id);
  return { sessions: [...ids] };
};

export default defineLogicFunction({
  universalIdentifier: 'dd4b443b-0dd6-49e6-98e9-0f0a0fade291',
  name: 'participation-modifiee',
  description: 'Recompte les inscrits et alerte sur le remplissage des sessions',
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'participation.*' },
});
