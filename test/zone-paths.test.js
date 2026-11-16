import { describe, expect, it } from 'vitest';
import { TILE, createLevel } from '../src/core/level.js';
import { railSides } from '../src/core/railings.js';
import { walkReach, connect, openArea, openShare } from '../src/gen/zone-paths.js';
import { addSeams, SEAM } from '../src/gen/zones.js';
import { mulberry32 } from '../src/core/rng.js';
import { fillRect } from '../src/gen/util.js';

// En gang (z 3–5) med en trapp langs bakveggen (z 2) som stiger mot vest til et repos i (1, 2). Foten (x 9) står mot en
// vegg, så trappen kan bare nås fra siden – og der står rekkverket, selv der trinnene er lave (slik det var i Poolrooms).
const Z = 2;
function stairAgainstWall() {
  const level = createLevel({ theme: 'pool', w: 12, h: 8 });
  fillRect(level, 1, Z, 9, 5, TILE.FLOOR);
  for (let x = 2; x <= 9; x++) {
    const i = Z * level.w + x;
    level.tiles[i] = TILE.STAIRS;
    level.meta[i] = 3; // oppover mot vest
    level.floors[i] = (10 - x) * 3; // 0,3 m per trinn
  }
  level.floors[Z * level.w + 1] = 24; // reposet
  return level;
}

describe('veien gjennom et område (gen/zone-paths.js)', () => {
  it('går ikke inn i en trapp fra siden når det står rekkverk der', () => {
    const level = stairAgainstWall();
    expect(railSides(level, 9, Z)).toContainEqual({ dx: 0, dz: 1, kind: 'guard' });
    expect(walkReach(level, 8.5, 4.5, new Set())[Z * level.w + 1]).toBe(0);
    // Fra reposet går man fortsatt ned trappen (ingen rekkverk på for- og bakkant), men ikke ut i gangen.
    const down = walkReach(level, 1.5, Z + 0.5, new Set());
    expect(down[Z * level.w + 9]).toBe(1);
    expect(down[(Z + 1) * level.w + 5]).toBe(0);
  });

  it('graver en vei inn til trappen i stedet', () => {
    const level = stairAgainstWall();
    expect(connect(level, [8.5, 4.5], [1.5, Z + 0.5], [1, 10])).toBe(true);
    expect(walkReach(level, 8.5, 4.5)[Z * level.w + 1]).toBe(1);
  });

  // Tre haller over hverandre, koblet med åpninger nær kantene (som planløsningen «halls» i Level 0), og et rom i den øverste som er
  // stengt fra før. Gangene ved kantene gjør kantene til vegg, og da ble hallene murt inne (nivå 13 i Noclip).
  const CLOSET = 4 * 30 + 14; // (14, 4), inne i rommet
  const halls = () => {
    const level = createLevel({ theme: 'backrooms', w: 30, h: 27 });
    for (const [z0, z1] of [[1, 9], [11, 16], [18, 25]]) fillRect(level, 1, z0, 28, z1, TILE.FLOOR);
    fillRect(level, 2, 10, 3, 10, TILE.FLOOR);
    fillRect(level, 24, 17, 25, 17, TILE.FLOOR);
    fillRect(level, 12, 2, 16, 6, TILE.WALL);
    fillRect(level, 13, 3, 15, 5, TILE.FLOOR);
    return level;
  };

  it('graver fram igjen det gangene ved kantene murte inne (reconnect), men ikke det som var stengt fra før', () => {
    const without = [];
    for (let seed = 1; seed <= 6; seed++) {
      const [plain, fixed] = [halls(), halls()];
      const was = openArea(fixed, 14.5, 13.5);
      expect(was[CLOSET]).toBe(0);
      const a = addSeams(plain, mulberry32(seed));
      const b = addSeams(fixed, mulberry32(seed), { was });
      without.push(openShare(plain, SEAM.S / 2, a.entry + 1.5));
      const reach = openArea(fixed, SEAM.S / 2, b.entry + 1.5);
      const lost = was.filter((v, i) => v && fixed.tiles[i] !== TILE.WALL && !reach[i]).length;
      expect(lost, `frø ${seed}: med`).toBe(0);
      expect(reach[CLOSET], `frø ${seed}: rommet`).toBe(0);
    }
    expect(Math.min(...without), 'uten: hallene murt inne').toBeLessThan(0.7);
  });
});
