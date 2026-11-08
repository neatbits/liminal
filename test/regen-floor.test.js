import { describe, expect, it } from 'vitest';
import { storeyCount, storeyLevel } from '../src/core/storeys.js';
import { walkLevels, storeyEntry } from '../src/core/stairwells.js';
import { reachableCells } from '../src/gen/tapes.js';
import { generateBuilding } from '../src/gen/new-building.js';
import { regenerateStorey } from '../src/gen/regen-floor.js';

/** Man kommer fra starten og opp til øverste etasje (som i new-building.test.js). */
function reachesTop(room) {
  const { levels, wells } = walkLevels(room);
  let start = room.spawn;
  for (let k = 0; k < levels.length - 1; k++) {
    const reach = reachableCells(levels[k], start.x, start.z);
    const well = wells.find((x) => x.k === k);
    const foot = well ? well.run[0] - well.dir[0] - well.dir[1] * room.w : levels[k].ladders[0]?.i;
    if (foot === undefined || !reach[foot]) return false;
    start = storeyEntry(levels, wells, k + 1);
  }
  return true;
}

const building = (theme, seed) => generateBuilding({ theme, w: 40, h: 36, seed, floors: 3 });
const links = (room) => {
  const { levels, wells } = walkLevels(room);
  return wells.length + levels.flatMap((l) => l.ladders).length;
};

describe('Generate/Random for én etasje (gen/regen-floor.js)', () => {
  it.each([0, 1, 2])('etasje %i blir ny, i sitt tema, og man når fortsatt toppen', (k) => {
    for (const [theme, seed] of [['office', 3], ['backrooms', 8], ['hotel', 5]]) {
      const room = building(theme, seed);
      expect(storeyCount(room)).toBe(3);
      const themes = [0, 1, 2].map((j) => storeyLevel(room, j).theme);
      const before = storeyLevel(room, k).tiles.slice();
      const used = regenerateStorey(room, k, 777);
      expect(used, `${theme} ${seed}`).not.toBeNull();
      expect(storeyCount(room)).toBe(3);
      expect([0, 1, 2].map((j) => storeyLevel(room, j).theme)).toEqual(themes);
      expect(storeyLevel(room, k).tiles).not.toEqual(before);
      expect(storeyLevel(room, k).seed).toBe(used);
      expect(links(room), `${theme} ${seed}: én forbindelse mellom hver etasje`).toBe(2);
      expect(reachesTop(room), `${theme} ${seed}`).toBe(true);
    }
  }, 60_000);

  it('samme frø gir samme etasje, og heisene i bygget beholdes', () => {
    const a = building('office', 3), b = building('office', 3);
    a.elevators = b.elevators = [{ x: 4, z: 4, dir: 0 }];
    regenerateStorey(a, 1, 42);
    regenerateStorey(b, 1, 42);
    expect(storeyLevel(a, 1).tiles).toEqual(storeyLevel(b, 1).tiles);
    expect(a.elevators).toEqual([{ x: 4, z: 4, dir: 0 }]);
  }, 30_000);

  it('et bygg med én etasje får bare en ny etasje', () => {
    const room = generateBuilding({ theme: 'office', w: 40, h: 36, seed: 2, floors: 1 });
    expect(regenerateStorey(room, 0, 9)).toBe(9);
    expect(storeyCount(room)).toBe(1);
  });
});
