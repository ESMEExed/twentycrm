import { describe, expect, it } from 'vitest';

import { type Clic, classerLien, estRobot, score, temperature } from 'src/lib/clics';

const now = new Date('2027-01-10T10:00:00Z');
const il = (jours: number) => new Date(now.getTime() - jours * 86_400_000).toISOString();

describe('Lead chaud', () => {
  it('reconnaît les liens', () => {
    const r = { rdv: '⟦https://outlook.office.com/book/x|réserver⟧', catalogue: '⟦https://esmeexed.github.io/Catalogue_Inter_2027/|catalogue⟧', visio: 'https://teams.microsoft.com/l/abc' };
    expect(classerLien('https://outlook.office.com/book/x', r)).toBe('RDV');
    expect(classerLien('https://bookings.cloud.microsoft/bookwithme/user/1', {})).toBe('RDV');
    expect(classerLien('https://esmeexed.github.io/Catalogue_Inter_2027/', r)).toBe('CATALOGUE');
    expect(classerLien('https://esmeexed.github.io/fiches/HT300.pdf', r)).toBe('PROGRAMME');
    expect(classerLien('https://teams.microsoft.com/l/abc', r)).toBe('VISIO');
    expect(classerLien('https://www.esme.fr/', r)).toBe('AUTRE');
  });
  it('calcule le score sur 14 jours, chaque lien une seule fois', () => {
    const clics: Clic[] = [
      { date: il(1), type: 'PROGRAMME', url: 'a.pdf' },
      { date: il(1), type: 'PROGRAMME', url: 'a.pdf' },
      { date: il(2), type: 'CATALOGUE', url: 'cat' },
      { date: il(20), type: 'RDV', url: 'rdv' },
    ];
    expect(score(clics, now)).toBe(3);
    expect(temperature(3)).toBe('TIEDE');
    expect(temperature(1)).toBe('FROID');
    expect(score([...clics, { date: il(0), type: 'PROGRAMME', url: 'b.pdf' }], now)).toBe(5);
    expect(temperature(5)).toBe('CHAUD');
    expect(temperature(score([{ date: il(0), type: 'RDV', url: 'rdv' }], now))).toBe('CHAUD');
  });
  it('ignore les clics des robots juste après l’envoi', () => {
    expect(estRobot(new Date(now.getTime() - 30_000).toISOString(), now)).toBe(true);
    expect(estRobot(new Date(now.getTime() - 10 * 60_000).toISOString(), now)).toBe(false);
  });
});
