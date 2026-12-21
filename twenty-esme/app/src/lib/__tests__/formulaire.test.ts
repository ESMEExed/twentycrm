import { describe, expect, it } from 'vitest';

import { donneesEntreprise, donneesPersonne, estDonneeTest } from 'src/lib/contact';
import { completerDepuisFiche } from 'src/lib/enrichissement';
import { construireNom, formaterEuros } from 'src/lib/nom-affaire';
import {
  estANePasProspecter,
  fichesDepuisRecherche,
  opcoDepuisIdcc,
  rueDepuis,
  secteurDepuisNaf,
  tailleDepuisTranche,
  urlRecherche,
} from 'src/lib/entreprise';
import { controlerSaisie, lireTelephone, messageSiret, siretValide } from 'src/lib/regles';

describe('SIRET', () => {
  it('accepte un SIRET valide avec espaces', () => {
    expect(siretValide('732 829 320 00074')).toBe(true); // clé de Luhn correcte
    expect(messageSiret('73282932000074')).toBeNull();
  });
  it('refuse une longueur ou une clé fausse', () => {
    expect(messageSiret('1234')).toMatch(/14 chiffres/);
    expect(messageSiret('73282932000075')).toMatch(/mal saisi/);
    expect(messageSiret('')).toMatch(/obligatoire/);
  });
  it('gère l’exception La Poste', () => {
    expect(siretValide('35600000000001')).toBe(true);
    expect(siretValide('35600000000002')).toBe(false);
  });
});

describe('Taille pour le financement', () => {
  it('suit le tableau validé', () => {
    expect(tailleDepuisTranche('03')).toBe('MOINS_11');
    expect(tailleDepuisTranche('11')).toBe('A_VERIFIER');
    expect(tailleDepuisTranche('12')).toBe('DE_11_A_49');
    expect(tailleDepuisTranche('31')).toBe('DE_50_A_299');
    expect(tailleDepuisTranche('32')).toBe('A_VERIFIER');
    expect(tailleDepuisTranche('41')).toBe('PLUS_300');
    expect(tailleDepuisTranche('NN')).toBe('A_VERIFIER');
    expect(tailleDepuisTranche(null)).toBe('A_VERIFIER');
  });
});

describe('Secteur, OPCO, ne pas prospecter', () => {
  it('ajoute le libellé NAF', () => {
    expect(secteurDepuisNaf('62.01Z')).toBe('62.01Z – Programmation informatique');
  });
  it('met l’OPCO « À vérifier » sans table ou sans IDCC', () => {
    expect(opcoDepuisIdcc([]).opco).toBe('A_VERIFIER');
    expect(opcoDepuisIdcc(['1486'])).toEqual({ opco: 'ATLAS', idcc: ['1486'] });
    expect(opcoDepuisIdcc(['1486', '3248']).opco).toBe('A_VERIFIER'); // deux OPCO différents
  });
  it('reconnaît les entreprises de la liste', () => {
    expect(estANePasProspecter('THALES SIX GTS FRANCE')).toBe(true);
    expect(estANePasProspecter('Bouygues Construction SA')).toBe(true);
    expect(estANePasProspecter('Bouygues Telecom')).toBe(false);
    expect(estANePasProspecter('ALTENOR')).toBe(false);
  });
});

