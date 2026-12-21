import { describe, it, expect } from 'vitest';
import { createLevel, setTile, TILE, getTile } from '../src/core/level.js';
import { skyCell, openRoof } from '../src/core/sky-cells.js';
import { railSides } from '../src/core/railings.js';
import { TERRACE, terraceSpots, carveTerrace, addTerraces } from '../src/gen/terraces.js';
import { generateLevel } from '../src/gen/index.js';
import { reach } from '../src/gen/safe-change.js';
import { cityAroundSpec } from '../src/world/city-around.js';
import { windowInfo } from '../src/core/windows.js';
import { buildWindows } from '../src/world/windows.js';

function hall(theme = 'office') {
  const level = createLevel({ theme, w: 24, h: 16, height: 3 });
  for (let z = 1; z < 15; z++) for (let x = 1; x < 23; x++) setTile(level, x, z, TILE.FLOOR);
  level.spawn = { x: 12.5, z: 8.5 };
  return level;
}

describe('terraces out into the city (gen/terraces.js)', () => {
  it('finds the stretches of outer wall with a room behind, north and south only', () => {
    const spots = terraceSpots(hall());
    expect(spots.map((s) => s.north).sort()).toEqual([false, true]);
    for (const s of spots) expect(s.len).toBeGreaterThanOrEqual(TERRACE.MIN);
  });

  it('carves open sky with a railing at the edge, a wall with windows and an opening into the room', () => {
    const level = hall();
    carveTerrace(level, { north: true, a: 5, len: 8 });
    for (let x = 5; x < 13; x++) for (let z = 0; z < TERRACE.DEPTH; z++) {
      expect(getTile(level, x, z)).toBe(TILE.FLOOR);
      expect(skyCell(level, z * level.w + x)).toBe(true);
    }
    expect(railSides(level, 7, 0)).toContainEqual({ dx: 0, dz: -1, kind: 'guard' });
    expect(railSides(level, 7, 1)).toEqual([]);
    expect(getTile(level, 9, TERRACE.DEPTH)).toBe(TILE.DOOR);
    expect(level.meta[TERRACE.DEPTH * level.w + 5] & 1).toBe(1); // vinduer i veggen mot rommet
    expect(getTile(level, 4, 1)).toBe(TILE.WALL);
    expect(openRoof(level)).toBe(3);
    expect(openRoof(hall())).toBeNull();
  });

  it('opens the windows towards the terrace through the whole wall, seen from both sides', () => {
    const level = hall();
    carveTerrace(level, { north: true, a: 5, len: 8 });
    const win = windowInfo(level, 5, TERRACE.DEPTH);
    expect(win.n).toEqual([0, 1]); // inn i rommet
    expect(win.through).toBe(true);
    const plain = hall();
    plain.meta[0 * plain.w + 5] |= 1; // et vanlig vindu i ytterveggen
    expect(windowInfo(plain, 5, 0).through).toBe(false);
    // Glasset synes fra begge sider, og lysningen går gjennom veggen: flere flater enn for et vanlig vindu.
    const [a, b] = [buildWindows(level, null), buildWindows(plain, null)];
    const per = (m, n) => m.vertexCount / n;
    const panes = (l) => [...l.meta].filter((m) => m & 1).length;
    expect(per(a.glass, panes(level))).toBe(2 * per(b.glass, panes(plain)));
  });

  it('can be reached from the start, and keeps everything else reachable', () => {
    const level = hall();
    const before = reach(level);
    let terrace = null;
    for (let k = 0; !terrace && k < 20; k++) terrace = addTerraces(level, () => (k * 0.37) % 1 * 0.4);
    expect(terrace).not.toBeNull();
    const after = reach(level);
    const z = terrace.north ? 0 : level.h - 1;
    expect(after[z * level.w + terrace.a]).toBeTruthy();
    for (let i = 0; i < before.length; i++) if (before[i] && level.tiles[i] === TILE.FLOOR) expect(after[i]).toBeTruthy();
  });

  it('never in Level 0 or at the airport', () => {
    for (const theme of ['backrooms', 'airport']) expect(addTerraces(hall(theme), () => 0)).toBeNull();
  });

  it('turns up in generated levels now and then, out into the city', () => {
    let found = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const level = generateLevel({ theme: 'office', w: 40, h: 32, seed });
      if (level.ceilings.some((c, i) => skyCell(level, i))) {
        found++;
        expect(cityAroundSpec(level)).not.toBeNull();
      }
    }
    expect(found).toBeGreaterThan(2);
  });
});
