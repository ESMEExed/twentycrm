// Accès au CRM depuis les fonctions : lecture/écriture REST, paramètres, tâches.
import { RestApiClient } from 'twenty-client-sdk/rest';
import { kv } from 'twenty-sdk/logic-function';

import { PIPELINES } from 'src/constants/pipelines';

// Les automatismes agissent avec les droits de l'application (pas ceux de la personne).
export const api = new RestApiClient({ runAs: 'application' });

type Rec = Record<string, any>;

const unwrap = (res: any, key: string): any => res?.data?.[key];

export const getRecord = async (plural: string, id: string): Promise<Rec | null> => {
  const res = await api.get(`/rest/${plural}/${id}`, { query: { depth: 1 } });
  const data = (res as any)?.data ?? {};
  return (Object.values(data)[0] as Rec) ?? null;
};

export const findRecords = async (plural: string, filter: string, limit = 200): Promise<Rec[]> => {
  const res = await api.get(`/rest/${plural}`, { query: { filter, limit, depth: 0 } });
  return unwrap(res, plural) ?? [];
};

export const updateRecord = async (plural: string, id: string, data: Rec): Promise<void> => {
  await api.patch(`/rest/${plural}/${id}`, data);
};

// ---------------------------------------------------------------- Paramètres
// Objet « Paramètres » : name = clé, valeurNombre / valeur.
export const lireParametres = async (): Promise<Map<string, Rec>> => {
  const rows = await findRecords('parametres', 'deletedAt[is]:NULL', 200);
  return new Map(rows.map((r) => [r.name, r]));
};

export const paramNombre = (p: Map<string, Rec>, cle: string, defaut: number): number => {
  const v = p.get(cle)?.valeurNombre;
  return typeof v === 'number' ? v : defaut;
};

// FERMETURES : liste de dates AAAA-MM-JJ séparées par des virgules ou des retours à la ligne
export const fermetures = (p: Map<string, Rec>): Set<string> =>
  new Set(
    String(p.get('FERMETURES')?.valeur ?? '')
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)),
  );

// ---------------------------------------------------------------- Pipelines
export const pipelineDe = (dispositif?: string | null) => (dispositif ? PIPELINES[dispositif] : undefined);

export const etapeCourante = (opp: Rec): string | undefined => {
  const p = pipelineDe(opp.dispositif);
  return p ? opp[p.champ] ?? undefined : undefined;
};

export const phaseDe = (dispositif: string | undefined, etape: string | undefined): string | undefined => {
  const p = pipelineDe(dispositif);
  return p?.etapes.find(([v]) => v === etape)?.[2];
};

// ---------------------------------------------------------------- Tâches
const TARGET_FIELD: Record<string, string> = {
  opportunities: 'targetOpportunityId',
  companies: 'targetCompanyId',
  people: 'targetPersonId',
  sessionsFormation: 'targetSessionFormationId',
};

export type NouvelleTache = {
  titre: string;
  corps?: string;
  echeance?: string; // ISO date-heure
  assigneeId?: string | null;
  cible?: { plural: keyof typeof TARGET_FIELD; id: string };
  // clé d'unicité : la même tâche n'est jamais créée deux fois
  cleUnique?: string;
};

export const creerTache = async (t: NouvelleTache): Promise<string | null> => {
  if (t.cleUnique) {
    const deja = await kv.get(`tache:${t.cleUnique}`);
    if (deja) return null;
  }
  const res: any = await api.post('/rest/tasks', {
    title: t.titre,
    status: 'TODO',
    ...(t.corps ? { bodyV2: { markdown: t.corps } } : {}),
    ...(t.echeance ? { dueAt: t.echeance } : {}),
    ...(t.assigneeId ? { assigneeId: t.assigneeId } : {}),
  });
  const taskId: string = res?.data?.createTask?.id ?? res?.data?.task?.id ?? (Object.values(res?.data ?? {})[0] as any)?.id;
  if (t.cible && taskId) {
    await api.post('/rest/taskTargets', { taskId, [TARGET_FIELD[t.cible.plural]]: t.cible.id });
  }
  if (t.cleUnique) await kv.set(`tache:${t.cleUnique}`, new Date().toISOString());
  return taskId ?? null;
};

// Échéance d'une tâche à une heure de Paris donnée (approximation : UTC+1 l'hiver, UTC+2 l'été).
export const echeanceParis = (iso: string, heure: number, minute = 0): string => {
  const d = new Date(`${iso}T${String(heure).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00Z`);
  const mois = d.getUTCMonth() + 1;
  const ete = mois > 3 && mois < 11; // approximation suffisante pour une échéance de tâche
  return new Date(d.getTime() - (ete ? 2 : 1) * 3_600_000).toISOString();
};
