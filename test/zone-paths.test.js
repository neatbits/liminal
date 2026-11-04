import { describe, expect, it } from 'vitest';
import { TILE, createLevel } from '../src/core/level.js';
import { railSides } from '../src/core/railings.js';
import { walkReach, connect } from '../src/gen/zone-paths.js';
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
});
