// Suivi des clics dans les mails automatiques et règle du « lead chaud ».
//
// À l'envoi, chaque lien du mail est remplacé par un lien court qui passe par Twenty (route publique /clic),
// note le clic puis renvoie vers la vraie page. Aucun pixel invisible : seules les actions réelles comptent.
//
// Règle du lead chaud (sur les 14 derniers jours, chaque lien ne compte qu'une fois) :
//   lien de prise de RDV 5 points · simulateur 3 · fiche programme 2 · catalogue 1 · autre lien 1
//   0–1 point : froid · 2–4 points : tiède · 5 points et plus : CHAUD → tâche « Lead chaud : appeler » au conseiller.
// Les clics dans les 2 minutes qui suivent l'envoi sont ignorés (robots de sécurité des messageries).
import { kv } from 'twenty-sdk/logic-function';

export type TypeLien = 'RDV' | 'SIMULATEUR' | 'PROGRAMME' | 'CATALOGUE' | 'VISIO' | 'QUESTIONNAIRE' | 'AUTRE';

export const POINTS: Record<TypeLien, number> = {
  RDV: 5,
  SIMULATEUR: 3,
  PROGRAMME: 2,
  CATALOGUE: 1,
  AUTRE: 1,
  VISIO: 0,
  QUESTIONNAIRE: 0,
};
export const LIBELLE_LIEN: Record<TypeLien, string> = {
  RDV: 'lien de prise de RDV',
  SIMULATEUR: 'simulateur',
  PROGRAMME: 'fiche programme',
  CATALOGUE: 'catalogue',
  VISIO: 'lien de visio',
  QUESTIONNAIRE: 'questionnaire',
  AUTRE: 'autre lien',
};
export const SEUIL_TIEDE = 2;
export const SEUIL_CHAUD = 5;
export const FENETRE_JOURS = 14;
export const DELAI_ROBOTS_MS = 2 * 60_000;

export type Clic = { date: string; type: TypeLien; url: string };
export type LienSuivi = { envoiId: string; oppId: string | null; url: string; type: TypeLien; envoyeLe: string };

export const temperature = (score: number): 'FROID' | 'TIEDE' | 'CHAUD' =>
  score >= SEUIL_CHAUD ? 'CHAUD' : score >= SEUIL_TIEDE ? 'TIEDE' : 'FROID';

// Score des 14 derniers jours : chaque lien (adresse) ne compte qu'une fois.
export const score = (clics: Clic[], maintenant = new Date()): number => {
  const depuis = maintenant.getTime() - FENETRE_JOURS * 86_400_000;
  const vus = new Map<string, number>();
  for (const c of clics) {
    if (new Date(c.date).getTime() < depuis) continue;
    vus.set(c.url, Math.max(vus.get(c.url) ?? 0, POINTS[c.type] ?? 0));
  }
  return [...vus.values()].reduce((a, b) => a + b, 0);
};

export const estRobot = (envoyeLe: string, maintenant = new Date()): boolean =>
  maintenant.getTime() - new Date(envoyeLe).getTime() < DELAI_ROBOTS_MS;

// Valeurs utiles pour reconnaître le type de chaque lien du mail
export type Reperes = Partial<Record<'rdv' | 'simulateur' | 'catalogue' | 'programmes' | 'questionnaire' | 'visio', string | null>>;

export const classerLien = (url: string, r: Reperes): TypeLien => {
  const dans = (texte?: string | null) => !!texte && texte.includes(url);
  if (r.visio && url === r.visio) return 'VISIO';
  if (dans(r.rdv) || /bookings|calendly|bookwithme/i.test(url)) return 'RDV';
  if (dans(r.simulateur)) return 'SIMULATEUR';
  if (dans(r.questionnaire)) return 'QUESTIONNAIRE';
  if (dans(r.programmes) || /\.pdf(\?|#|$)/i.test(url)) return 'PROGRAMME';
  if (dans(r.catalogue) || /catalogue/i.test(url)) return 'CATALOGUE';
  return 'AUTRE';
};

const jeton = () => crypto.randomUUID().replace(/-/g, '');

// Remplace chaque lien http(s) du mail par un lien suivi. Sans adresse publique, le mail garde ses liens.
export const suivreLiens = async (
  html: string,
  base: string | null,
  ctx: { envoiId: string; oppId: string | null; reperes: Reperes },
): Promise<string> => {
  if (!base) return html;
  const urls = [...new Set([...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];
  const envoyeLe = new Date().toISOString();
  let res = html;
  for (const brute of urls) {
    const url = brute.replace(/&amp;/g, '&');
    const t = jeton();
    const lienSuivi: LienSuivi = { envoiId: ctx.envoiId, oppId: ctx.oppId, url, type: classerLien(url, ctx.reperes), envoyeLe };
    await kv.set(`lien:${t}`, lienSuivi);
    res = res.split(`href="${brute}"`).join(`href="${base.replace(/\/$/, '')}/clic?t=${t}"`);
  }
  return res;
};