describe('Réponse de l’API Recherche d’entreprises', () => {
  const reponse = {
    results: [
      {
        siren: '732829320',
        nom_raison_sociale: 'TEST INDUSTRIE',
        activite_principale: '62.01Z',
        tranche_effectif_salarie: '21',
        annee_tranche_effectif_salarie: '2023',
        etat_administratif: 'A',
        siege: { siret: '73282932000074', adresse: '10 RUE DE LA PAIX 75002 PARIS', code_postal: '75002', libelle_commune: 'PARIS', region: '11', est_siege: true, liste_idcc: ['1486'] },
        matching_etablissements: [
          { siret: '73282932000074', adresse: '10 RUE DE LA PAIX 75002 PARIS', code_postal: '75002', libelle_commune: 'PARIS', region: '11', est_siege: true, liste_idcc: ['1486'], activite_principale: '62.01Z' },
        ],
      },
    ],
  };
  it('construit la fiche', () => {
    const [f] = fichesDepuisRecherche(reponse, '73282932000074');
    expect(f.raisonSociale).toBe('TEST INDUSTRIE');
    expect(f.effectifInsee).toBe('50 à 99 salariés');
    expect(f.anneeEffectif).toBe(2023);
    expect(f.tailleFinancement).toBe('DE_50_A_299');
    expect(f.adresse).toEqual({ rue: '10 RUE DE LA PAIX', codePostal: '75002', ville: 'PARIS' });
    expect(f.region).toBe('IDF');
    expect(f.opco).toBe('ATLAS');
  });
  it('sépare la rue du code postal', () => {
    expect(rueDepuis('5 AV X 69003 LYON', '69003', 'LYON')).toBe('5 AV X');
  });
  it('construit l’URL de recherche', () => {
    expect(urlRecherche({ siret: '732 829 320 00074' })).toContain('q=73282932000074');
    expect(urlRecherche({ nom: 'Esme', ville: '75015' })).toContain('code_postal=75015');
    expect(urlRecherche({ nom: 'Esme', ville: 'Lyon' })).toContain('q=Esme+Lyon');
  });
});

describe('Téléphone', () => {
  it('lit les formats français', () => {
    expect(lireTelephone('06 12 34 56 78')).toEqual({ primaryPhoneNumber: '612345678', primaryPhoneCallingCode: '+33', primaryPhoneCountryCode: 'FR' });
    expect(lireTelephone('+33 (0)6 12 34 56 78')?.primaryPhoneNumber).toBe('612345678');
    expect(lireTelephone('0033612345678')?.primaryPhoneNumber).toBe('612345678');
    expect(lireTelephone('+32 470 12 34 56')?.primaryPhoneCallingCode).toBe('+32');
    expect(lireTelephone('12')).toBeNull();
  });
});

describe('Champs obligatoires', () => {
  const base = { civilite: 'MADAME', prenom: 'Anne', nom: 'TEST', porteurAffairesId: 'm1' };
  it('entreprise : poste et au moins un téléphone ou un mail', () => {
    const e = controlerSaisie({ ...base, type: 'ENTREPRISE', entreprise: { siret: '73282932000074', raisonSociale: 'TEST' } });
    expect(e.poste).toBeDefined();
    expect(e.email).toMatch(/au moins un/);
    expect(controlerSaisie({ ...base, type: 'ENTREPRISE', poste: 'DRH', telephone: '0612345678', entreprise: { siret: '73282932000074', raisonSociale: 'TEST' } })).toEqual({});
  });
  it('entreprise existante : pas de SIRET à ressaisir', () => {
    expect(controlerSaisie({ ...base, type: 'ENTREPRISE', poste: 'DRH', email: 'a@test.fr', entreprise: { id: 'c1' } })).toEqual({});
  });
  it('particulier : mail, téléphone, statut et métier', () => {
    const e = controlerSaisie({ ...base, type: 'PARTICULIER' });
    expect(Object.keys(e).sort()).toEqual(['email', 'poste', 'statutPro', 'telephone']);
  });
});

describe('Fiches écrites dans Twenty', () => {
  it('ne coche jamais le consentement et garde les champs du statut', () => {
    const d = donneesPersonne(
      { type: 'PARTICULIER', civilite: 'MONSIEUR', prenom: 'Paul', nom: 'TEST', statutPro: 'DEMANDEUR_EMPLOI', interessePoei: true, nomEmployeur: 'X', porteurAffairesId: 'm1', email: 'P@Test.fr', telephone: '0612345678' },
      null,
    );
    expect(d.consentementProspection).toBeUndefined();
    expect(d.interessePoei).toBe(true);
    expect(d.nomEmployeur).toBeUndefined();
    expect(d.emails).toEqual({ primaryEmail: 'p@test.fr', additionalEmails: null });
    expect(d.donneeTest).toBe(true);
  });
  it('marque une entreprise de la liste « Ne pas prospecter »', () => {
    expect(donneesEntreprise({ raisonSociale: 'ENEDIS', siret: '44460844213631' }).nePasProspecter).toBe(true);
    expect(estDonneeTest('Société TEST')).toBe(true);
  });
});

