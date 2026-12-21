// Trace des 20 dernières demandes reçues par les fonctions du formulaire (diagnostic, sans données personnelles).
import { kv } from 'twenty-sdk/logic-function';

export const tracer = async (fonction: string, detail: Record<string, unknown>) => {
  try {
    const brut = (await kv.get('formulaire:trace')) as string | null;
    const liste: unknown[] = brut ? JSON.parse(brut) : [];
    liste.unshift({ le: new Date().toISOString(), fonction, ...detail });
    await kv.set('formulaire:trace', JSON.stringify(liste.slice(0, 20)));
  } catch {
    // la trace ne doit jamais bloquer le formulaire
  }
};

export const lireTrace = async () => {
  const brut = (await kv.get('formulaire:trace')) as string | null;
  return brut ? JSON.parse(brut) : [];
};
