// Bouton « RDV planifié » (en attendant la synchronisation de l'agenda Outlook) :
// passe l'affaire à l'étape RDV de son pipeline, met à jour la date du dernier contact
// et crée la tâche « Préparer le RDV ». Le brief IA sera ajouté avec les agents.
import { defineLogicFunction } from 'twenty-sdk/define';

import { creerTache, echeanceParis, findRecords, getRecord, pipelineDe, updateRecord } from 'src/lib/crm';
import { ajouterJoursOuvres, maintenantParis } from 'src/lib/jours-ouvres';

const ETAPE_RDV: Record<string, string> = {
  INTER: 'RDV_PLANIFIE',
  INTRA: 'RDV_DECOUVERTE',
  POEI: 'RDV_PLANIFIE',
  RECONVERSION_VAE: 'RDV_DIAGNOSTIC',
};

const handler = async (params: { affaireId: string }) => {
  const opp = await getRecord('opportunities', params.affaireId);
  if (!opp) throw new Error('Affaire introuvable');
  const pipeline = pipelineDe(opp.dispositif);
  const etape = ETAPE_RDV[opp.dispositif];
  const now = new Date().toISOString();
  const maj: Record<string, unknown> = { dateDernierContact: now };
  if (pipeline && etape) maj[pipeline.champ] = etape;
  await updateRecord('opportunities', opp.id, maj);
  if (opp.pointOfContactId) {
    await updateRecord('people', opp.pointOfContactId, { dateDernierContact: now });
  }
  // Une seule tâche par RDV : rien de nouveau si une tâche « Préparer le RDV » de cette affaire n'est pas terminée
  const titre = `Préparer le RDV : ${opp.name}`;
  const ouvertes = await findRecords('tasks', `and(title[eq]:"${titre.replace(/"/g, '\\"')}",status[neq]:DONE)`, 1);
  if (ouvertes.length) return { ok: true, etape: etape ?? null, tache: 'déjà créée' };
  const demain = ajouterJoursOuvres(maintenantParis().iso, 1);
  await creerTache({
    titre,
    corps:
      'Relire la fiche et l\'historique, identifier les besoins probables, les formations à proposer et le financement (OPCO). Le brief IA sera ajouté ici automatiquement.',
    assigneeId: opp.ownerId,
    echeance: echeanceParis(demain, 9),
    cible: { plural: 'opportunities', id: opp.id },
  });
  return { ok: true, etape: etape ?? null };
};

export default defineLogicFunction({
  universalIdentifier: '07157e41-e42c-424d-83f4-b7c4b1900b7e',
  name: 'rdv-planifie',
  description: 'Passe une affaire en RDV planifié et crée la tâche de préparation',
  timeoutSeconds: 20,
  handler,
  workflowActionTriggerSettings: {
    label: 'RDV planifié (ESME)',
    icon: 'IconCalendarCheck',
    inputSchema: [
      { type: 'object', properties: { affaireId: { type: 'string', label: 'Affaire (id)' } } },
    ] as any,
  },
});
