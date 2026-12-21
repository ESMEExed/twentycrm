// Réception des notifications Zadarma (fin d'appel, enregistrement prêt, transcription prête).
// Adresse à saisir dans Zadarma : voir README (section Téléphonie). Chaque notification
// d'appel doit porter une signature valide (en-tête « Signature »), sinon elle est refusée.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { RoutePayload } from 'twenty-sdk/logic-function';

import { enregistrerFinAppel, traiterEnregistrement, traiterTranscription } from 'src/lib/appels';
import { lireCorps, verifierNotification } from 'src/lib/zadarma';
import { ZADARMA } from 'src/constants/universal-identifiers';

const refus = (status: number, message: string) => ({ __twentyHttpResponse: true as const, status, body: { erreur: message } });

const handler = async (event: RoutePayload) => {
  const echo = event.queryStringParameters?.zd_echo;
  if (echo) return { __twentyHttpResponse: true as const, status: 200, body: echo, headers: { 'Content-Type': 'text/plain' } };

  const secret = process.env.ZADARMA_API_SECRET?.trim();
  if (!secret) return refus(503, 'Pont Zadarma non configuré');
  const corps = lireCorps(event as any);

  // La transcription n'a pas de signature documentée : on ne lit pas son contenu, on va
  // chercher le résultat auprès de l'API Zadarma, et seulement pour un enregistrement connu.
  if (corps.event === 'SPEECH_RECOGNITION') {
    if (!corps.call_id) return refus(400, 'call_id absent');
    return traiterTranscription(corps.call_id);
  }

  const signature = event.headers?.signature ?? event.headers?.Signature;
  const v = verifierNotification(corps, signature, secret);
  if (!v.ok) {
    console.warn(`[zadarma] notification refusée : ${v.raison}`);
    return refus(401, v.raison);
  }
  switch (corps.event) {
    case 'NOTIFY_END':
    case 'NOTIFY_OUT_END':
      return enregistrerFinAppel(corps);
    case 'NOTIFY_RECORD':
      return traiterEnregistrement(corps.call_id_with_rec);
    default:
      return { ok: true, ignore: corps.event };
  }
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfWebhook,
  name: 'zadarma-webhook',
  description: 'Notifications Zadarma : fin d’appel, enregistrement et transcription',
  timeoutSeconds: 60,
  handler,
  httpRouteTriggerSettings: {
    path: '/zadarma/webhook',
    httpMethod: 'POST',
    isAuthRequired: false,
    forwardedRequestHeaders: ['signature', 'content-type'],
  },
});
