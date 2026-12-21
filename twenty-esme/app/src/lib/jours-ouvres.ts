// Jours ouvrés, calendrier français (métropole) : lundi-vendredi hors jours fériés.
// Les dates sont manipulées en « date civile » (AAAA-MM-JJ, heure de Paris).

const pad = (n: number) => String(n).padStart(2, '0');

export const toIso = (d: Date): string =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

export const fromIso = (iso: string): Date => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const addDays = (d: Date, n: number): Date => new Date(d.getTime() + n * 86_400_000);

// Dimanche de Pâques (algorithme de Meeus/Jones/Butcher)
export const paques = (y: number): Date => {
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
};

export const joursFeries = (y: number): Set<string> => {
  const p = paques(y);
  return new Set([
    `${y}-01-01`, // Jour de l'an
    toIso(addDays(p, 1)), // Lundi de Pâques
    `${y}-05-01`, // Fête du travail
    `${y}-05-08`, // Victoire 1945
    toIso(addDays(p, 39)), // Ascension
    toIso(addDays(p, 50)), // Lundi de Pentecôte
    `${y}-07-14`, // Fête nationale
    `${y}-08-15`, // Assomption
    `${y}-11-01`, // Toussaint
    `${y}-11-11`, // Armistice
    `${y}-12-25`, // Noël
  ]);
};

// fermetures : dates AAAA-MM-JJ supplémentaires (fermetures de l'ESME, paramétrables)
export const estOuvre = (d: Date, fermetures: Set<string> = new Set()): boolean => {
  const wd = d.getUTCDay();
  if (wd === 0 || wd === 6) return false;
  const iso = toIso(d);
  return !joursFeries(d.getUTCFullYear()).has(iso) && !fermetures.has(iso);
};

// Ajoute (n > 0) ou retire (n < 0) n jours ouvrés à une date civile.
export const ajouterJoursOuvres = (iso: string, n: number, fermetures?: Set<string>): string => {
  let d = fromIso(iso);
  const step = n >= 0 ? 1 : -1;
  let reste = Math.abs(n);
  while (reste > 0) {
    d = addDays(d, step);
    if (estOuvre(d, fermetures)) reste -= 1;
  }
  return toIso(d);
};

// Nombre de jours ouvrés strictement après « depuis » et jusqu'à « jusqua » inclus.
export const joursOuvresEntre = (depuis: string, jusqua: string, fermetures?: Set<string>): number => {
  let d = fromIso(depuis);
  const fin = fromIso(jusqua);
  let n = 0;
  while (d < fin) {
    d = addDays(d, 1);
    if (estOuvre(d, fermetures)) n += 1;
  }
  return n;
};

// Date et heure civiles à Paris (gère l'heure d'été).
export const maintenantParis = (now: Date = new Date()): { iso: string; heure: number; minute: number } => {
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
  return {
    iso: `${get('year')}-${get('month')}-${get('day')}`,
    heure: Number(get('hour')),
    minute: Number(get('minute')),
  };
};
