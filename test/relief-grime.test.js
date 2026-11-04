import { describe, expect, it } from 'vitest';
import { heightField, reliefStrength, RELIEF, isGlazed } from '../src/textures/relief.js';
import { MOODS, MOOD_IDS } from '../src/gen/moods.js';
import { GRIME_PARS, GRIME } from '../src/world/grime.js';
import { RELIEF_PARS, DETAIL } from '../src/world/relief.js';
import { createSharedUniforms } from '../src/world/materials.js';

/** RGBA-data der lum(x, y) gir grånivået. */
function image(w, h, lum) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.fill(lum(x, y), (y * w + x) * 4, (y * w + x) * 4 + 3);
  return data;
}

describe('strukturen i flatene (textures/relief.js)', () => {
  it('slår opp styrken på begynnelsen av navnet, så variantene får den samme', () => {
    expect(reliefStrength('carpetDamp')).toBe(RELIEF.carpetDamp);
    expect(reliefStrength('carpetDampMustard')).toBe(RELIEF.carpetDamp);
    expect(reliefStrength('poolTilesCyanPink')).toBe(RELIEF.poolTiles);
    expect(reliefStrength('doorFlatWhite')).toBe(0);
    expect(reliefStrength('mallSigns')).toBe(0);
    expect(reliefStrength(undefined)).toBe(0);
  });

  it('gjør fugene lave og flisene høye', () => {
    const w = 32;
    const tiles = heightField(image(w, w, (x, y) => (x % 16 < 2 || y % 16 < 2 ? 60 : 220)), w, w);
    expect(tiles[8 * w + 8]).toBeGreaterThan(200); // midt på en flis
    expect(tiles[8 * w + 0]).toBeLessThan(80); // i fugen
  });

  it('glaserte fliser (Poolrooms) får flat flisflate, men like dype fuger', () => {
    const w = 32;
    // Fuger på 60, flisene 190–230 med støy i fargen.
    const noisy = image(w, w, (x, y) => (x % 16 < 2 || y % 16 < 2 ? 60 : 190 + ((x * 7 + y * 13) % 41)));
    const face = (hf) => [...Array(w * w).keys()].filter((i) => i % w % 16 >= 4 && Math.floor(i / w) % 16 >= 4).map((i) => hf[i]);
    const plain = face(heightField(noisy, w, w));
    const glazed = heightField(noisy, w, w, { glazed: true });
    expect(Math.max(...plain) - Math.min(...plain)).toBeGreaterThan(40); // uten: humpete
    expect(new Set(face(glazed)).size).toBe(1); // med: helt flat
    expect(glazed[8 * w]).toBeLessThan(20); // fugen er fortsatt nede
    expect([isGlazed('poolTiles'), isGlazed('poolTilesBlue'), isGlazed('carpetDamp')]).toEqual([true, true, false]);
  });

  it('lar et svakt mønster forbli svakt, og en ensfarget flate er flat', () => {
    const w = 32;
    const flat = heightField(image(w, w, () => 150), w, w);
    expect(new Set(flat).size).toBe(1);
    const faint = heightField(image(w, w, (x, y) => 140 + ((x * 7 + y * 13) % 11)), w, w);
    expect(Math.max(...faint) - Math.min(...faint)).toBeLessThan(60);
  });

  it('kan slås av (Effects: Reduced) og er med i de delte uniformene', () => {
    const shared = createSharedUniforms([1, 1, 1]);
    expect(shared.uDetail).toBe(DETAIL.uDetail);
    expect(RELIEF_PARS).toMatch(/uniform float uDetail/);
  });
});

describe('slitasjen følger stemningen (world/grime.js)', () => {
  it('finnes bare i Uncanny og (litt mer) i Nightmare', () => {
    for (const id of ['normal', 'abandoned', 'liminal']) expect(MOODS[id].grime, id).toBe(0);
    expect(MOODS.uncanny.grime).toBeGreaterThan(0);
    expect(MOODS.nightmare.grime).toBeGreaterThan(MOODS.uncanny.grime);
    expect(MOODS.nightmare.grime).toBeLessThanOrEqual(1);
    for (const id of MOOD_IDS) expect(MOODS[id].grime, id).toBeDefined();
  });

  it('stemningens skitt og av/på er delt av alle verdenene, mens hver verden har sin egen (Noclip)', () => {
    const [a, b] = [createSharedUniforms([1, 1, 1]), createSharedUniforms([1, 1, 1])];
    expect(a.uGrime).toBe(GRIME.uGrime);
    expect(a.uWearOn).toBe(GRIME.uWearOn);
    expect(a.uGrimeZone).not.toBe(b.uGrimeZone); // et område er like skittent når man krysser skjøten
    expect(GRIME_PARS).toMatch(/max\(uGrime, uGrimeZone\) \* uWearOn/);
    expect(GRIME_PARS).toMatch(/if \(g <= 0\.0\) return albedo;/);
  });
});
