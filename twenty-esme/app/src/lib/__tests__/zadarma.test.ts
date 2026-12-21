import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import {
  chaineParametres,
  cleNumero,
  enteteAutorisation,
  lireCorps,
  numeroInternational,
  parisVersIso,
  signer,
  statutAppel,
  toursDeParole,
  verifierNotification,
} from 'src/lib/zadarma';

const SECRET = 'secret-de-test';
const phpSign = (s: string) => Buffer.from(createHmac('sha1', SECRET).update(s).digest('hex')).toString('base64');

describe('pont Zadarma', () => {
  it('trie et encode les paramètres comme http_build_query', () => {
    expect(chaineParametres({ to: '+33 6', from: '100', vide: undefined })).toBe('from=100&to=%2B33+6');
  });

  it("signe l'en-tête Authorization selon la documentation", () => {
    const p = 'from=100&to=33639980001';
    const attendu = `cle:${phpSign('/v1/request/callback/' + p + createHash('md5').update(p).digest('hex'))}`;
    expect(enteteAutorisation('/v1/request/callback/', { to: '33639980001', from: '100' }, 'cle', SECRET)).toBe(attendu);
  });

  it('accepte une notification de fin d’appel sortant correctement signée', () => {
    const corps = { event: 'NOTIFY_OUT_END', internal: '100', destination: '33639980001', call_start: '2026-12-21 10:00:00' };
    const sig = signer('100' + '33639980001' + '2026-12-21 10:00:00', SECRET);
    expect(verifierNotification(corps, sig, SECRET)).toEqual({ ok: true });
  });

  it('refuse une notification sans signature, mal signée ou non signable', () => {
    const corps = { event: 'NOTIFY_RECORD', pbx_call_id: 'out_1', call_id_with_rec: '123' };
    expect(verifierNotification(corps, undefined, SECRET).ok).toBe(false);
    expect(verifierNotification(corps, signer('autre', SECRET), SECRET).ok).toBe(false);
    expect(verifierNotification(corps, signer('out_1123', SECRET), SECRET).ok).toBe(true);
    expect(verifierNotification({ event: 'SPEECH_RECOGNITION' }, 'x', SECRET).ok).toBe(false);
  });

  it('lit un corps urlencodé', () => {
    expect(lireCorps({ rawBody: 'event=NOTIFY_END&caller_id=%2B33639980001' })).toEqual({ event: 'NOTIFY_END', caller_id: '+33639980001' });
  });

  it('rapproche les numéros quel que soit le format', () => {
    expect(cleNumero('+33 6 39 98 00 01')).toBe('639980001');
    expect(cleNumero('0639980001')).toBe('639980001');
    expect(cleNumero('0033639980001')).toBe('639980001');
    expect(numeroInternational('+33', '639980001')).toBe('33639980001');
    expect(numeroInternational('+33', '06 39 98 00 01')).toBe('33639980001');
  });

  it('convertit l’heure de Paris (hiver et été)', () => {
    expect(parisVersIso('2026-12-21 10:00:00')).toBe('2026-12-21T09:00:00.000Z');
    expect(parisVersIso('2027-06-15 10:00:00')).toBe('2027-06-15T08:00:00.000Z');
  });

  it('traduit le statut et regroupe les tours de parole', () => {
    expect(statutAppel('answered')).toBe('ANSWERED');
    expect(statutAppel('no money')).toBe('FAILED');
    const tours = toursDeParole({ phrases: [{ result: 'Bonjour', channel: 0 }, { result: 'Madame', channel: 0 }, { result: 'Oui ?', channel: 1 }] });
    expect(tours).toEqual([{ voix: 1, texte: 'Bonjour Madame' }, { voix: 2, texte: 'Oui ?' }]);
  });
});
