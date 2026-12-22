// Lien suivi des mails automatiques : note le clic, puis renvoie vers la vraie page.
import { defineLogicFunction } from 'twenty-sdk/define';
import { Response, type RoutePayload, kv } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { type LienSuivi } from 'src/lib/clics';
import { lireParametres } from 'src/lib/crm';
import { enregistrerClic } from 'src/lib/mails-crm';

const SECOURS = 'https://www.esme.fr/';

const rediriger = (url: string) =>
  new Response(
    `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${url.replace(/"/g, '&quot;')}">` +
      `<title>Redirection</title></head><body><p><a href="${url.replace(/"/g, '&quot;')}">Ouvrir la page</a></p></body></html>`,
    { status: 302, headers: { location: url, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );

const handler = async (event: RoutePayload) => {
  const t = String(event.queryStringParameters?.t ?? '').replace(/[^a-f0-9]/gi, '');
  const lien = t ? await kv.get<LienSuivi>(`lien:${t}`) : null;
  if (!lien) return rediriger(SECOURS);
  try {
    await enregistrerClic(lien, await lireParametres());
  } catch {
    // Le contact doit toujours arriver sur la page, même si l'enregistrement échoue
  }
  return rediriger(lien.url);
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfClic,
  name: 'mail-clic',
  description: 'Lien suivi des mails automatiques : note le clic (lead chaud) puis redirige',
  timeoutSeconds: 20,
  handler,
  httpRouteTriggerSettings: { path: '/clic', httpMethod: 'GET', isAuthRequired: false },
});
