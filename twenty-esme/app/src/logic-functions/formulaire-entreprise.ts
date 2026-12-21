// Formulaire « Nouveau contact » : recherche d'entreprise par SIRET, ou par nom et ville.
// Indique aussi si l'entreprise est déjà dans le CRM (même SIRET).
import { defineLogicFunction } from 'twenty-sdk/define';
import type { RoutePayload } from 'twenty-sdk/logic-function';

import { FORMULAIRE_CONTACT } from 'src/constants/universal-identifiers';
import { findRecords } from 'src/lib/crm';
import { tracer } from 'src/lib/trace';
import { messageSiret, nettoyerSiret, rechercherEntreprises, type Recherche } from 'src/lib/entreprise';

const handler = async (event: RoutePayload<Recherche>) => {
  const demande = (event.body ?? {}) as Recherche;
  const siret = nettoyerSiret(demande.siret);
  if (siret) {
    const erreur = messageSiret(siret);
    if (erreur) return { ok: false, message: erreur };
  }
  const r = await rechercherEntreprises(demande);
  await tracer('entreprise', { parSiret: Boolean(siret), lettres: String(demande.nom ?? '').length, ok: r.ok, resultats: r.ok ? r.fiches.length : 0, message: r.ok ? '' : r.message });
  if (!r.ok) return r;

  // Entreprises déjà présentes dans le CRM, par SIRET
  const sirets = [...new Set([siret, ...r.fiches.map((f) => f.siret)].filter((s) => s.length === 14))];
  const existantes = sirets.length
    ? await findRecords('companies', `and(deletedAt[is]:NULL,siret[in]:[${sirets.map((s) => `"${s}"`).join(',')}])`, 20)
    : [];
  const parSiret = new Map(existantes.map((c) => [c.siret, { id: c.id, name: c.name, nePasProspecter: Boolean(c.nePasProspecter) }]));

  return {
    ok: true,
    // Recherche par SIRET d'une entreprise déjà dans le CRM, même si l'API ne la trouve plus
    existante: siret ? parSiret.get(siret) ?? null : null,
    fiches: r.fiches.map((f) => ({ ...f, existante: parSiret.get(f.siret) ?? null })),
    message: r.fiches.length ? '' : siret ? 'Aucune entreprise trouvée avec ce SIRET.' : 'Aucun établissement trouvé : essayez un autre nom ou le code postal.',
  };
};

export default defineLogicFunction({
  universalIdentifier: FORMULAIRE_CONTACT.lfEntreprise,
  name: 'formulaire-entreprise',
  description: 'Recherche une entreprise (SIRET ou nom + ville) dans l’API Recherche d’entreprises',
  timeoutSeconds: 20,
  handler,
  httpRouteTriggerSettings: { path: '/formulaires/entreprise', httpMethod: 'POST', isAuthRequired: true },
});
