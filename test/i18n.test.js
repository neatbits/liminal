import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_LANG, LANGUAGES, LANG_IDS, PACKS, getLanguage, normalizeLanguage, setLanguage, t } from '../src/core/i18n.js';
import { LETTERS, letterText } from '../src/gen/letters.js';
import { REPLIES, repliesTo } from '../src/gen/letter-replies.js';
import { ENDING_TEXT, endingText } from '../src/gen/noclip-ending.js';
import { LETTER_PACKS } from '../src/gen/letters-lang/index.js';

const placeholders = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => setLanguage(DEFAULT_LANG));

describe('språkstøtte (core/i18n.js)', () => {
  it('normaliserer språkkoder og faller trygt tilbake til engelsk', () => {
    expect(LANGUAGES.map(([id]) => id)).toEqual(['en', 'de', 'fr', 'es', 'pt-BR']);
    expect(normalizeLanguage('de-DE')).toBe('de');
    expect(normalizeLanguage('fr-CA')).toBe('fr');
    expect(normalizeLanguage('es-MX')).toBe('es');
    expect(normalizeLanguage('pt')).toBe('pt-BR');
    expect(normalizeLanguage('pt-BR')).toBe('pt-BR');
    expect(normalizeLanguage('xx-YY')).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
  });

  it('oversetter nøkler med plassholdere og beholder ukjente nøkler på engelsk', () => {
    expect(t('Play')).toBe('Play');
    expect(t('Continue – level {n}', { n: 12 })).toBe('Continue – level 12');
    setLanguage('de');
    expect(getLanguage()).toBe('de');
    expect(t('Play')).toBe('Spielen');
    expect(t('Continue – level {n}', { n: 12 })).toBe('Weiter – Level 12');
    expect(t('Untranslated fallback')).toBe('Untranslated fallback');
    setLanguage('pt-BR');
    expect(t('Settings')).toBe('Configurações');
  });

  it('alle fire språkpakkene har identiske nøkler, ingen tomme verdier og samme plassholdere', () => {
    const base = Object.keys(PACKS.de).sort();
    expect(base.length).toBeGreaterThan(200);
    for (const id of LANG_IDS) {
      const pack = PACKS[id];
      expect(Object.keys(pack).sort(), `${id} key parity`).toEqual(base);
      for (const [key, val] of Object.entries(pack)) {
        expect(typeof val === 'string' && val.trim().length > 0, `${id}: "${key}"`).toBe(true);
        expect(placeholders(val), `${id}: placeholders in "${key}"`).toEqual(placeholders(key));
      }
    }
  });

  it('alle hundre brev, blyantsvar og slutteksten i Noclip er oversatt til alle fire språk', () => {
    expect(letterText(0)).toBe(LETTERS[0]);
    expect(endingText()).toEqual(ENDING_TEXT);
    for (const id of LANG_IDS) {
      const pack = LETTER_PACKS[id];
      expect(pack.LETTERS, `${id} letter count`).toHaveLength(LETTERS.length);
      expect(pack.ENDING, `${id} ending count`).toHaveLength(ENDING_TEXT.length);
      for (let i = 0; i < LETTERS.length; i++) {
        expect(typeof pack.LETTERS[i] === 'string' && pack.LETTERS[i].trim().length > 10, `${id} letter ${i + 1}`).toBe(true);
        expect(pack.LETTERS[i], `${id} letter ${i + 1} differs from English`).not.toBe(LETTERS[i]);
      }
      for (const r of REPLIES) {
        expect(typeof pack.REPLIES[r.text] === 'string' && pack.REPLIES[r.text].trim().length > 3, `${id} reply ${r.text}`).toBe(true);
      }
      setLanguage(id);
      expect(letterText(0)).toBe(pack.LETTERS[0]);
      expect(letterText(99)).toBe(pack.LETTERS[99]);
      expect(repliesTo(30, new Set([32]))[0].text).toBe(pack.REPLIES[REPLIES[0].text]);
      expect(endingText()).toEqual(pack.ENDING);
    }
  });
});
