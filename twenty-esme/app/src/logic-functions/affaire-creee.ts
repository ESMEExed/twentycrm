// À la création d'une affaire :
// 1. tourniquet : attribue un conseiller si aucun n'est renseigné ;
// 2. première étape du pipeline + phase globale ;
// 3. entreprise : « Ne pas prospecter » → alerte ; déjà prise en charge par un autre conseiller → alerte ;
//    pas encore prise en charge → le conseiller de l'affaire devient responsable du compte.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload, ObjectRecordCreateEvent } from 'twenty-sdk/logic-function';
import { kv } from 'twenty-sdk/logic-function';

import { creerTache, findRecords, getRecord, pipelineDe, updateRecord } from 'src/lib/crm';

type Opp = Record<string, any>;

const prochainConseiller = async (): Promise<string | null> => {
  const conseillers = (await findRecords('conseillers', 'actifTourniquet[eq]:true'))
    .filter((c) => c.membreId)
    .sort((a, b) => (a.ordreTourniquet ?? 99) - (b.ordreTourniquet ?? 99));
  if (conseillers.length === 0) return null;
  const dernier = await kv.get<string>('tourniquet:dernierConseillerId');
  const idx = conseillers.findIndex((c) => c.id === dernier);
  const suivant = conseillers[(idx + 1) % conseillers.length];
  await kv.set('tourniquet:dernierConseillerId', suivant.id);
  await updateRecord('conseillers', suivant.id, { derniereAttribution: new Date().toISOString() });
  return suivant.membreId as string;
};

const nomMembre = async (id: string): Promise<string> => {
  const m = await getRecord('workspaceMembers', id);
  return m ? `${m.name?.firstName ?? ''} ${m.name?.lastName ?? ''}`.trim() : 'un collègue';
};

const handler = async (event: DatabaseEventPayload<ObjectRecordCreateEvent<Opp>>) => {
  const opp = event.properties.after;
  const maj: Opp = {};

  let ownerId: string | null = opp.ownerId ?? null;
  if (!ownerId) {
    ownerId = await prochainConseiller();
    if (ownerId) maj.ownerId = ownerId;
  }

  const pipeline = pipelineDe(opp.dispositif);
  if (pipeline && !opp[pipeline.champ]) {
    maj[pipeline.champ] = pipeline.etapes[0][0];
    maj.phaseGlobale = pipeline.etapes[0][2];
  }
  if (Object.keys(maj).length) await updateRecord('opportunities', event.recordId, maj);

  if (opp.companyId) {
    const company = await getRecord('companies', opp.companyId);
    if (company?.nePasProspecter) {
      await creerTache({
        titre: `⚠️ ${company.name} : entreprise « Ne pas prospecter »`,
        corps: `L'affaire « ${opp.name} » concerne une entreprise marquée « Ne pas prospecter ». Aucune séquence automatique ne partira. Vérifiez avant tout contact.`,
        assigneeId: ownerId,
        cible: { plural: 'opportunities', id: event.recordId },
        cleUnique: `npp:${event.recordId}`,
      });
    }
    if (company?.accountOwnerId && ownerId && company.accountOwnerId !== ownerId) {
      const collegue = await nomMembre(company.accountOwnerId);
      await creerTache({
        titre: `⚠️ ${company.name} est déjà suivie par ${collegue}`,
        corps: `L'affaire « ${opp.name} » a été créée sur une entreprise déjà prise en charge par ${collegue}. Rapprochez-vous de ${collegue} avant tout contact.`,
        assigneeId: ownerId,
        cible: { plural: 'opportunities', id: event.recordId },
        cleUnique: `doublon-compte:${event.recordId}`,
      });
    } else if (company && !company.accountOwnerId && ownerId) {
      await updateRecord('companies', company.id, { accountOwnerId: ownerId });
    }
  }
  return { ok: true, attribueA: ownerId };
};

export default defineLogicFunction({
  universalIdentifier: 'f9a7e97a-942b-4665-81af-4a4f6b880f2f',
  name: 'affaire-creee',
  description: "Tourniquet, première étape et contrôles d'entreprise à la création d'une affaire",
  timeoutSeconds: 30,
  handler,
  databaseEventTriggerSettings: { eventName: 'opportunity.created' },
});
