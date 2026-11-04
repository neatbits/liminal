import { describe, expect, it } from 'vitest';
import { EDGE, falloff, edgeShade, edgeShadeAt, cuts } from '../src/world/edge-shade.js';
import { createLevel, setTile, TILE } from '../src/core/level.js';
import { buildSurfaces } from '../src/world/surfaces.js';
import { mulberry32 } from '../src/core/rng.js';

const K = EDGE.FLOOR;

describe('skygge i kroker (world/edge-shade.js)', () => {
  it('er sterkest inntil kanten og borte et stykke ut', () => {
    expect(falloff(0, K)).toBeCloseTo(K);
    expect(falloff(EDGE.REACH, K)).toBe(0);
    expect(falloff(0.1, K)).toBeGreaterThan(falloff(0.3, K));
    expect(falloff(EDGE.CUT, K)).toBeLessThan(K * 0.5); // tett ved kanten
  });

  it('mørkner inntil en vegg, mer i et innvendig hjørne, og ingenting midt på gulvet', () => {
    const wallWest = (x) => x === 0;
    expect(edgeShade(1, 1, 1.5, 1.5, () => false, K)).toBe(1);
    expect(edgeShade(1, 1, 1, 1.5, wallWest, K)).toBeCloseTo(1 - K);
    expect(edgeShade(1, 1, 1.6, 1.5, wallWest, K)).toBe(1);
    const corner = (x, z) => x === 0 || z === 0;
    const inside = edgeShade(1, 1, 1, 1, corner, K);
    expect(inside).toBeLessThan(1 - K);
    expect(inside).toBeGreaterThanOrEqual(1 - K * 1.3 - 1e-9);
    // Et utvendig hjørne (bare diagonalen er vegg) gir litt skygge rundt hjørnepunktet.
    expect(edgeShade(1, 1, 1, 1, (x, z) => x === 0 && z === 0, K)).toBeCloseTo(1 - K);
    expect(edgeShade(1, 1, 1.3, 1.3, (x, z) => x === 0 && z === 0, K)).toBeGreaterThan(1 - K);
  });

  it('gir samme verdi fra begge rutene langs en rutegrense (ingen skjøt)', () => {
    const rand = mulberry32(4);
    for (let n = 0; n < 300; n++) {
      const walls = new Set();
      for (let k = 0; k < 6; k++) walls.add(`${Math.floor(rand() * 4)},${Math.floor(rand() * 4)}`);
      const closes = (x, z) => walls.has(`${x},${z}`);
      // Et punkt på grensen mellom (1, 1) og (2, 1), og hjørnet felles for fire ruter.
      const z = 1 + rand();
      if (!closes(1, 1) && !closes(2, 1)) expect(edgeShade(1, 1, 2, z, closes, K)).toBeCloseTo(edgeShade(2, 1, 2, z, closes, K), 9);
      const open = [[1, 1], [2, 1], [1, 2], [2, 2]].filter(([x, q]) => !closes(x, q));
      const values = open.map(([x, q]) => edgeShade(x, q, 2, 2, closes, K));
      for (const v of values) expect(v).toBeCloseTo(values[0], 9);
      if (open.length) expect(edgeShadeAt(2, 2, closes, K)).toBeCloseTo(values[0], 9);
    }
  });

  it('deler ruten tettere inntil kanter som stenger', () => {
    const r = (list) => list.map((t) => +t.toFixed(6));
    expect(cuts(2, false, false)).toEqual([0, 0.5, 1]);
    expect(cuts(2, true, false)).toEqual(r([0, EDGE.CUT, 0.5, 1]));
    expect(cuts(1, true, true)).toEqual(r([0, EDGE.CUT, 1 - EDGE.CUT, 1]));
    expect(cuts(1, true, true, 0.3)).toEqual([0, 1]); // for kort til kutt
  });

  it('er bakt inn i gulvet, taket og veggene i et lite rom', () => {
    const level = createLevel({ w: 8, h: 8, height: 2.7 });
    for (let x = 2; x <= 4; x++) for (let z = 2; z <= 4; z++) setTile(level, x, z, TILE.FLOOR);
    const s = buildSurfaces(level, null, { subdivide: 2 });
    const lightAt = (mesh, test) => {
      const out = [];
      for (let v = 0; v < mesh.vertexCount; v++) if (test(mesh.pos[v * 3], mesh.pos[v * 3 + 1], mesh.pos[v * 3 + 2])) out.push(mesh.light[v * 3]);
      return out;
    };
    const middle = lightAt(s.floor, (x, y, z) => x === 3.5 && z === 3.5);
    const edge = lightAt(s.floor, (x, y, z) => x === 2 && z === 3.5);
    const corner = lightAt(s.floor, (x, y, z) => x === 2 && z === 2);
    expect(middle[0]).toBe(1);
    expect(edge[0]).toBeCloseTo(1 - K);
    expect(corner[0]).toBeLessThan(edge[0]);
    const foot = lightAt(s.wall, (x, y, z) => y === 0 && x === 3);
    const mid = lightAt(s.wall, (x, y, z) => y > 1 && y < 1.6 && x === 3);
    expect(foot[0]).toBeCloseTo(1 - EDGE.WALL_FOOT);
    expect(mid[0]).toBe(1);
    const nook = lightAt(s.wall, (x, y, z) => x === 2 && z === 2 && y > 1 && y < 1.6);
    expect(Math.min(...nook)).toBeCloseTo(1 - EDGE.CORNER); // loddrett hjørne
  });
});
