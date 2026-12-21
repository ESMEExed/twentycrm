// Calculs d'une session : date limite de confirmation (début − N jours ouvrés) et places restantes.
// Déclenché à la création et à la modification des dates ou des places.
import { defineLogicFunction } from 'twenty-sdk/define';
import type { DatabaseEventPayload } from 'twenty-sdk/logic-function';

import { fermetures, lireParametres, paramNombre, updateRecord } from 'src/lib/crm';
import { ajouterJoursOuvres } from 'src/lib/jours-ouvres';

export const calculerSession = async (s: Record<string, any>, id: string) => {
  const p = await lireParametres();
  const j = paramNombre(p, 'SESSION_CONFIRMATION_JOURS_OUVRES', 15);
  const maj: Record<string, unknown> = {};
  if (s.dateDebut) {
    const limite = ajouterJoursOuvres(String(s.dateDebut).slice(0, 10), -j, fermetures(p));
    if (limite !== String(s.dateLimiteConfirmation ?? '').slice(0, 10)) maj.dateLimiteConfirmation = limite;
  }
  const max = typeof s.placesMax === 'number' ? s.placesMax : 12;
  const restantes = Math.max(0, max - (s.inscrits ?? 0));
  if (restantes !== s.placesRestantes) maj.placesRestantes = restantes;
  if (Object.keys(maj).length) await updateRecord('sessionsFormation', id, maj);
  return maj;
};

const handler = async (event: DatabaseEventPayload<any>) => {
  const after = event.properties.after;
  const champs: string[] = event.properties.updatedFields ?? ['dateDebut'];
  if (!champs.some((c) => ['dateDebut', 'placesMax', 'inscrits'].includes(c))) return { ignore: true };
  return calculerSession(after, event.recordId);
};

export default defineLogicFunction({
  universalIdentifier: '6f76dd9a-a408-4a9a-9219-75d3786a7ea9',
  name: 'session-calculs',
  description: 'Date limite de confirmation (J-15 ouvrés) et places restantes',
  timeoutSeconds: 20,
  handler,
  databaseEventTriggerSettings: { eventName: 'sessionFormation.*' },
});
