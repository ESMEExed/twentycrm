// Nom automatique d'une opportunité (affaire) :
// « HT 300 + IA 300 – Thales – 8 participants – 12 000 € »
// = code(s) formation (toutes les lignes de formation, sinon la formation de l'affaire)
//   + entreprise + nombre de participants + montant. Les éléments inconnus sont omis.
import { findRecords, getRecord, updateRecord } from 'src/lib/crm';

type Rec = Record<string, any>;

export const formaterEuros = (amountMicros?: number | null): string | null => {
  if (amountMicros === null || amountMicros === undefined || !Number.isFinite(Number(amountMicros))) return null;
  const euros = Math.round(Number(amountMicros) / 1_000_000);
  if (!euros) return null;
  // espaces des milliers à la française (sans dépendre des données régionales du serveur)
  return `${String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')} €`;
};

export const construireNom = (p: { codes: string[]; entreprise?: string | null; participants?: number | null; amountMicros?: number | null }): string => {
  const codes = [...new Set(p.codes.map((c) => c.trim()).filter(Boolean))];
  const morceaux = [
    codes.join(' + '),
    (p.entreprise ?? '').trim(),
    p.participants ? `${p.participants} participant${p.participants > 1 ? 's' : ''}` : '',
    formaterEuros(p.amountMicros) ?? '',
  ].filter(Boolean);
  return morceaux.join(' – ');
};

const codeFormation = (f: Rec | null | undefined): string => String(f?.code || f?.name || '').trim();

// Recalcule le nom (et le total des participants si les lignes en ont) puis enregistre si ça change.
export const renommerAffaire = async (oppId: string): Promise<{ nom: string; modifie: boolean }> => {
  const opp = await getRecord('opportunities', oppId);
  if (!opp) return { nom: '', modifie: false };
  const lignes = await findRecords('lignesFormation', `and(deletedAt[is]:NULL,affaireId[eq]:"${oppId}")`, 50);

  const formations = new Map<string, Rec | null>();
  for (const id of [...lignes.map((l) => l.formationId), opp.formationId].filter(Boolean)) {
    if (!formations.has(id)) formations.set(id, await getRecord('formations', id));
  }
  const codes = lignes.length
    ? lignes.map((l) => (l.formationId ? codeFormation(formations.get(l.formationId)) : l.demandeSurMesure ? 'Sur-mesure' : ''))
    : [opp.formationId ? codeFormation(formations.get(opp.formationId)) : opp.surMesure ? 'Sur-mesure' : ''];

  const totalLignes = lignes.reduce((t, l) => t + (Number(l.nbParticipants) || 0), 0);
  const participants = totalLignes || Number(opp.nbParticipants) || null;
  const entreprise = opp.company?.name ?? (opp.companyId ? (await getRecord('companies', opp.companyId))?.name : null);

  const base = construireNom({ codes, entreprise, participants, amountMicros: opp.amount?.amountMicros });
  // Données fictives : le nom garde le marqueur « TEST ».
  const nom = base && opp.donneeTest && !/\bTEST\b/.test(base) ? `TEST – ${base}` : base;
  const maj: Rec = {};
  if (nom && nom !== opp.name) maj.name = nom;
  if (totalLignes && totalLignes !== opp.nbParticipants) maj.nbParticipants = totalLignes;
  if (Object.keys(maj).length) await updateRecord('opportunities', oppId, maj);

  // Nom des lignes : « HT 300 – 4 participants »
  for (const l of lignes) {
    const code = l.formationId ? codeFormation(formations.get(l.formationId)) : l.demandeSurMesure ? 'Sur-mesure' : '';
    const nomLigne = construireNom({ codes: [code], participants: Number(l.nbParticipants) || null, amountMicros: l.prixHt?.amountMicros });
    if (nomLigne && nomLigne !== l.name) await updateRecord('lignesFormation', l.id, { name: nomLigne });
  }
  return { nom, modifie: Boolean(maj.name) };
};
