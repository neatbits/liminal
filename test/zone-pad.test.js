import { describe, expect, it } from 'vitest';
import { createLevel, TILE, getTile } from '../src/core/level.js';
import { needsPad, padLevel } from '../src/gen/zone-pad.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { escalatorRuns } from '../src/core/escalators.js';
import { upperAt } from '../src/core/heights.js';

describe('kant rundt områdene i Noclip (gen/zone-pad.js)', () => {
  it('flytter alt (lag, gjenstander, startpunkt) og legger vegg rundt – bare når noe står der gangene graver', () => {
    const level = createLevel({ theme: 'backrooms', w: 30, h: 20 });
    level.tiles[5 * 30 + 3] = TILE.STAIRS;
    level.objects = [{ id: 'tv', x: 4, z: 5, rot: 0 }];
    level.spawn = { x: 10.5, z: 5.5, a: 0 };
    expect(needsPad(level, SEAM.S)).toBe(true);
    const padded = padLevel(level, SEAM.S);
    expect(padded.w).toBe(30 + 2 * SEAM.S);
    expect(padded.tiles[5 * padded.w + 3 + SEAM.S]).toBe(TILE.STAIRS);
    expect(padded.tiles[5 * padded.w + 3]).toBe(TILE.WALL);
    expect(padded.objects[0].x).toBe(4 + SEAM.S);
    expect(padded.spawn.x).toBe(10.5 + SEAM.S);
    expect(needsPad(padded, SEAM.S)).toBe(false);
    level.tiles[5 * 30 + 3] = TILE.FLOOR;
    expect(needsPad(level, SEAM.S)).toBe(false);
  });

  it('rulletrappene i kjøpesenteret når galleriet – gangen kutter dem ikke', { timeout: 60000 }, () => {
    for (const { depth } of NOCLIP_LEVELS.filter((l) => l.theme === 'mall')) {
      const index = depth - 1;
      const { level } = makeZone({ index });
      const runs = escalatorRuns(level);
      for (const r of runs.filter((r) => r.origin[0] >= SEAM.S && r.origin[0] < level.w - SEAM.S)) { // ikke rulletrappene mellom nivåene (gen/seam-pieces.js)
        const [ox, oz] = [r.origin[0] - (r.dir[0] < 0 ? 1 : 0), r.origin[1] - (r.dir[1] < 0 ? 1 : 0)];
        const [tx, tz] = [ox + r.dir[0] * r.length, oz + r.dir[1] * r.length];
        expect(getTile(level, tx, tz), `nivå ${index + 1}`).toBe(TILE.FLOOR);
        expect(upperAt(level, tx, tz), `nivå ${index + 1}`).toBeCloseTo(r.low + r.rise);
      }
    }
    // Ingen av kjøpesentrene i Noclip har rulletrapp nå (den på 48 ble møbelbutikken, gen/scene-middle.js): sjekken over gjelder
    // de som får en, og test/escalators*.test.js sjekker rulletrappene selv.
  });
});
