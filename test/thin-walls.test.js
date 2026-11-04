import { describe, expect, it } from 'vitest';
import { createLevel, TILE, getTile } from '../src/core/level.js';
import { generateLevel } from '../src/gen/index.js';
import { fillInterior, thickens, thinWall, labelRegions } from '../src/gen/util.js';

const wall = (level, x, z) => getTile(level, x, z) === TILE.WALL;

/**
 * Andelen vegger mellom to gulvflater som er tykkere enn én rute: for hver veggrute mot gulv, korteste vei gjennom veggen
 * (langs x eller z) til gulv på andre siden. Ytterkanten og veggruter nær en krypegang telles ikke (blokken rundt er massiv
 * med vilje).
 */
function thickShare(level) {
  const nearCrawl = (x, z) => { for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (getTile(level, x + a, z + b) === TILE.CRAWL) return true; return false; };
  let thick = 0, all = 0;
  for (let z = 1; z < level.h - 1; z++) for (let x = 1; x < level.w - 1; x++) {
    if (!wall(level, x, z) || nearCrawl(x, z)) continue;
    let best = Infinity;
    for (const [dx, dz] of [[1, 0], [0, 1]]) for (const s of [1, -1]) {
      if (wall(level, x - s * dx, z - s * dz)) continue;
      let n = 1;
      while (n < 12 && wall(level, x + s * n * dx, z + s * n * dz)) n++;
      const [ex, ez] = [x + s * n * dx, z + s * n * dz];
      if (n < 12 && ex > 0 && ez > 0 && ex < level.w - 1 && ez < level.h - 1) best = Math.min(best, n);
    }
    if (best === Infinity) continue;
    all++;
    if (best > 1) thick++;
  }
  return thick / Math.max(1, all);
}

describe('tynne vegger i Level 0', () => {
  it('et veggstykke stopper før det legger seg inntil en annen vegg på langs', () => {
    const level = createLevel({ theme: 'backrooms', w: 12, h: 12 });
    fillInterior(level);
    expect(thinWall(level, 2, 5, 1, 0, 6)).toBe(6);
    expect(thickens(level, 4, 6)).toBe(false); // én rute inntil er en utstikker, ikke en tykk vegg
    expect(thinWall(level, 2, 6, 1, 0, 6)).toBe(1); // men den neste ville fylt et 2 × 2-felt
    expect(thickens(level, 3, 6)).toBe(true);
    expect(thinWall(level, 6, 6, 0, 1, 3)).toBe(3); // på tvers (T) går fint
    expect(thinWall(level, 3, 10, 1, 0, 4)).toBe(1); // langs ytterveggen: bare den første
  });

  it('det vanlige oppsettet og planløsningene har nesten bare vegger på én rute', () => {
    for (const layout of ['gallery', 'canyon', 'lowrooms']) {
      for (const seed of [1, 2, 3]) {
        const level = generateLevel({ theme: 'backrooms', w: 48, h: 48, seed, layout });
        expect(thickShare(level), `${layout} ${seed}`).toBeLessThan(0.2);
      }
    }
  }, 60000);

  it('alt gulvet i det vanlige oppsettet henger sammen', () => {
    for (const seed of [1, 4, 9]) {
      const { sizes } = labelRegions(generateLevel({ theme: 'backrooms', w: 40, h: 40, seed, layout: 'gallery' }));
      expect(sizes.length, `seed ${seed}`).toBe(1);
    }
  }, 30000);
});
