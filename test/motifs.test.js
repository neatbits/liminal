import { describe, expect, it } from 'vitest';
import { TILE, DOOR_ARCH } from '../src/core/level.js';
import { mulberry32 } from '../src/core/rng.js';
import { ceilingAt } from '../src/core/heights.js';
import { objectFits } from '../src/core/objects.js';
import { generateLevel } from '../src/gen/index.js';
import { reachableCells } from '../src/gen/tapes.js';
import { MOTIFS } from '../src/gen/motifs.js';
import { MOTIF_POOLS, addMotifs, motifWeight } from '../src/gen/motif-pools.js';
import { VARIANTS } from '../src/gen/variants.js';
import { slidePath } from '../src/core/slides.js';

const count = (level, test) => [...level.tiles.keys()].filter((i) => test(i)).length;
const maxCeiling = (l) => Math.max(...[...l.tiles.keys()].filter((i) => l.tiles[i] === TILE.FLOOR).map((i) => ceilingAt(l, i % l.w, Math.floor(i / l.w))));
const minCeiling = (l) => Math.min(...[...l.tiles.keys()].filter((i) => l.tiles[i] === TILE.FLOOR).map((i) => ceilingAt(l, i % l.w, Math.floor(i / l.w))));

// Hva hvert motiv skal ha gjort (før, etter).
const EFFECT = {
  pillarForest: (a, b) => count(b, (i) => b.tiles[i] === TILE.PILLAR) - count(a, (i) => a.tiles[i] === TILE.PILLAR) >= 6,
  waterPillars: (a, b) => count(b, (i) => b.tiles[i] === TILE.PILLAR) - count(a, (i) => a.tiles[i] === TILE.PILLAR) >= 3,
  lowZone: (a, b) => minCeiling(b) < minCeiling(a),
  tallZone: (a, b) => count(b, (i) => b.tiles[i] === TILE.FLOOR && b.ceilings[i] >= 45) > count(a, (i) => a.tiles[i] === TILE.FLOOR && a.ceilings[i] >= 45),
  longHall: (a, b) => count(b, (i) => b.tiles[i] === TILE.FLOOR) - count(a, (i) => a.tiles[i] === TILE.FLOOR) >= 6,
  windowWall: (a, b) => count(b, (i) => b.tiles[i] === TILE.WALL && b.meta[i] & 1) - count(a, (i) => a.tiles[i] === TILE.WALL && a.meta[i] & 1) >= 3,
  archways: (a, b) => count(b, (i) => b.meta[i] & DOOR_ARCH && b.tiles[i] === TILE.DOOR) > count(a, (i) => a.meta[i] & DOOR_ARCH && a.tiles[i] === TILE.DOOR),
};

/** Rommene der motivet kan trekkes: et par frø i hvert tema som har det. */
const rooms = (id) => Object.keys(MOTIF_POOLS).filter((t) => MOTIF_POOLS[t][id]).flatMap((theme) => [3, 9, 15].map((seed) => [theme, seed]));

describe('motivene (gen/motifs.js)', () => {
  it.each(Object.keys(MOTIFS))('%s: virker et sted, stenger aldri noe inne, og alt står fortsatt der det får plass', (id) => {
    let worked = 0;
    for (const [theme, seed] of rooms(id)) {
      const level = generateLevel({ theme, w: 40, h: 32, seed, vary: false });
      const before = structuredClone({ ...level, objects: [...level.objects] });
      const reach = reachableCells(level, level.spawn.x, level.spawn.z);
      if (!MOTIFS[id](level, mulberry32(seed))) continue;
      worked++;
      expect(EFFECT[id](before, level), `${id} i ${theme}`).toBe(true);
      const after = reachableCells(level, level.spawn.x, level.spawn.z);
      const lost = [...level.tiles.keys()].filter((i) => reach[i] && !after[i] && level.tiles[i] === TILE.FLOOR);
      expect(lost, `${id} i ${theme} ${seed}`).toEqual([]);
      for (const o of level.objects) expect(objectFits(level, o), `${id} i ${theme} ${seed}: ${o.id} ${o.x},${o.z}`).toBe(true);
      for (const s of level.slides ?? []) expect(slidePath(level, s).problem, `${id} i ${theme} ${seed}: sklie`).toBeFalsy(); // ingen søyle i banen
    }
    expect(worked, id).toBeGreaterThan(0);
  }, 60000);

  it('Level 0 får aldri vinduer, og kjøpesenteret har ingen motiver', () => {
    expect(MOTIF_POOLS.backrooms.windowWall).toBeUndefined();
    expect(MOTIF_POOLS.mall).toBeUndefined();
    for (const pool of Object.values(MOTIF_POOLS)) for (const id of Object.keys(pool)) expect(MOTIFS).toHaveProperty(id);
  });

  it('variantene peker bare på motiver temaet har, og gjør dem mer sannsynlige', () => {
    for (const [theme, list] of Object.entries(VARIANTS)) {
      for (const v of list) for (const id of Object.keys(v.motifs ?? {})) expect(MOTIF_POOLS[theme], `${theme}/${v.id}`).toHaveProperty(id);
    }
    expect(motifWeight('backrooms', 'pillarForest', { motifs: { pillarForest: 3 }, open: 0 })).toBe(3 * MOTIF_POOLS.backrooms.pillarForest);
    expect(motifWeight('backrooms', 'tallZone', { open: 1 })).toBeGreaterThan(motifWeight('backrooms', 'tallZone', { open: -1 }));
    expect(motifWeight('backrooms', 'windowWall')).toBe(0);
  });

  it('de fleste genererte nivåer får ett til tre motiver fra temaets utvalg', () => {
    let some = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const theme = ['backrooms', 'pool', 'office', 'hotel', 'garage', 'school'][seed % 6];
      const level = generateLevel({ theme, w: 40, h: 32, seed });
      const got = level.motifs ?? [];
      expect(got.length).toBeLessThanOrEqual(3);
      for (const id of got) expect(MOTIF_POOLS[theme]).toHaveProperty(id);
      if (got.length) some++;
    }
    expect(some).toBeGreaterThanOrEqual(18);
  });

  it('addMotifs uten utvalg (kjøpesenteret) gjør ingenting', () => {
    const level = generateLevel({ theme: 'mall', w: 40, h: 32, seed: 1, vary: false });
    expect(addMotifs(level, mulberry32(1))).toEqual([]);
  });
});
