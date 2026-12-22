// Essai sans Zadarma : à partir d'une conversation écrite, fait le résumé IA, les tâches et le brouillon de mail de suivi
// comme après un vrai appel enregistré. Réservé aux utilisateurs connectés (démonstration, réglages).
import { defineLogicFunction } from 'twenty-sdk/define';
import { type RoutePayload, ai } from 'twenty-sdk/logic-function';

import { MAILS } from 'src/constants/universal-identifiers';
import { CONSIGNES_RESUME } from 'src/lib/appels';
import { api } from 'src/lib/crm';
import { suiteAppel } from 'src/lib/suite-appel';

type Demande = { personId?: string; oppId?: string; texte?: string };

const handler = async (event: RoutePayload<Demande>) => {
  const { personId, oppId, texte } = (event.body ?? {}) as Demande;
  if (!texte || (!personId && !oppId)) return { ok: false, message: 'texte et personId ou oppId sont obligatoires' };
  const ia = await ai.generate({ instructions: CONSIGNES_RESUME, input: texte });
  const resume = ia.success && ia.text ? ia.text : `_Résumé IA indisponible : ${ia.error ?? 'erreur inconnue'}_`;
  const note: any = await api.post('/rest/notes', {
    title: 'Appel (essai) – résumé IA',
    bodyV2: { markdown: `${resume}\n\n---\n**Transcription**\n\n${texte}` },
  });
  const noteId = (Object.values(note?.data ?? {})[0] as any)?.id;
  if (noteId && oppId) await api.post('/rest/noteTargets', { noteId, targetOpportunityId: oppId });
  if (noteId && personId) await api.post('/rest/noteTargets', { noteId, targetPersonId: personId });
  const suite = await suiteAppel({ enregistrementId: `essai-${Date.now()}`, callId: null, resume, texte, personId, oppId });
  return { ok: true, noteId, suite };
};

export default defineLogicFunction({
  universalIdentifier: MAILS.lfEssaiSuiteAppel,
  name: 'appel-essai-suite',
  description: 'Essai du résumé IA, des tâches et du brouillon de mail de suivi à partir d’une conversation écrite',
  timeoutSeconds: 120,
  handler,
  httpRouteTriggerSettings: { path: '/appels/essai-suite', httpMethod: 'POST', isAuthRequired: true },
});
