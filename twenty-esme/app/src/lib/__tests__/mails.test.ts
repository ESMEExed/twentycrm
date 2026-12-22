import { describe, expect, it } from 'vitest';

import { MODELES } from 'src/data/mails-modeles';
import { MAILS_CANDIDAT, PIPELINES_MAILS, choisirModele, cibleDe, etapeAttendue, dateHeureParis, dateLongue, modaliteRdv, duree, euros, rendreCorps, rendreObjet, variablesManquantes } from 'src/lib/mails';

describe('Choix du modèle de mail', () => {
  const E = { cible: 'ENTREPRISE' as const };
  it('distingue entreprise et particuliers', () => {
    expect(cibleDe({ typeContact: 'ENTREPRISE' })).toBe('ENTREPRISE');
    expect(cibleDe(null)).toBe('ENTREPRISE');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'DEMANDEUR_EMPLOI' })).toBe('DE');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'SALARIE' })).toBe('SAL');
    expect(cibleDe({ typeContact: 'PARTICULIER', statutPro: 'GERANT' })).toBe('AUT');
  });
  it('Inter : choisit le bon code', () => {
    expect(choisirModele('INTER', 'LEAD', E)).toEqual({ code: 'INTER_MAIL_1' });
    expect(choisirModele('INTER', 'LEAD', { cible: 'DE' })).toEqual({ code: 'INTER_MAIL_1_DE' });
    expect(choisirModele('INTER', 'RELANCE_LEAD', { cible: 'SAL' })).toEqual({ code: 'INTER_MAIL_2_PART' });
    expect(choisirModele('INTER', 'LEAD_IDENTIFIE', E)).toEqual({ code: 'INTER_MAIL_3' });
    expect(choisirModele('INTER', 'RELANCE_FROID_2', E)).toEqual({ code: 'INTER_MAIL_5' });
    expect(choisirModele('INTER', 'FINANCEMENT_EN_COURS', { cible: 'AUT' })).toEqual({ code: 'INTER_MAIL_10_AUT' });
    expect(choisirModele('INTER', 'GAGNE', { cible: 'DE' })).toEqual({ code: 'INTER_MAIL_11_PART' });
    expect(choisirModele('INTER', 'RELANCE_DEVIS', E)).toEqual({ code: 'INTER_MAIL_9' });
  });
  it('Intra : lead entrant ou à froid, versions sur mesure', () => {
    expect(choisirModele('INTRA', 'LEAD', E)).toEqual({ code: 'INTRA_MAIL_1' });
    expect(choisirModele('INTRA', 'LEAD', { ...E, froid: true })).toEqual({ code: 'INTRA_MAIL_2' });
    expect(choisirModele('INTRA', 'RDV_DECOUVERTE', { ...E, surMesure: true })).toEqual({ code: 'INTRA_MAIL_6_SM' });
    expect(choisirModele('INTRA', 'GAGNE', { ...E, surMesure: true })).toEqual({ code: 'INTRA_MAIL_10' });
    expect(choisirModele('INTRA', 'PLANIFICATION', { ...E, surMesure: true })).toEqual({ code: 'INTRA_MAIL_11_SM' });
    expect(choisirModele('INTRA', 'PERDU', E)).toEqual({ code: 'INTRA_MAIL_13' });
  });
  it('POEI : étapes et relances', () => {
    expect(choisirModele('POEI', 'OFFRE_REPEREE', E)).toEqual({ code: 'POEI_MAIL_1' });
    expect(choisirModele('POEI', 'RELANCE_FROID_2', E)).toEqual({ code: 'POEI_MAIL_3' });
    expect(choisirModele('POEI', 'EMBAUCHES_CONFIRMEES', E)).toEqual({ code: 'POEI_MAIL_11' });
    expect('refus' in choisirModele('POEI', 'OFFRE_REPEREE', { cible: 'DE' })).toBe(true);
    for (const code of Object.values(MAILS_CANDIDAT)) expect(MODELES[code]).toBeTruthy();
  });
  it('refuse la prospection à froid vers un particulier', () => {
    expect('refus' in choisirModele('INTER', 'LEAD_IDENTIFIE', { cible: 'DE' })).toBe(true);
    expect('refus' in choisirModele('INTER', 'CONTACTE', E)).toBe(true);
    expect('refus' in choisirModele('APPEL_OFFRES', 'LEAD', E)).toBe(true);
  });
  it('a un modèle pour chaque étape et chaque relance', () => {
    for (const [dispositif, conf] of Object.entries(PIPELINES_MAILS))
      for (const d of [...conf.etapes, ...Object.keys(conf.relances)])
        for (const cible of ['ENTREPRISE', 'DE', 'SAL', 'AUT'] as const)
          for (const surMesure of [false, true]) {
            const r = choisirModele(dispositif, d, { cible, surMesure });
            const froidParticulier = 'refus' in r && r.refus.includes('froid');
            expect(froidParticulier || ('code' in r && !!MODELES[r.code])).toBe(true);
          }
  });
  it('étape attendue au moment de l’envoi', () => {
    expect(etapeAttendue('INTRA', 'RELANCE_DEVIS')).toBe('PROPOSITION_ENVOYEE');
    expect(etapeAttendue('POEI', 'RELANCE_FROID_1')).toBe('ENTREPRISE_CONTACTEE');
    expect(etapeAttendue('INTER', 'GAGNE')).toBe('GAGNE');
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
