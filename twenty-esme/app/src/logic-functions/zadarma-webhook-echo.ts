// Vérification d'adresse par Zadarma : un GET ?zd_echo=xxx doit renvoyer xxx.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { RoutePayload } from 'twenty-sdk/logic-function';

import { ZADARMA } from 'src/constants/universal-identifiers';

const handler = async (event: RoutePayload) => {
  const echo = event.queryStringParameters?.zd_echo ?? '';
  return { __twentyHttpResponse: true as const, status: 200, body: echo.slice(0, 200), headers: { 'Content-Type': 'text/plain' } };
};

export default defineLogicFunction({
  universalIdentifier: ZADARMA.lfWebhookEcho,
  name: 'zadarma-webhook-echo',
  description: 'Répond au test d’adresse de Zadarma (zd_echo)',
  timeoutSeconds: 5,
  handler,
  httpRouteTriggerSettings: { path: '/zadarma/webhook', httpMethod: 'GET', isAuthRequired: false },
});
