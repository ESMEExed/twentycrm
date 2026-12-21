// Bouton « Appeler » (fiche Personne ou Affaire) : Zadarma fait d'abord sonner le poste du
// conseiller qui a cliqué, puis compose le numéro du contact (rappel « callback »).
// Bloqué si la personne est en « Ne plus contacter » ou si l'entreprise est en « Ne pas prospecter ».
import { defineLogicFunction } from 'twenty-sdk/define';
import type { LogicFunctionExecutionContext, RoutePayload } from 'twenty-sdk/logic-function';

import { memoriserAppelLance } from 'src/lib/appels';
import { findRecords, getRecord } from 'src/lib/crm';
import { appelApi, identifiants, numeroInternational } from 'src/lib/zadarma';
import { ZADARMA } from 'src/constants/universal-identifiers';

type Demande = { objet?: 'person' | 'opportunity'; id?: string };
const reponse = (ok: boolean, message: string) => ({ ok, message });

const handler = async (event: RoutePayload<Demande>, ctx: LogicFunctionExecutionContext) => {
  const { objet, id } = (event.body ?? {}) as Demande;
  if (!id || (objet !== 'person' && objet !== 'opportunity')) return reponse(false, 'Ouvrez une fiche Personne ou Affaire.');
  const cles = identifiants();
  if (!cles) return reponse(false, 'Téléphonie non configurée : renseignez les clés Zadarma dans les paramètres de l’application.');

  const membreId = ctx?.workspaceMemberId;
  const conseiller = membreId ? (await findRecords('conseillers', `and(deletedAt[is]:NULL,membreId[eq]:"${membreId}")`, 1))[0] : null;
  if (!conseiller?.posteZadarma) return reponse(false, 'Votre fiche Conseiller n’a pas de « Poste Zadarma » : renseignez-le d’abord.');

  const affaire = objet === 'opportunity' ? await getRecord('opportunities', id) : null;
  const personneId = objet === 'person' ? id : affaire?.pointOfContactId;
  if (!personneId) return reponse(false, 'Cette affaire n’a pas de contact principal.');
  const personne = await getRecord('people', personneId);
  if (!personne) return reponse(false, 'Contact introuvable.');
  if (personne.nePlusContacter) return reponse(false, 'Appel bloqué : ce contact est en « Ne plus contacter ».');
  const entrepriseId = personne.companyId ?? affaire?.companyId;
  const entreprise = entrepriseId ? await getRecord('companies', entrepriseId) : null;
  if (entreprise?.nePasProspecter) return reponse(false, `Appel bloqué : ${entreprise.name} est en « Ne pas prospecter ».`);

  const numero = numeroInternational(personne.phones?.primaryPhoneCallingCode, personne.phones?.primaryPhoneNumber);
  if (!numero) return reponse(false, 'Ce contact n’a pas de numéro de téléphone principal.');

  const r = await appelApi('GET', '/v1/request/callback/', { from: conseiller.posteZadarma, to: numero }, cles);
  if (r.status !== 'success') return reponse(false, `Zadarma a refusé l’appel : ${r.message ?? 'erreur inconnue'}`);

  await memoriserAppelLance(numero, { personId: personne.id, opportunityId: affaire?.id ?? null, membreId });
  return reponse(true, `Votre poste ${conseiller.posteZadarma} va sonner : décrochez, Zadarma appelle ensuite le contact.`);
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfAppeler,
  name: 'zadarma-appeler',
  description: 'Lance un appel Zadarma depuis une fiche (poste du conseiller → contact)',
  timeoutSeconds: 20,
  handler,
  httpRouteTriggerSettings: { path: '/zadarma/appeler', httpMethod: 'POST', isAuthRequired: true },
});
