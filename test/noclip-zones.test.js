import { describe, expect, it } from 'vitest';
import { TILE, LIGHT } from '../src/core/level.js';
import { doorInfo } from '../src/core/doors.js';
import { mulberry32 } from '../src/core/rng.js';
import { reachableCells } from '../src/gen/tapes.js';
import { SEAM, zoneLevel, addSeams, zoneOffset, seamWest, seamEast, seamDoorX } from '../src/gen/zones.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';

/** Et område med ganger, som view3d/zones.js lager det. */
function zone(depth, seed, entry = true) {
  const rand = mulberry32(seed);
  const level = zoneLevel(depth, rand);
  return { level, ...addSeams(level, rand, { entry }) };
}

describe('områdene i Noclip', () => {
  it('følger de faste nivåene (gen/noclip-levels.js): Level 0 først, temaet og varianten derfra, og de er lange nok', () => {
    for (let depth = 1; depth <= 5; depth++) {
      const { level } = zone(depth, depth * 11, depth > 1);
      expect(level.theme).toBe(NOCLIP_LEVELS[depth - 1].theme);
      expect(level.variant).toBe(NOCLIP_LEVELS[depth - 1].variant ?? 'classic');
      expect(level.w).toBeGreaterThanOrEqual(SEAM.MIN_W);
    }
    expect(zone(1, 3, false).level.theme).toBe('backrooms');
  }, 60000);

  it('gangene ved kanten er like: tre ruter brede, massiv vegg rundt, samme takhøyde og lamper, og en døråpning ved skjøten', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { level, entry, exit } = zone(2, seed);
      for (const [x0, z] of [[0, entry], [level.w - SEAM.S, exit]]) {
        const door = seamDoorX(level, x0 === 0);
        for (let x = x0; x < x0 + SEAM.S; x++) {
          for (let r = 0; r < level.h; r++) {
            const inside = r >= z && r < z + SEAM.ROWS && (x !== door || r === z + 1);
            const want = !inside ? TILE.WALL : x === door ? TILE.DOOR : TILE.FLOOR;
            expect(level.tiles[r * level.w + x], `${level.theme} ${x},${r}`).toBe(want);
            if (inside && x !== door) expect(level.ceilings[r * level.w + x]).toBe(SEAM.CEIL);
          }
        }
        for (const lx of SEAM.LAMPS) expect(level.lights[(z + 1) * level.w + x0 + lx]).toBe(LIGHT.ON);
      }
    }
  }, 60000);

  it('man kommer seg fra gangen inn til gangen ut, og det finnes ingen dører til ingensteds', () => {
    for (const [seed, depth] of [[5, 11], [6, 14], [7, 16], [8, 29], [9, 26], [10, 41]]) { // basseng, kontor, hotell, skole, senter, sykehus
      const { level, entry, exit } = zone(depth, seed);
      const reach = reachableCells(level, 1.5, entry + 1.5);
      expect(reach[(exit + 1) * level.w + level.w - 2], `${level.theme} seed ${seed}`).toBe(1);
      for (let i = 0; i < level.tiles.length; i++) {
        if (level.tiles[i] === TILE.DOOR) expect(doorInfo(level, i % level.w, Math.floor(i / level.w))?.oneSided).not.toBe(true);
      }
    }
  }, 60000);

  it('neste område ligger slik at gangene ligger nøyaktig oppå hverandre, og skjøten er midt i', () => {
    const a = zone(1, 21, false);
    const b = zone(2, 22);
    const [dx, dz] = zoneOffset(a, b);
    for (let x = 0; x < SEAM.S; x++) {
      for (let r = 0; r < SEAM.ROWS; r++) {
        const want = x !== seamDoorX(b.level, true) ? TILE.FLOOR : r === 1 ? TILE.DOOR : TILE.WALL; // døråpningen på samme sted
        expect(a.level.tiles[(b.entry + r + dz) * a.level.w + x + dx]).toBe(want);
        expect(b.level.tiles[(b.entry + r) * b.level.w + x]).toBe(want);
      }
    }
    expect(seamEast(a.level)).toBeCloseTo(dx + seamWest());
  }, 60000);
});
