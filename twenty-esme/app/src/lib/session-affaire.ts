// Cohérence Affaire ↔ Session ↔ Formation :
// - session choisie et formation vide → la formation est remplie avec celle de la session ;
// - session d'une autre formation → tâche d'alerte au conseiller ;
// - session annulée ou complète → tâche d'alerte.
import { creerTache, getRecord, updateRecord } from 'src/lib/crm';

export const verifierSessionAffaire = async (opp: Record<string, any>) => {
  if (!opp?.sessionId) return { ignore: 'pas de session' };
  const session = await getRecord('sessionsFormation', opp.sessionId);
  if (!session) return { ignore: 'session introuvable' };
  const cible = { plural: 'opportunities' as const, id: opp.id };

  if (!opp.formationId && session.formationId) {
    await updateRecord('opportunities', opp.id, { formationId: session.formationId });
  } else if (opp.formationId && session.formationId && opp.formationId !== session.formationId) {
    await creerTache({
      titre: `Vérifier la session : elle ne correspond pas à la formation de l'affaire « ${opp.name} »`,
      corps: `Session choisie : ${session.name}. Choisissez une session de la bonne formation, ou corrigez la formation.`,
      assigneeId: opp.ownerId,
      cible,
      cleUnique: `session-formation:${opp.id}:${session.id}:${opp.formationId}`,
    });
  }
  if (session.statut === 'ANNULEE') {
    await creerTache({
      titre: `Session annulée choisie sur « ${opp.name} »`,
      corps: `${session.name} est annulée : proposer une autre date au client.`,
      assigneeId: opp.ownerId,
      cible,
      cleUnique: `session-annulee:${opp.id}:${session.id}`,
    });
  } else if (typeof session.placesRestantes === 'number' && session.placesRestantes <= 0) {
    await creerTache({
      titre: `Session complète choisie sur « ${opp.name} »`,
      corps: `${session.name} n'a plus de place (12 maximum en inter).`,
      assigneeId: opp.ownerId,
      cible,
      cleUnique: `session-complete:${opp.id}:${session.id}`,
    });
  }
  return { ok: true };
};
