// Vérifie la connexion à Zadarma sans passer d'appel : solde du compte et postes du standard.
import { defineLogicFunction } from 'twenty-sdk/define';

import { ZADARMA } from 'src/constants/universal-identifiers';
import { appelApi, identifiants } from 'src/lib/zadarma';

const handler = async () => {
  const cles = identifiants();
  if (!cles) return { ok: false, message: 'Clés Zadarma absentes' };
  const solde = await appelApi('GET', '/v1/info/balance/', {}, cles);
  if (solde.status !== 'success') return { ok: false, message: `Zadarma refuse les clés : ${solde.message ?? 'erreur inconnue'}` };
  const postes = await appelApi('GET', '/v1/pbx/internal/', {}, cles);
  const numeros = await appelApi('GET', '/v1/direct_numbers/', {}, cles);
  const enLigne: Record<string, string> = {};
  for (const n of postes.status === 'success' ? (postes.numbers ?? []) : []) {
    const st = await appelApi('GET', `/v1/pbx/internal/${n}/status/`, {}, cles);
    enLigne[String(n)] = st.status === 'success' ? (String(st.is_online) === 'true' ? 'en ligne' : 'hors ligne') : `inconnu (${st.message ?? 'erreur'})`;
  }
  return {
    ok: true,
    postesEnLigne: enLigne,
    numerosPublics:
      numeros.status === 'success'
        ? (numeros.info ?? []).map((n: any) => ({ numero: n.number, statut: n.status, renvoiVers: n.receive_calls ?? n.sip ?? null }))
        : `aucun (${numeros.message ?? 'non disponible'})`,
    solde: `${solde.balance} ${solde.currency}`,
    standard: postes.status === 'success' ? postes.pbx_id : null,
    postes: postes.status === 'success' ? postes.numbers : [],
    messagePostes: postes.status === 'success' ? undefined : postes.message,
  };
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfVerifier,
  name: 'zadarma-verifier',
  description: 'Vérifie les clés Zadarma (solde et postes), sans passer d’appel',
  timeoutSeconds: 20,
  handler,
  httpRouteTriggerSettings: { path: '/zadarma/verifier', httpMethod: 'GET', isAuthRequired: true },
});
