import { describe, expect, it } from 'vitest';

import { ajouterJoursOuvres, joursFeries, joursOuvresEntre, maintenantParis } from 'src/lib/jours-ouvres';

describe('jours ouvrés (France)', () => {
  it('connaît les fériés mobiles 2027', () => {
    const f = joursFeries(2027);
    expect(f.has('2027-03-29')).toBe(true); // lundi de Pâques
    expect(f.has('2027-05-06')).toBe(true); // Ascension
    expect(f.has('2027-05-17')).toBe(true); // lundi de Pentecôte
  });
  it('J-15 ouvrés saute week-ends et fériés', () => {
    // session le 2027-05-20 : on remonte 15 jours ouvrés en sautant 8 mai (sam.) et 6 mai (Ascension), 17 mai
    expect(ajouterJoursOuvres('2027-05-20', -15)).toBe('2027-04-27');
  });
  it('ajoute des jours ouvrés après un vendredi', () => {
    expect(ajouterJoursOuvres('2027-01-08', 1)).toBe('2027-01-11');
  });
  it('compte les jours ouvrés', () => {
    expect(joursOuvresEntre('2027-01-08', '2027-01-15')).toBe(5);
  });
  it("donne l'heure de Paris en été", () => {
    expect(maintenantParis(new Date('2027-07-01T06:00:00Z')).heure).toBe(8);
    expect(maintenantParis(new Date('2027-01-04T07:00:00Z')).heure).toBe(8);
  });
});
