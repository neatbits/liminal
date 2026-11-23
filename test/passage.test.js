import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { blockedPockets, openPassages, reachThing, clearSight, MIN_POCKET } from '../src/gen/passage.js';
import { footShare } from '../src/gen/zone-paths.js';
import { generateLevel } from '../src/gen/index.js';
import { makeZone } from '../src/gen/zones.js';
import { SEAM } from '../src/gen/zone-corridor.js';

/** En gang én rute bred langs z = 2, fra x = 1 til x = len. */
function hall(len) {
  const level = createLevel({ w: len + 2, h: 5 });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 2, x1: len, z1: 2 }), TILE.FLOOR);
  level.spawn = { x: 1.5, z: 2.5 };
  return level;
}
const from = (level) => [level.spawn.x, level.spawn.z];
const big = (level, at = from(level)) => blockedPockets(level, at).parts.filter((p) => p.length >= MIN_POCKET);

describe('møbler som stenger en passasje (gen/passage.js)', () => {
  it('tar bort det som står i en smal gang, så resten av gangen nås', () => {
    const level = hall(10);
    level.objects = [{ id: 'tv', x: 5, z: 2, rot: 0 }];
    expect(big(level)).toHaveLength(1);
    expect(openPassages(level, from(level))).toBe(1);
    expect(level.objects).toHaveLength(0);
    expect(big(level)).toHaveLength(0);
  });

  it('lar en liten lomme bak en gjenstand være', () => {
    const level = hall(7);
    level.objects = [{ id: 'tv', x: 5, z: 2, rot: 0 }]; // bak: x 6–7, to ruter
    expect(openPassages(level, from(level))).toBe(0);
    expect(level.objects).toHaveLength(1);
  });

  it('tar også det som stod oppå', () => {
    const level = hall(12);
    level.objects = [{ id: 'table', x: 5, z: 2, rot: 0 }, { id: 'boombox', x: 5, z: 2, rot: 0 }];
    openPassages(level, from(level));
    expect(level.objects).toHaveLength(0);
  });

  it('sørger for at tingen kan nås: tar bort det som stenger en liten lomme rundt den (som openPassages lar være)', () => {
    const level = hall(10);
    const thing = { id: 'suitcase', x: 10, z: 2, rot: 0 };
    level.objects = [{ id: 'tv', x: 8, z: 2, rot: 0 }, thing]; // bak tv-en: én rute, og så tingen
    expect(openPassages(level, from(level))).toBe(0);
    expect(reachThing(level, from(level), thing)).toBe(1);
    expect(level.objects).toEqual([thing]);
    expect(reachThing(level, from(level), thing)).toBe(0); // nås allerede
  });

  it('nås ikke gjennom en vegg, og det som står ved siden av tingen på gulvet, er ikke noe den står på', () => {
    const level = hall(10);
    expect(clearSight(level, 1.5, 2.5, { x: 9.5, z: 2.5 })).toBe(true);
    expect(clearSight(level, 1.5, 1.5, { x: 9.5, z: 2.5 })).toBe(false); // fra veggen over gangen
    const thing = { id: 'suitcase', x: 10, z: 2, rot: 0 };
    const plant = { id: 'pottedplant', x: 9, z: 2, rot: 0 }; // dekker også tingens rute
    level.objects = [plant, thing];
    expect(reachThing(level, from(level), thing)).toBeGreaterThan(0);
    expect(level.objects).toContain(thing);
    expect(level.objects).not.toContain(plant);
  });

  it('footShare: hvor mye av gulvet man når til fots – lav med et platå uten vei opp', () => {
    const level = createLevel({ w: 12, h: 5 });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 3 }), TILE.FLOOR);
    expect(footShare(level, [1.5, 2.5])).toBe(1);
    for (const i of rectIndices(level, { x0: 6, z0: 1, x1: 10, z1: 3 })) level.floors[i] = 50; // 5 m opp, uten trapp
    expect(footShare(level, [1.5, 2.5])).toBeCloseTo(0.5, 1);
  });

  it('rører ikke det som må stå, men åpner en annen vei', () => {
    // To ganger (z = 1 og z = 3) som møtes i begge ender, med noe midt i hver.
    const level = createLevel({ w: 12, h: 5 });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 3 }), TILE.FLOOR);
    fillTiles(level, rectIndices(level, { x0: 2, z0: 2, x1: 9, z1: 2 }), TILE.WALL);
    level.spawn = { x: 1.5, z: 1.5 };
    const [a, b] = [{ id: 'tv', x: 5, z: 1, rot: 0 }, { id: 'tv', x: 5, z: 3, rot: 0 }];
    level.objects = [a, b];
    openPassages(level, from(level), { keep: (o) => o === a });
    expect(level.objects).toEqual([a]);
    expect(big(level)).toHaveLength(0);
  });

  it('gir ingen stengte deler i genererte nivåer', () => {
    for (const [theme, seed] of [['office', 3], ['hotel', 11], ['airport', 5], ['school', 8], ['basement', 2]]) {
      const level = generateLevel({ theme, seed, w: 40, h: 40 });
      expect(big(level), `${theme} ${seed}`).toHaveLength(0);
    }
  });

  // Nivåene der møblene stengte mest før: kafestolene på flyplassen (25, 62), planter i en gang på isolatet (78).
  it.each([25, 50, 62, 78])('Noclip nivå %i: ingen stengte deler fra inngangen', (depth) => {
    const { level, entry } = makeZone({ index: depth - 1, letter: null });
    const mouth = [0, 1, 2].map((r) => [SEAM.S + 0.5, entry + r + 0.5]);
    expect(big(level, mouth)).toHaveLength(0);
  });
});
