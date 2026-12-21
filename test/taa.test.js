import { describe, expect, it } from 'vitest';
import { TAA, halton, jitterAt, needsReset } from '../src/core/taa.js';
import { graphicsOptions, ANTIALIAS } from '../src/core/graphics.js';
import { DEFAULT_SETTINGS } from '../src/core/storage.js';

describe('TAA (core/taa.js)', () => {
  it('Halton-tallene er de kjente', () => {
    expect([1, 2, 3, 4].map((i) => halton(i, 2))).toEqual([0.5, 0.25, 0.75, 0.125]);
    expect(halton(1, 3)).toBeCloseTo(1 / 3);
    expect(halton(2, 3)).toBeCloseTo(2 / 3);
    expect(halton(3, 3)).toBeCloseTo(1 / 9);
  });

  it('forskyvningen holder seg innenfor en halv piksel, snitter omtrent null og går i ring', () => {
    let sx = 0, sy = 0;
    for (let f = 0; f < TAA.PHASES; f++) {
      const [x, y] = jitterAt(f);
      expect(Math.abs(x)).toBeLessThan(0.5);
      expect(Math.abs(y)).toBeLessThan(0.5);
      sx += x;
      sy += y;
    }
    expect(Math.abs(sx / TAA.PHASES)).toBeLessThan(0.05);
    expect(Math.abs(sy / TAA.PHASES)).toBeLessThan(0.05);
    expect(jitterAt(TAA.PHASES + 3)).toEqual(jitterAt(3));
    expect(new Set(Array.from({ length: TAA.PHASES }, (_, f) => jitterAt(f).join())).size).toBe(TAA.PHASES);
  });

  it('historikken kastes ved første bilde, ny størrelse og hopp, ikke ved vanlig gange', () => {
    const at = (x, w = 800) => ({ x, y: 1.6, z: 0, w, h: 600 });
    expect(needsReset(null, at(0))).toBe(true);
    expect(needsReset(at(0), at(0.1))).toBe(false);
    expect(needsReset(at(0), at(0.1, 1024))).toBe(true);
    expect(needsReset(at(0), at(TAA.JUMP + 0.5))).toBe(true);
  });

  it('Smoothing: TAA slår av MSAA og SMAA', () => {
    expect(ANTIALIAS.map(([v]) => v)).toContain('taa');
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, antialiasing: 'taa' })).toMatchObject({ taa: true, msaa: false, smaa: false });
    expect(graphicsOptions(DEFAULT_SETTINGS).taa).toBe(false);
  });
});
