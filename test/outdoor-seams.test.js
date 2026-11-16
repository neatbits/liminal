// Gangene inn og ut av utendørsområdene i Noclip (gen/zones.js shedFront): skurene rundt dem skal ikke stikke opp, og bakken
// utenfor kartet skal ikke bli mørk der de står.
import { describe, expect, it } from 'vitest';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { buildSurfaces } from '../src/world/surfaces.js';
import { buildOutdoorGround } from '../src/world/outdoor-ground.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { getTheme } from '../src/core/themes.js';
import { TILE } from '../src/core/level.js';

describe('skurene ved gangene i utendørsområdene', () => {
  it('stemningen legger ingen krypeganger ute i feltet (en massiv blokk uten tak sto som et tårn på parkeringsplassen og i dynene)', () => {
    for (const plan of NOCLIP_LEVELS.filter((l) => getTheme(l.theme).outdoor)) {
      const { level } = makeZone({ index: plan.depth - 1 });
      const field = [...level.tiles.keys()].filter((i) => level.tiles[i] === TILE.CRAWL && i % level.w > SEAM.S && i % level.w < level.w - SEAM.S - 1);
      expect(field, `nivå ${plan.depth} (${plan.theme})`).toEqual([]);
    }
  }, 120000);

  it('blokken rundt en krypegang er ikke høyere enn skuret, selv med høyt «tak» over feltet (parkeringsplassen, nivå 49)', () => {
    const { level, entry } = makeZone({ index: 48, letter: 48 });
    expect(level.height).toBeGreaterThan(5); // feltet har høyt «tak» (lyktene)
    const meshes = buildSurfaces(level, null);
    for (const key of ['wall', 'mass', 'caps']) {
      const p = meshes[key].pos;
      for (let i = 0; i < p.length; i += 3) {
        if (p[i] > SEAM.S + 2 || Math.abs(p[i + 2] - entry - 1.5) > 5) continue;
        expect(p[i + 1], `${key} ved ${p[i].toFixed(1)}, ${p[i + 2].toFixed(1)}`).toBeLessThan(4);
      }
    }
  });

  it('bakken utenfor kartet henter lyset inne i feltet, aldri i kanten der skurene står (dynene, nivå 90)', () => {
    const { level } = makeZone({ index: 89, letter: 89 });
    const seen = [];
    const field = { sample: (x, y, z) => (seen.push([x, z]), [1, 1, 1, 0, 0, 0, 0]) };
    expect(buildOutdoorGround(level, field).groundFar.vertexCount).toBeGreaterThan(0);
    for (const [x, z] of seen) {
      expect(x).toBeGreaterThan(level.edge);
      expect(x).toBeLessThan(level.w - level.edge);
      expect(z).toBeGreaterThan(1);
      expect(z).toBeLessThan(level.h - 1);
    }
  });
});
