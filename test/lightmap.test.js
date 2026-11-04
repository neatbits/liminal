import { describe, expect, it } from 'vitest';
import { LIGHTMAP, encode, decode, corners, quadNormal, quadTexels, packAtlas, planAtlas, rectUv, bakeQuad } from '../src/world/lightmap.js';
import { MeshData } from '../src/world/mesher.js';
import { surfaceChunks } from '../src/world/chunks.js';
import { packMeshes } from '../src/world/world-meshes.js';
import { createLevel, setTile, TILE, LIGHT } from '../src/core/level.js';
import { buildSurfaces } from '../src/world/surfaces.js';
import { collectLights, createLightField } from '../src/world/lighting.js';
import { getTheme } from '../src/core/themes.js';

describe('lyskart (world/lightmap.js)', () => {
  it('lagrer lysstyrken presist i mørket og tåler sterkt lys', () => {
    expect(encode(0)).toBe(0);
    expect(encode(LIGHTMAP.RANGE * 2)).toBe(255);
    for (const v of [0.02, 0.1, 0.5, 1, 2.5]) expect(Math.abs(decode(encode(v)) - v)).toBeLessThan(Math.max(0.006, v * 0.03));
  });

  it('gir hver firkant nok teksler etter størrelsen, og normalen fra hjørnenes rekkefølge', () => {
    const floor = [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]]; // som horizontal() i surfaces.js: opp
    expect(quadNormal(floor)).toEqual([0, 1, 0]);
    expect(quadTexels(floor, 4)).toEqual([5, 5]);
    expect(quadTexels([[0, 0, 0], [0.1, 0, 0], [0.1, 0.1, 0], [0, 0.1, 0]], 4)).toEqual([2, 2]); // minst 2 × 2
    const tri = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 1, 0]]; // en trekant (c = d)
    expect(Math.abs(quadNormal(tri)[2])).toBeCloseTo(1);
  });

  it('pakker rektanglene uten overlapp innenfor atlaset', () => {
    const sizes = Array.from({ length: 300 }, (_, i) => [2 + (i * 7) % 9, 2 + (i * 5) % 6]);
    const { width, height, rects } = packAtlas(sizes, 128);
    const used = new Uint8Array(width * height);
    rects.forEach(([x, y], i) => {
      const [w, h] = sizes[i];
      expect(x + w).toBeLessThanOrEqual(width);
      expect(y + h).toBeLessThanOrEqual(height);
      for (let j = y; j < y + h; j++) for (let k = x; k < x + w; k++) expect(used[j * width + k]++, `${i}`).toBe(0);
    });
  });

  it('senker tettheten når et stort rom ikke får plass, og gir opp først helt til slutt', () => {
    const quad = (s) => [[0, 0, 0], [s, 0, 0], [s, 0, s], [0, 0, s]];
    const small = planAtlas([quad(1), quad(2)]);
    expect(small.density).toBe(LIGHTMAP.DENSITY);
    const big = planAtlas(Array.from({ length: 1000 }, () => quad(16))); // ca. 4 mill. teksler ved full tetthet
    expect(big.density).toBeLessThan(LIGHTMAP.DENSITY);
    expect(big.sizes.reduce((s, [w, h]) => s + w * h, 0)).toBeLessThanOrEqual(LIGHTMAP.BUDGET); // tiden det tar
    const huge = planAtlas(Array.from({ length: 5000 }, () => quad(16))); // for mye selv på det groveste: likevel et atlas
    expect(huge.density).toBeLessThan(LIGHTMAP.MIN_DENSITY / 0.8);
    expect(huge.height).toBeLessThanOrEqual(LIGHTMAP.MAX);
    expect(planAtlas([])).toBeNull();
  });

  it('teksturkoordinatene går fra midten av første til midten av siste teksel (ingen lekkasje mellom rektanglene)', () => {
    const uv = rectUv([10, 20], [4, 3], 64, 32);
    expect(uv[0]).toEqual([10.5 / 64, 20.5 / 32]);
    expect(uv[2]).toEqual([13.5 / 64, 22.5 / 32]);
  });

  it('naboflater regner de samme punktene langs kanten, så det ikke blir noen skjøt', () => {
    const sample = (x, y, z) => [x * 0.3 + z * 0.1, y, z * 0.2, 0, 0, 0, 0];
    const a = [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]];
    const b = [[1, 0, 0], [1, 0, 1], [2, 0, 1], [2, 0, 0]];
    const [w, h] = quadTexels(a, 4);
    const A = new Uint8Array(2 * w * h * 4), B = new Uint8Array(2 * w * h * 4);
    bakeQuad(A, B, 2 * w, [0, 0], [w, h], a, sample);
    bakeQuad(A, B, 2 * w, [w, 0], [w, h], b, sample);
    // a: s langs a→b (z), t langs a→d (x): kanten x = 1 er t = 1 (siste rad); b: x = 1 er t = 0 (første rad).
    for (let i = 0; i < w; i++) expect(A[((h - 1) * 2 * w + i) * 4]).toBe(A[(0 * 2 * w + w + i) * 4]);
  });

  it('bruker lysfeltet i rommet: lyst under lampen, mørkt bak en vegg', () => {
    const level = createLevel({ theme: 'office', w: 12, h: 8, height: 2.7 });
    for (let z = 1; z < 7; z++) for (let x = 1; x < 11; x++) setTile(level, x, z, TILE.FLOOR);
    for (let z = 1; z < 7; z++) setTile(level, 6, z, TILE.WALL);
    level.lights[3 * 12 + 2] = LIGHT.ON;
    const field = createLightField(level, getTheme('office'), collectLights(level));
    const lit = field.sampleFresh(2.5, 0, 3.5, 0, 1, 0)[0];
    const behind = field.sampleFresh(9.5, 0, 3.5, 0, 1, 0)[0];
    expect(lit).toBeGreaterThan(behind * 3);
    expect(field.sampleFresh(2.5, 0, 3.5, 0, 1, 0)).toEqual(field.sample(2.5, 0, 3.5, 0, 1, 0));
  });
});

describe('skyggen i krokene for seg (lyskartene trenger den)', () => {
  it('følger med hver firkant, gjennom oppdelingen i biter og pakkingen for bakgrunnstråden', () => {
    const level = createLevel({ w: 8, h: 8, height: 2.7 });
    setTile(level, 3, 3, TILE.FLOOR);
    const s = buildSurfaces(level, null, { subdivide: 1 });
    expect(s.floor.ao).toHaveLength(s.floor.vertexCount);
    expect(Math.min(...s.floor.ao)).toBeLessThan(1); // inntil veggene
    const big = new MeshData();
    for (let i = 0; i < 3000; i++) big.quad([i, 0, 0, 0, 0], [i, 0, 1, 0, 1], [i + 1, 0, 1, 1, 1], [i + 1, 0, 0, 1, 0], [0, 1, 0], [0.5, 1, 1, 0.5]);
    const parts = surfaceChunks(big);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.ao).toHaveLength(p.vertexCount);
    expect(packMeshes(big).ao).toBeInstanceOf(Float32Array);
    expect(corners(big.pos, 1)[0]).toEqual([1, 0, 0]);
  });
});