describe('Remplissage d’une fiche Entreprise existante', () => {
  const fiche = fichesDepuisRecherche(
    {
      results: [
        {
          siren: '732829320', nom_raison_sociale: 'TEST INDUSTRIE', activite_principale: '62.01Z', tranche_effectif_salarie: '21', annee_tranche_effectif_salarie: '2023',
          siege: { siret: '73282932000074', adresse: '10 RUE DE LA PAIX 75002 PARIS', code_postal: '75002', libelle_commune: 'PARIS', region: '11', liste_idcc: ['1486'] },
        },
      ],
    },
    '73282932000074',
  )[0];
  it('remplit seulement les champs vides', () => {
    const maj = completerDepuisFiche({ name: 'Ma société', siret: '732 829 320 00074', opco: 'A_VERIFIER', secteur: 'Déjà saisi', address: {} }, fiche);
    expect(maj).toMatchObject({ siret: '73282932000074', opco: 'ATLAS', tailleFinancement: 'DE_50_A_299', effectifInsee: '50 à 99 salariés', ville: 'PARIS' });
    expect(maj.secteur).toBeUndefined();
    expect(maj.name).toBeUndefined();
  });
  it('ne change rien sur une fiche complète', () => {
    const complete = { name: 'X', siret: '73282932000074', secteur: 's', effectifInsee: 'e', anneeEffectif: 2023, tailleFinancement: 'PLUS_300', opco: 'AKTO', address: { addressCity: 'PARIS' }, ville: 'PARIS', region: 'IDF', domaineEsme: ['INDUSTRIE'] };
    expect(completerDepuisFiche(complete, fiche)).toEqual({});
  });
});

describe('Nom automatique d’une opportunité', () => {
  it('codes + entreprise + participants + montant', () => {
    expect(construireNom({ codes: ['HT 300', 'IA 300', 'HT 300'], entreprise: 'Thales', participants: 8, amountMicros: 12_000_000_000 })).toBe(
      'HT 300 + IA 300 – Thales – 8 participants – 12\u202f000 €',
    );
  });
  it('omet ce qui est inconnu', () => {
    expect(construireNom({ codes: [''], entreprise: 'ESME', participants: 1, amountMicros: null })).toBe('ESME – 1 participant');
    expect(formaterEuros(0)).toBeNull();
  });
});

describe('Domaine ESME depuis le NAF', () => {
  it('trouve le domaine selon le code NAF', async () => {
    const { domainesDepuisNaf } = await import('src/lib/entreprise');
    expect(domainesDepuisNaf('35.13Z')).toEqual(['ENERGIES_SERVICES']);
    expect(domainesDepuisNaf('62.01Z – Programmation informatique')).toEqual(['NUMERIQUE']);
    expect(domainesDepuisNaf('25.62B')).toEqual(['INDUSTRIE']);
    expect(domainesDepuisNaf('27.12Z')).toEqual(['INDUSTRIE', 'ENERGIES_SERVICES']);
    expect(domainesDepuisNaf('71.12B')).toEqual(['ENERGIES_SERVICES', 'INDUSTRIE']);
    expect(domainesDepuisNaf('58.29C')).toEqual(['NUMERIQUE']);
    expect(domainesDepuisNaf('64.19Z')).toEqual([]);
    expect(domainesDepuisNaf(null)).toEqual([]);
  });
  it('remplit le domaine seulement s’il est vide', () => {
    const fiche: any = { secteur: '35.13Z – Distribution d’électricité', nafCode: '35.13Z', adresse: {}, tailleFinancement: 'A_VERIFIER', opco: 'A_VERIFIER' };
    expect(completerDepuisFiche({ siret: '1', name: 'X', secteur: 'x', domaineEsme: [] }, fiche).domaineEsme).toEqual(['ENERGIES_SERVICES']);
    expect(completerDepuisFiche({ siret: '1', name: 'X', secteur: 'x', domaineEsme: ['NUMERIQUE'] }, fiche).domaineEsme).toBeUndefined();
  });
});
