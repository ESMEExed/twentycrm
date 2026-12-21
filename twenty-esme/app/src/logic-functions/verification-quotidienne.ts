// Vérification quotidienne, chaque jour ouvré à 8 h (heure de Paris) :
// - sessions à confirmer ou annuler (date limite J-15 ouvrés atteinte), avec alerte si
//   les inscrits sont sous le seuil d'ouverture de la formation ;
// - affaires facturées non payées depuis N jours → tâche de relance.
// Les relances de prospection (mails, appels) s'ajouteront ici avec les modèles de mails.
import { defineLogicFunction } from 'twenty-sdk/define';

import { creerTache, echeanceParis, fermetures, findRecords, getRecord, lireParametres, paramNombre } from 'src/lib/crm';
import { estOuvre, fromIso, maintenantParis } from 'src/lib/jours-ouvres';

export const verifier = async (forcer = false) => {
  const now = maintenantParis();
  const p = await lireParametres();
  const heure = paramNombre(p, 'HEURE_VERIFICATION_QUOTIDIENNE', 8);
  if (!forcer && now.heure !== heure) return { ignore: `il est ${now.heure} h à Paris` };
  if (!forcer && !estOuvre(fromIso(now.iso), fermetures(p))) return { ignore: 'jour non ouvré' };

  const bilan = { sessions: 0, paiements: 0 };

  // Sessions planifiées dont la date limite de confirmation est atteinte
  const sessions = await findRecords(
    'sessionsFormation',
    `and(statut[eq]:PLANIFIEE,dateLimiteConfirmation[lte]:${now.iso})`,
  );
  for (const s of sessions) {
    const formation = s.formationId ? await getRecord('formations', s.formationId) : null;
    const seuil = formation?.seuilOuvertureInter ?? paramNombre(p, 'SESSION_SEUIL_OUVERTURE_DEFAUT', 5);
    const inscrits = s.inscrits ?? 0;
    const sous = inscrits < seuil;
    const id = await creerTache({
      titre: `${sous ? '⚠️ ' : ''}Confirmer ou annuler la session : ${s.name ?? formation?.code ?? ''} (${inscrits} inscrits)`,
      corps:
        `Date limite de confirmation atteinte (début le ${String(s.dateDebut).slice(0, 10)}). ` +
        `Seuil d'ouverture : ${seuil} inscrits. ${sous ? 'Le seuil n\'est PAS atteint.' : 'Seuil atteint.'} ` +
        'Si la session est confirmée : passer le statut à « Confirmée » ; la convocation part de Queoval.',
      echeance: echeanceParis(now.iso, 12),
      cible: { plural: 'sessionsFormation', id: s.id },
      cleUnique: `confirmation:${s.id}`,
    });
    if (id) bilan.sessions += 1;
  }

  // Affaires facturées non payées
  const jours = paramNombre(p, 'RELANCE_PAIEMENT_JOURS', 30);
  const limite = new Date(Date.now() - jours * 86_400_000).toISOString().slice(0, 10);
  const impayees = await findRecords(
    'opportunities',
    `and(phaseGlobale[eq]:FACTURE,dateFacturation[lte]:${limite},datePaiement[is]:NULL)`,
  );
  for (const o of impayees) {
    const id = await creerTache({
      titre: `Relancer le paiement : ${o.name}`,
      corps: `Facturée le ${o.dateFacturation}, sans paiement enregistré après ${jours} jours.`,
      assigneeId: o.ownerId,
      echeance: echeanceParis(now.iso, 14),
      cible: { plural: 'opportunities', id: o.id },
      cleUnique: `paiement:${o.id}`,
    });
    if (id) bilan.paiements += 1;
  }
  return bilan;
};

export default defineLogicFunction({
  universalIdentifier: '0792df49-22bc-407d-8621-231cbd5d31f8',
  name: 'verification-quotidienne',
  description: 'Contrôles quotidiens (sessions J-15, paiements), jours ouvrés à 8 h Paris',
  timeoutSeconds: 120,
  handler: async (payload: { forcer?: boolean } = {}) => verifier(Boolean(payload?.forcer)),
  // Crons en UTC : 6 h et 7 h UTC couvrent 8 h à Paris été comme hiver ; le code ne garde que 8 h Paris.
  cronTriggerSettings: { pattern: '0 6,7 * * 1-5' },
});
