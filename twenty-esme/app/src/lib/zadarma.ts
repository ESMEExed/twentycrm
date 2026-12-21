// Pont Zadarma : signature des appels à l'API, vérification des notifications (webhooks),
// conversions de numéros et de dates. Aucune clé ici : elles sont lues dans les variables
// de l'application (Paramètres → Applications → ESME Executive Education), côté serveur.
//
// Références : https://zadarma.com/fr/support/api/ (authentification, webhooks NOTIFY_*).
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';

export const ZADARMA_API = 'https://api.zadarma.com';

type Primitive = string | number | boolean;

// Encodage identique à http_build_query (PHP, RFC 1738) utilisé par Zadarma.
export const encoderPhp = (s: string): string =>
  encodeURIComponent(s)
    .replace(/%20/g, '+')
    .replace(/!/g, '%21')
    .replace(/'/g, '%27')
    .replace(/\(/g, '%28')
    .replace(/\)/g, '%29')
    .replace(/\*/g, '%2A');

export const chaineParametres = (params: Record<string, Primitive | undefined | null>): string =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => [k, String(v)] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${encoderPhp(k)}=${encoderPhp(v)}`)
    .join('&');

// base64( hex( HMAC-SHA1(texte, secret) ) ), comme base64_encode(hash_hmac('sha1', …)) en PHP.
export const signer = (texte: string, secret: string): string =>
  Buffer.from(createHmac('sha1', secret).update(texte).digest('hex'), 'utf8').toString('base64');

export const enteteAutorisation = (
  methode: string,
  params: Record<string, Primitive | undefined | null>,
  cle: string,
  secret: string,
): string => {
  const p = chaineParametres(params);
  const md5 = createHash('md5').update(p).digest('hex');
  return `${cle}:${signer(methode + p + md5, secret)}`;
};

export type Identifiants = { cle: string; secret: string };

export const identifiants = (): Identifiants | null => {
  const cle = process.env.ZADARMA_API_KEY?.trim();
  const secret = process.env.ZADARMA_API_SECRET?.trim();
  return cle && secret ? { cle, secret } : null;
};

// Appel signé à l'API Zadarma. Renvoie le JSON (status: 'success' | 'error', …).
export const appelApi = async (
  verbe: 'GET' | 'POST' | 'PUT',
  methode: string,
  params: Record<string, Primitive | undefined | null>,
  id: Identifiants,
): Promise<Record<string, any>> => {
  const p = chaineParametres(params);
  const headers: Record<string, string> = { Authorization: enteteAutorisation(methode, params, id.cle, id.secret) };
  let url = `${ZADARMA_API}${methode}`;
  let body: string | undefined;
  if (verbe === 'GET') {
    if (p) url += `?${p}`;
  } else {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = p;
  }
  const res = await fetch(url, { method: verbe, headers, body });
  const texte = await res.text();
  try {
    return JSON.parse(texte);
  } catch {
    return { status: 'error', message: `Réponse Zadarma illisible (HTTP ${res.status})` };
  }
};

// ---------------------------------------------------------------- Notifications (webhooks)
// Champs signés par événement (documentation Zadarma, en-tête « Signature »).
const CHAMPS_SIGNES: Record<string, string[]> = {
  NOTIFY_START: ['caller_id', 'called_did', 'call_start'],
  NOTIFY_INTERNAL: ['caller_id', 'called_did', 'call_start'],
  NOTIFY_END: ['caller_id', 'called_did', 'call_start'],
  NOTIFY_IVR: ['caller_id', 'called_did', 'call_start'],
  NOTIFY_ANSWER: ['caller_id', 'destination', 'call_start'],
  NOTIFY_OUT_START: ['internal', 'destination', 'call_start'],
  NOTIFY_OUT_END: ['internal', 'destination', 'call_start'],
  NOTIFY_RECORD: ['pbx_call_id', 'call_id_with_rec'],
};

export type Verification = { ok: true } | { ok: false; raison: string };

// Vérification stricte : sans signature valide, la notification est refusée.
// SPEECH_RECOGNITION n'a pas de formule documentée : on ne lui fait pas confiance, elle ne sert
// que de signal, et la transcription est ensuite relue directement auprès de l'API Zadarma.
export const verifierNotification = (
  corps: Record<string, string>,
  signature: string | undefined,
  secret: string,
): Verification => {
  const champs = CHAMPS_SIGNES[corps.event ?? ''];
  if (!champs) return { ok: false, raison: `événement non signé : ${corps.event ?? '(aucun)'}` };
  if (!signature) return { ok: false, raison: 'en-tête Signature absent' };
  const attendu = Buffer.from(signer(champs.map((c) => corps[c] ?? '').join(''), secret), 'utf8');
  const recu = Buffer.from(signature.trim(), 'utf8');
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) {
    return { ok: false, raison: 'signature invalide' };
  }
  return { ok: true };
};

// Corps des notifications : formulaire urlencodé (ou déjà décodé par Twenty).
export const lireCorps = (event: { body?: unknown; rawBody?: string; isBase64Encoded?: boolean }): Record<string, string> => {
  const brut =
    typeof event.rawBody === 'string'
      ? event.rawBody
      : typeof event.body === 'string'
        ? event.isBase64Encoded
          ? Buffer.from(event.body, 'base64').toString('utf8')
          : event.body
        : null;
  if (brut !== null && brut.includes('=') && !brut.trim().startsWith('{')) {
    return Object.fromEntries(new URLSearchParams(brut).entries());
  }
  if (brut !== null && brut.trim().startsWith('{')) {
    try {
      return aplatir(JSON.parse(brut));
    } catch {
      return {};
    }
  }
  return event.body && typeof event.body === 'object' ? aplatir(event.body as Record<string, unknown>) : {};
};

const aplatir = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? v : v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)]),
  );

// ---------------------------------------------------------------- Numéros et dates
export const chiffres = (n?: string | null): string => (n ?? '').replace(/\D/g, '').replace(/^00/, '');

// Les 9 derniers chiffres identifient un numéro français quel que soit son format
// (06…, +33 6…, 0033 6…) : c'est ainsi que Twenty le stocke (sans le 0 initial).
export const cleNumero = (n?: string | null): string => chiffres(n).slice(-9);

// Format international pour l'API Zadarma (to=33639980001).
export const numeroInternational = (indicatif: string | null | undefined, national: string | null | undefined): string => {
  const ind = chiffres(indicatif) || '33';
  let nat = chiffres(national);
  if (!nat) return '';
  if (nat.startsWith(ind) && nat.length > 9) return nat;
  nat = nat.replace(/^0/, '');
  return `${ind}${nat}`;
};

export const STATUT_APPEL: Record<string, string> = {
  answered: 'ANSWERED',
  busy: 'BUSY',
  'no answer': 'NO_ANSWER',
  cancel: 'NO_ANSWER',
};
export const statutAppel = (disposition?: string): string => STATUT_APPEL[(disposition ?? '').toLowerCase()] ?? 'FAILED';

// call_start (« AAAA-MM-JJ hh:mm:ss ») est donné à l'heure du compte Zadarma, réglé sur Paris.
export const parisVersIso = (texte?: string | null): string | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(texte ?? '');
  if (!m) return null;
  const [, a, mo, j, h, mi, s] = m.map(Number);
  const naif = Date.UTC(a, mo - 1, j, h, mi, s);
  const decalage = (t: number) => {
    const p = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Paris', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }).formatToParts(new Date(t));
    const v = (type: string) => Number(p.find((x) => x.type === type)?.value);
    return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - t;
  };
  const t = naif - decalage(naif);
  return new Date(naif - decalage(t)).toISOString();
};

// Transcription Zadarma (return=phrases) → tours de parole lisibles.
export type Tour = { voix: number; texte: string };
export const toursDeParole = (reponse: Record<string, any>): Tour[] => {
  const brut = reponse?.phrases ?? reponse?.result?.phrases ?? [];
  const tours: Tour[] = [];
  for (const p of Array.isArray(brut) ? brut : []) {
    const texte = typeof p?.result === 'string' ? p.result.trim() : '';
    if (!texte) continue;
    const voix = typeof p?.channel === 'number' ? p.channel + 1 : 1;
    const dernier = tours[tours.length - 1];
    if (dernier && dernier.voix === voix) dernier.texte += ` ${texte}`;
    else tours.push({ voix, texte });
  }
  return tours;
};

export const transcriptionTexte = (tours: Tour[]): string => tours.map((t) => `Voix ${t.voix} : ${t.texte}`).join('\n\n');
