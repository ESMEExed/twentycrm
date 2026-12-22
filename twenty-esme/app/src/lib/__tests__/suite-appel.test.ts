import { describe, expect, it, vi } from 'vitest';

vi.mock('twenty-sdk/logic-function', () => ({ ai: {}, kv: {} }));
vi.mock('src/lib/crm', () => ({}));

const { retirerDatesInventees } = await import('src/lib/suite-appel');

describe('Brouillon de mail de suivi', () => {
  it('retire une date ajoutée par l’IA', () => {
    expect(retirerDatesInventees('un devis d’ici vendredi 25 décembre.', 'je vous envoie un devis d’ici vendredi')).toBe('un devis d’ici vendredi.');
    expect(retirerDatesInventees('le mardi 1er juin 2027', 'rien')).toBe('le mardi');
    expect(retirerDatesInventees('un point la semaine prochaine, à partir du 28 décembre.', 'rien')).toBe('un point la semaine prochaine.');
  });
  it('garde une date dite pendant l’appel', () => {
    expect(retirerDatesInventees('le jeudi 7 janvier', 'on se voit le 7 janvier')).toBe('le jeudi 7 janvier');
  });
});
