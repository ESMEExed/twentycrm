// Branche le standard Zadarma sur Twenty : adresse des notifications d'appel, notifications utiles
// et enregistrement des appels sur tous les postes (avec transcription automatique).
// Relançable sans risque : chaque réglage est simplement réappliqué.
import { defineLogicFunction } from 'twenty-sdk/define';

import { ZADARMA } from 'src/constants/universal-identifiers';
import { appelApi, identifiants } from 'src/lib/zadarma';

const handler = async () => {
  const cles = identifiants();
  if (!cles) return { ok: false, message: 'Clés Zadarma absentes' };
  const base = (process.env.TWENTY_FUNCTIONS_URL ?? '').replace(/\/$/, '');
  if (!base) return { ok: false, message: 'Adresse publique de Twenty inconnue' };
  const url = `${base}/zadarma/webhook`;

  const adresse = await appelApi('POST', '/v1/pbx/callinfo/url/', { url }, cles);
  const notifications = await appelApi(
    'POST',
    '/v1/pbx/callinfo/notifications/',
    { notify_start: 'true', notify_end: 'true', notify_out_start: 'true', notify_out_end: 'true', notify_answer: 'false', notify_internal: 'false' },
    cles,
  );
  const postes = await appelApi('GET', '/v1/pbx/internal/', {}, cles);
  const enregistrement: Record<string, string> = {};
  for (const n of postes.status === 'success' ? (postes.numbers ?? []) : []) {
    const r = await appelApi('PUT', '/v1/pbx/internal/recording/', { id: String(n), status: 'on_store', speech_recognition: 'all' }, cles);
    enregistrement[String(n)] = r.status === 'success' ? 'activé' : `refusé : ${r.message ?? 'erreur'}`;
  }
  const etat = await appelApi('GET', '/v1/pbx/callinfo/', {}, cles);
  return {
    ok: adresse.status === 'success' && notifications.status === 'success',
    adresseNotifications: adresse.status === 'success' ? url : `refusée : ${adresse.message ?? 'erreur'}`,
    notifications: notifications.status === 'success' ? notifications.notifications : `refusées : ${notifications.message ?? 'erreur'}`,
    enregistrement,
    etatZadarma: etat,
  };
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfConnecter,
  name: 'zadarma-connecter',
  description: 'Branche le standard Zadarma sur Twenty (notifications d’appels, enregistrement, transcription)',
  timeoutSeconds: 60,
  handler,
  httpRouteTriggerSettings: { path: '/zadarma/connecter', httpMethod: 'POST', isAuthRequired: true },
});
