// Veggtoppene (world/caps.js) over en krypegang: aldri inne i gangen, heller ikke på hevet gulv (salen med bakke ned i Level 0).
import { describe, it, expect } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { ceilingAt, floorAt } from '../src/core/heights.js';
import { addCaps } from '../src/world/caps.js';

/** En hall på hevet gulv (2,8 m, tak 5,7 m) med en massiv blokk og en krypegang tvers gjennom den. */
function raisedCrawl() {
  const l = createLevel({ theme: 'backrooms', w: 14, h: 12, height: 2.9 });
  for (let z = 1; z < 11; z++) {
    for (let x = 1; x < 13; x++) {
      const i = z * l.w + x;
      const block = z >= 3 && z <= 8 && x >= 4 && x <= 9;
      l.tiles[i] = block ? (x === 6 ? TILE.CRAWL : TILE.WALL) : TILE.FLOOR;
      if (l.tiles[i] !== TILE.WALL) l.floors[i] = 28;
      if (l.tiles[i] === TILE.FLOOR) l.ceilings[i] = 57;
    }
  }
  return l;
}

describe('veggtoppene over en krypegang', () => {
  it('ligger aldri inne i gangen, og ingen sprang står på tvers av den', () => {
    const l = raisedCrawl();
    expect(floorAt(l, 6, 5)).toBeCloseTo(2.8);
    const quads = [];
    const mesh = { quad: (...args) => quads.push(args.slice(0, 4).map(([x, y, z]) => [x, y, z])) }; // det siste er normalen
    addCaps(l, { caps: mesh, mass: mesh });
    const inside = quads.filter((q) => {
      const [x0, x1] = [Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0]))];
      const [z0, z1] = [Math.min(...q.map((p) => p[2])), Math.max(...q.map((p) => p[2]))];
      const [y0, y1] = [Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))];
      // Flaten berører gangens indre: over x 6–7 og z 3–9 (strengt innenfor i minst én retning), mellom gulvet og taket i den.
      const over = x1 > 6 && x0 < 7 && z1 > 3 && z0 < 9 && (x1 - x0 > 0 || (x0 > 6 && x0 < 7)) && (z1 - z0 > 0 || (z0 > 3 && z0 < 9));
      return over && y0 < ceilingAt(l, 6, 5) - 1e-6 && y1 > floorAt(l, 6, 5) + 1e-6;
    });
    expect(inside).toEqual([]);
    // Heller ikke i veggen ved siden av gangen (den skinte gjennom fugen langs gulvet): ingen topp under taket i gangen der.
    const beside = quads.filter((q) => q.every((p) => p[1] === q[0][1]) && q.every((p) => p[0] >= 5 && p[0] <= 8 && p[2] >= 3 && p[2] <= 9));
    expect(beside.length).toBeGreaterThan(0);
    for (const q of beside) expect(q[0][1]).toBeGreaterThanOrEqual(ceilingAt(l, 6, 5) - 1e-6);
    expect(quads.length).toBeGreaterThan(0);
  });
});
