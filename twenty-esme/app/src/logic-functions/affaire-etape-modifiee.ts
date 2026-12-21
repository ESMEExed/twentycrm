// Quand l'étape d'un pipeline change :
// - Phase globale recalculée ;
// - Gagné → tâche « dossier dans Queoval » ;
// - Perdu sans motif → tâche « renseigner le motif » ; Perdu → tâche « nouveau contact à 3 mois » ;
// - Facturé → date de facturation renseignée si vide.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordUpdateEvent } from 'twenty-sdk/logic-function';

import { PIPELINES } from 'src/constants/pipelines';
import { creerTache, echeanceParis, etapeCourante, lireParametres, paramNombre, phaseDe, updateRecord } from 'src/lib/crm';
import { maintenantParis } from 'src/lib/jours-ouvres';

type Opp = Record<string, any>;
const CHAMPS_ETAPE = Object.values(PIPELINES).map((p) => p.champ);

const handler = async (event: DatabaseEventPayload<ObjectRecordUpdateEvent<Opp>>) => {
  const { before, after, updatedFields } = event.properties;
  const champs = updatedFields ?? [];
  if (!champs.some((c) => CHAMPS_ETAPE.includes(c) || c === 'dispositif' || c === 'motifPerte')) {
    return { ignore: true };
  }
  const etape = etapeCourante(after);
  const phase = phaseDe(after.dispositif, etape);
  const anciennePhase = after.phaseGlobale;
  const maj: Opp = {};
  if (phase && phase !== anciennePhase) maj.phaseGlobale = phase;

  const today = maintenantParis().iso;
  if (phase === 'FACTURE' && !after.dateFacturation) maj.dateFacturation = today;
  if (Object.keys(maj).length) await updateRecord('opportunities', event.recordId, maj);

  const cible = { plural: 'opportunities' as const, id: event.recordId };
  const devientPhase = (p: string) => phase === p && phaseDe(before.dispositif, etapeCourante(before)) !== p;

  if (devientPhase('GAGNE')) {
    await creerTache({
      titre: `Ouvrir le dossier dans Queoval : ${after.name}`,
      corps: 'Affaire gagnée : créer le dossier (convention / contrat) dans Queoval et reporter ici les références.',
      assigneeId: after.ownerId,
      echeance: echeanceParis(today, 17),
      cible,
      cleUnique: `queoval:${event.recordId}`,
    });
  }
  if (phase === 'PERDU' && !after.motifPerte) {
    await creerTache({
      titre: `Renseigner le motif de perte : ${after.name}`,
      corps: 'Le motif de perte est obligatoire (Prix, Financement refusé, Concurrent, Pas de besoin, Calendrier, Sans réponse, Autre).',
      assigneeId: after.ownerId,
      echeance: echeanceParis(today, 17),
      cible,
      cleUnique: `motif:${event.recordId}:${etape}`,
    });
  }
  if (devientPhase('PERDU')) {
    const p = await lireParametres();
    const mois = paramNombre(p, 'RECONTACT_APRES_PERTE_MOIS', 3);
    const d = new Date();
    d.setMonth(d.getMonth() + mois);
    await creerTache({
      titre: `Nouveau contact (${mois} mois après la perte) : ${after.name}`,
      assigneeId: after.ownerId,
      echeance: echeanceParis(d.toISOString().slice(0, 10), 10),
      cible,
      cleUnique: `recontact:${event.recordId}`,
    });
  }
  return { phase };
};

export default defineLogicFunction({
  universalIdentifier: '9bf25344-7d34-481b-bd4d-a3abf2f7c010',
  name: 'affaire-etape-modifiee',
  description: "Phase globale et tâches d'étape quand une affaire change d'étape",
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: {
    eventName: 'opportunity.updated',
    updatedFields: [...CHAMPS_ETAPE, 'dispositif', 'motifPerte'],
  },
});
