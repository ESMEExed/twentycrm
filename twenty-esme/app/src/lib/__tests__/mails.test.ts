import { describe, expect, it } from 'vitest';

import { MAILS_INTER } from 'src/data/mails-inter';
import { choisirModele, cibleDe, dateHeureParis, dateLongue, modaliteRdv, duree, euros, rendreCorps, rendreObjet, variablesManquantes } from 'src/lib/mails';

describe('Choix du modèle de mail', () => {
  it('distingue entreprise et particuliers', () => {
    expect(cibleDe({ typeContact: 'ENTREPRISE' })).toBe('ENTREPRISE');
    expect(cibleDe(null)).toBe('ENTREPRISE');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'DEMANDEUR_EMPLOI' })).toBe('DE');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'SALARIE' })).toBe('SAL');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'GERANT' })).toBe('AUT');
  });
  it('choisit le bon code', () => {
    expect(choisirModele('LEAD', 'ENTREPRISE')).toEqual({ code: 'INTER_MAIL_1' });
    expect(choisirModele('LEAD', 'DE')).toEqual({ code: 'INTER_MAIL_1_DE' });
    expect(choisirModele('RELANCE_LEAD', 'SAL')).toEqual({ code: 'INTER_MAIL_2_PART' });
    expect(choisirModele('LEAD_IDENTIFIE', 'ENTREPRISE')).toEqual({ code: 'INTER_MAIL_3' });
    expect(choisirModele('RELANCE_FROID_2', 'ENTREPRISE')).toEqual({ code: 'INTER_MAIL_5' });
    expect(choisirModele('FINANCEMENT_EN_COURS', 'AUT')).toEqual({ code: 'INTER_MAIL_10_AUT' });
    expect(choisirModele('GAGNE', 'DE')).toEqual({ code: 'INTER_MAIL_11_PART' });
    expect(choisirModele('RELANCE_DEVIS', 'ENTREPRISE')).toEqual({ code: 'INTER_MAIL_9' });
  });
  it('refuse la prospection à froid vers un particulier', () => {
    expect('refus' in choisirModele('LEAD_IDENTIFIE', 'DE')).toBe(true);
    expect('refus' in choisirModele('CONTACTE', 'ENTREPRISE')).toBe(true);
  });
  it('a un modèle pour chaque cas', () => {
    for (const d of ['LEAD', 'RELANCE_LEAD', 'RDV_PLANIFIE', 'QUALIFIE', 'DEVIS_ENVOYE', 'RELANCE_DEVIS', 'FINANCEMENT_EN_COURS', 'GAGNE', 'SESSION_CONFIRMEE', 'FIN_FORMATION', 'PERDU'])
      for (const c of ['ENTREPRISE', 'DE', 'SAL', 'AUT'] as const) {
        const r = choisirModele(d, c);
        expect('code' in r && MAILS_INTER[r.code]).toBeTruthy();
      }
  });
});

describe('Mise en forme', () => {
  const v = { Nom: 'Durand', Civilité: 'Madame', Formation: '⟦https://ex.fr/a.pdf?x=1&y=2|IA <base>⟧', Vide: '' };
  it('met le lien sur le nom de la formation et échappe le texte', () => {
    const html = rendreCorps(['Bonjour {Civilité} {Nom},', '', 'La formation **{Formation}**.'], v, false);
    expect(html).toContain('<strong><a href="https://ex.fr/a.pdf?x=1&amp;y=2" style="color:#1d4ed8">IA &lt;base&gt;</a></strong>');
    expect(html).toContain('<p style="margin:0 0 12px">Bonjour Madame Durand,</p>');
  });
  it('retire les lignes dont une information manque et les lignes CPF', () => {
    const html = rendreCorps(['A {Vide}', 'B', '[si CPF] C'], v, false);
    expect(html).not.toContain('A ');
    expect(html).not.toContain('C');
    expect(rendreCorps(['[si CPF] C'], v, true)).toContain('C');
  });
  it('fait des listes à partir des valeurs sur plusieurs lignes', () => {
    expect(rendreCorps(['{L}'], { L: '- un\n- deux' }, false)).toContain('<ul style="margin:0 0 12px;padding-left:20px"><li>un</li><li>deux</li></ul>');
  });
  it('objet sans lien, variables manquantes repérées', () => {
    expect(rendreObjet('{Formation} : infos', v)).toBe('IA <base> : infos');
    expect(variablesManquantes('{Nom} {Vide} {Absent}', v)).toEqual(['Vide', 'Absent']);
  });
  it('formats français', () => {
    expect(dateLongue('2027-12-14')).toBe('mardi 14 décembre 2027');
    expect(euros({ amountMicros: 3_600_000_000 })).toBe('3 600 €');
    expect(duree(1, 7)).toBe('1 jour (7 h)');
    expect(duree(4, 28)).toBe('4 jours (28 h)');
  });
  it('rendez-vous : date à l’heure de Paris et modalité', () => {
    expect(dateHeureParis('2027-01-05T13:30:00.000Z')).toBe('mardi 5 janvier 2027 à 14 h 30');
    expect(dateHeureParis('2027-06-08T07:00:00.000Z')).toBe('mardi 8 juin 2027 à 9 h');
    expect(modaliteRdv('VISIO', 'https://teams.ex/abc', null, null)).toBe('en visio : ⟦https://teams.ex/abc|rejoindre la réunion⟧');
    expect(modaliteRdv('TELEPHONE', null, null, '+33 612345678')).toBe('par téléphone : je vous appellerai au +33 612345678');
    expect(modaliteRdv('PRESENTIEL', null, null, null)).toBe('');
  });
});
