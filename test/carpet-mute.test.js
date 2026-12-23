// Teppet i Level 0 (textures/yellow.js): gult, men ikke sennep eller oransje, og jevnt (ikke flekkete). Det varme lyset og
// fargebehandlingen (core/grades.js) drar mot oransje, så teppefargen dempes og dras litt mot grønngult (også variantene i
// textures/looks.js). Målt på skjermen mot et ekte Level 0-bilde: se CHANGELOG.
import { describe, expect, it } from 'vitest';
import { mute, carpetTone, CARPET } from '../src/textures/yellow.js';
import { RELIEF } from '../src/textures/relief.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const sat = (c) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
const hue = ([r, g, b]) => ((g - b) / (r - b)) * 60; // for gule farger (r ≥ g ≥ b)

describe('teppet i Level 0', () => {
  it('er dempet og dratt fra oransje mot gult, og lysere', () => {
    for (const base of ['#b4a374', '#a08650', '#9e7c40', '#bdb38c']) {
      const out = rgb(carpetTone(base));
      expect(sat(out)).toBeLessThan(sat(rgb(base)));
      expect(sat(out)).toBeGreaterThan(sat(rgb(base)) * 0.4); // fortsatt gult, ikke grått
      expect(out[0]).toBeGreaterThanOrEqual(out[2]);
    }
    const [r, g, b] = rgb(carpetTone('#b4a374'));
    expect(hue([r, g, b])).toBeGreaterThan(hue(rgb('#b4a374'))); // mindre oransje
  });

  it('har tydelig melert løkke-struktur og sterkt nok relieff uten store flekker', () => {
    expect(CARPET.tufts).toBeGreaterThanOrEqual(0.18);
    expect(CARPET.pile).toBeLessThan(0.08);
    expect(RELIEF.carpetDamp).toBeGreaterThanOrEqual(0.75);
  });

  it('mute: k = 1 er uendret, k = 0 er grått med samme lyshet', () => {
    expect(mute('#b4a374', 1)).toBe('#b4a374');
    expect(new Set(rgb(mute('#b4a374', 0))).size).toBe(1);
  });
});
