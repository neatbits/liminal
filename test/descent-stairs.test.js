// Trappene i The Descent (gen/descent-stairs.js): man kommer ned en trapp fra taket i hvert nivå, og utgangene er trapper ned.
import { describe, expect, it } from 'vitest';
import { arrivalStair, stairExits, stairSpot, wellFits, DESCENT_STAIRS } from '../src/gen/descent-stairs.js';
import { nextLevel } from '../src/gen/endless.js';
import { DESCENT, underground } from '../src/gen/descent.js';
import { windows } from '../src/core/windows.js';
import { mulberry32 } from '../src/core/rng.js';
import { TILE, createLevel, setTile, getTile } from '../src/core/level.js';
import { HEADROOM, ceilingAt, groundAt } from '../src/core/heights.js';
import { DOOR, doorInfo } from '../src/core/doors.js';
import { reachableCells } from '../src/gen/tapes.js';
import { storeyCount } from '../src/core/storeys.js';

/** Nivåene The Descent får (view3d/explore.js goDeeper): bare rom, én etasje, litt mindre. */
function descentLevels(n) {
  const out = [];
  let theme = 'backrooms';
  for (let seed = 1; seed <= n; seed++) {
    const next = nextLevel(1 + (seed % 9), theme, mulberry32(seed * 7919), { corridor: 0, floors: false }, DESCENT.SCALE);
    theme = next.level.theme;
    out.push(next.level);
  }
  return out;
}

