// Engrosbutikken på nivå 51 i Noclip (gen/market-hall.js), varene i supermarkedet (core/object-catalog-market.js) og lyset i de
// høye, håndbygde salene (gen/craft-kit.js HANG).
import { describe, expect, it } from 'vitest';
import { LIGHT, TILE } from '../src/core/level.js';
import { floorAt } from '../src/core/heights.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { MARKET_OBJECTS } from '../src/core/object-catalog-market.js';
import { getTheme } from '../src/core/themes.js';
import { craftLevel, HANG, TALL } from '../src/gen/craft-kit.js';
import { generateLevel } from '../src/gen/index.js';
import { MARKET } from '../src/gen/market-hall.js';
import { reachableCells } from '../src/gen/tapes.js';
import { zoneLevel } from '../src/gen/zones.js';
import { createLightField } from '../src/world/lighting.js';

const count = (level, id) => level.objects.filter((o) => o.id === id).length;

describe('engrosbutikken på nivå 51', () => {
  const level = zoneLevel(51, () => 0.5);

  it('har fulle reoler, kjøl, frys, pallreoler og kasser, og alt får plass', () => {
    expect(level.theme).toBe('supermarket');
    expect(count(level, 'marketaisle')).toBeGreaterThan(35);
    for (const id of ['chillerwall', 'freezerdoors', 'palletracktall']) expect(count(level, id), id).toBeGreaterThan(10);
    expect(count(level, 'checkout')).toBe(6);
    for (const o of level.objects) expect(objectFits(level, o), `${o.id} ${o.x},${o.z}`).toBe(true);
  });

  it('kan gås fra inngangen til veggen ut, også i alle gangene', () => {
    const reach = reachableCells(level, level.spawn.x, level.spawn.z);
    for (const z of MARKET.AISLES) expect(reach[z * level.w + 30], `gangen i rad ${z}`).toBeTruthy();
    expect(reach[17 * level.w + level.w - 10]).toBeTruthy();
  });

  it('har én mørk gang med ett lys som blinker', () => {
    const row = Array.from({ length: level.w }, (_, x) => level.lights[MARKET.DARK * level.w + x]);
    expect(row.filter((l) => l === LIGHT.BROKEN).length).toBeGreaterThan(3);
    expect(row.filter((l) => l === LIGHT.FLICKER).length).toBe(1);
  });
});

describe('varene i supermarkedet', () => {
  it('er brukt på nivå 51 eller 99, eller i de genererte supermarkedene', () => {
    const used = new Set([51, 99].flatMap((d) => zoneLevel(d, () => 0.5).objects.map((o) => o.id)));
    for (const id of Object.keys(MARKET_OBJECTS)) {
      expect(OBJECTS[id].label, id).toBeTruthy();
      expect(used.has(id), id).toBe(true);
    }
    const shop = generateLevel({ theme: 'supermarket', w: 50, h: 36, seed: 3, layout: 'aisles' });
    expect(count(shop, 'marketaisle')).toBeGreaterThan(8);
  });
});

describe('lyset i de høye, håndbygde salene', () => {
  it('bakes fra lavere over gulvet når salen er høy, ellers fra taket', () => {
    expect(craftLevel({ theme: 'office', height: TALL + 1 }).level.hang).toBe(HANG);
    expect(craftLevel({ theme: 'office', height: 3 }).level.hang).toBeUndefined();
  });

  it.each([17, 37, 51, 57, 80, 84])('nivå %i har ikke svart gulv', (depth) => {
    const level = zoneLevel(depth, () => 0.5);
    const field = createLightField(level, getTheme(level.theme));
    const seen = [];
    for (let i = 0; i < level.tiles.length; i += 13) {
      if (level.tiles[i] !== TILE.FLOOR) continue;
      const [x, z] = [i % level.w, Math.floor(i / level.w)];
      const [r, g, b, ...flick] = field.sample(x + 0.5, floorAt(level, x, z) + 0.01, z + 0.5, 0, 1, 0);
      seen.push((r + g + b) / 3 + flick.reduce((a, c) => a + c, 0));
    }
    seen.sort((a, b) => a - b);
    expect(seen[seen.length >> 1]).toBeGreaterThan(0.07); // før: 0,00–0,05
  });
});
