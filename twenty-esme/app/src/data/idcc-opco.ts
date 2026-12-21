// Correspondance convention collective (IDCC, 4 chiffres) → OPCO.
// Source prévue : table officielle de France compétences, générée par
// twenty-esme/scripts/17_table_idcc_opco.py. Tant qu'elle est vide, l'OPCO reste « À vérifier ».
// Valeurs possibles : AKTO, CONSTRUCTYS, ATLAS, OPCO_2I, OPCO_EP, OPCOMMERCE, UNIFORMATION,
// AFDAS, OCAPIAT, OPCO_MOBILITES, OPCO_SANTE.
export const TABLE_IDCC_OPCO: Record<string, string> = {};