describe('trappene i The Descent (gen/descent-stairs.js)', () => {
  it('nivåene har bare én etasje (floors: false), så trappen ned fra taket ikke løfter etasjene over', () => {
    for (const level of descentLevels(12)) expect(storeyCount(level), level.theme).toBe(1);
  }, 60000);

  it('man er under jorden: ingen vinduer og ingen glasskuppel', () => {
    let had = 0;
    for (const level of descentLevels(16)) {
      const before = windows(level).length;
      had += before;
      expect(underground(level)).toBeGreaterThanOrEqual(before);
      expect(windows(level).length, level.theme).toBe(0);
      expect(level.covered).toBe(true);
    }
    expect(had, 'nivåene hadde vinduer å ta bort').toBeGreaterThan(0);
  }, 60000);

  it('man starter øverst i en trapp ned fra taket, med blikket ned, og når utgangene derfra', () => {
    const levels = descentLevels(30);
    let placed = 0;
    for (const level of levels) {
      const stair = arrivalStair(level);
      if (!stair) continue;
      placed++;
      const { spawn } = level;
      const top = groundAt(level, spawn.x, spawn.z);
      expect(top, `${level.theme}: øverst i trappen`).toBeGreaterThan(1.5);
      // Blikket ned trappen: fremover (−sin a, −cos a) er dir.
      expect(-Math.sin(spawn.a)).toBeCloseTo(stair.dir[0], 5);
      expect(-Math.cos(spawn.a)).toBeCloseTo(stair.dir[1], 5);
      // Sjakten: hodehøyde over hele trappen, og mørk.
      for (const [x, z] of stair.cells) {
        expect(getTile(level, x, z)).toBe(TILE.STAIRS);
        expect(ceilingAt(level, x, z) - groundAt(level, x + 0.5, z + 0.5)).toBeGreaterThanOrEqual(HEADROOM);
        expect(level.lights[z * level.w + x]).toBe(0);
      }
      // Nederst er det gulv, og utgangene nås fra toppen av trappen.
      const reach = reachableCells(level, spawn.x, spawn.z);
      const exits = stairExits(level);
      expect(exits.length, level.theme).toBeGreaterThan(0);
      for (const e of exits) {
        const [fx, fz] = [e.x - e.out[0], e.z - e.out[1]]; // gulvet foran døren
        expect(reach[fz * level.w + fx], `${level.theme}: utgangen ${e.x},${e.z}`).toBe(1);
        expect(Math.hypot(e.x - spawn.x, e.z - spawn.z)).toBeGreaterThanOrEqual(DESCENT_STAIRS.EXIT_GAP - 1);
      }
    }
    expect(placed / levels.length).toBeGreaterThan(0.85);
  }, 120000);

  it('utgangene blir trapper ned: trappen går inn i massiv vegg, døren står (og stenger) som før, bladet tegnes for seg', () => {
    let fits = 0, total = 0;
    for (const level of descentLevels(20)) {
      const doors = level.tiles.filter((t) => t === TILE.DOOR).length;
      const exits = stairExits(level);
      expect(exits.length, level.theme).toBeGreaterThan(0);
      expect(level.tiles.filter((t) => t === TILE.DOOR).length, `${level.theme}: like mange dører`).toBe(doors);
      for (const e of exits) {
        total++;
        if (wellFits(level, e.x, e.z, e.out)) fits++;
        expect(level.openBacks.has(`${e.x},${e.z},${e.out[0]},${e.out[1]}`)).toBe(true);
        const info = doorInfo(level, e.x, e.z);
        expect(info.oneSided).toBe(true);
        expect(info.state).toBe(DOOR.CLOSED);
        expect(getTile(level, e.x + e.out[0], e.z + e.out[1])).toBe(TILE.WALL); // bak døren: veggen (trappen ses bare gjennom døren)
        expect(getTile(level, e.x - e.out[0], e.z - e.out[1])).not.toBe(TILE.WALL); // foran: rommet
        expect(level.ownLeaves.has(e.i)).toBe(true);
      }
    }
    expect(fits / total, 'trappeoppganger som stikker inn i et rom bak veggen').toBeGreaterThan(0.97);
  }, 60000);

  it('en utgang i en tynn innervegg flyttes dit trappen får plass, og man når den', () => {
    // To rom med en tykk vegg imellom (x = 10–11): en utgang i vestrommets østvegg ville fått trappen inn i østrommet.
    const level = createLevel({ w: 20, h: 12 });
    for (let z = 1; z < 11; z++) for (let x = 1; x < 19; x++) if (x !== 10 && x !== 11) setTile(level, x, z, TILE.FLOOR);
    level.spawn = { x: 3.5, z: 5.5, a: 0 };
    setTile(level, 10, 3, TILE.DOOR);
    level.meta[3 * 20 + 10] = DOOR.CLOSED;
    expect(doorInfo(level, 10, 3).oneSided).toBe(true);
    expect(wellFits(level, 10, 3, [1, 0])).toBe(false);
    const exits = stairExits(level);
    expect(getTile(level, 10, 3)).toBe(TILE.WALL);
    expect(exits.length).toBe(1);
    const [e] = exits;
    expect(wellFits(level, e.x, e.z, e.out)).toBe(true);
    const reach = reachableCells(level, level.spawn.x, level.spawn.z);
    expect(reach[(e.z - e.out[1]) * level.w + e.x - e.out[0]]).toBe(1);
  });

  it('trappen står ikke der den ikke får plass: vegg bak toppen, fritt gulv nedenfor, ingen dør inntil', () => {
    const level = createLevel({ w: 12, h: 12 });
    for (let z = 1; z < 11; z++) for (let x = 1; x < 11; x++) setTile(level, x, z, TILE.FLOOR);
    expect(stairSpot(level, 1, 3, [1, 0])).not.toBeNull(); // mot vestveggen, ned mot øst
    expect(stairSpot(level, 2, 3, [1, 0])).toBeNull(); // gulv bak toppen
    expect(stairSpot(level, 7, 3, [1, 0])).toBeNull(); // for kort før østveggen
    setTile(level, 3, 0, TILE.DOOR); // en dør i nordveggen
    expect(stairSpot(level, 1, 1, [1, 0])).toBeNull(); // døren rett ved trappen
    expect(stairSpot(level, 1, 2, [1, 0])).not.toBeNull(); // en rad lenger ned går det
  });
});
