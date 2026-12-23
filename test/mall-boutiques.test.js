// Butikkene i kjøpesenteret: ti typer med hvert sitt utseende og hver sin innredning (gen/mall-shops.js), og i Noclip er de
// stengt med glassdør, så man bare ser inn (gen/scene-beds.js, gen/scene-passage.js).
import { describe, expect, it } from 'vitest';
import { TILE, createLevel } from '../src/core/level.js';
import { SHOP_PROFILES, SHOPFRONT, shopfronts } from '../src/core/shopfronts.js';
import { SHOP_INTERIORS, shopInteriorMap } from '../src/core/shop-interiors.js';
import { FINISH } from '../src/core/finishes.js';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { SHOP_OBJECTS } from '../src/core/object-catalog-shops.js';
import { levelFromJSON, levelToJSON, encodeLevel, decodeLevel } from '../src/core/serialize.js';
import { dressShop, SHOP_ITEMS } from '../src/gen/mall-shops.js';
import { generateLevel } from '../src/gen/index.js';
import { reachableCells } from '../src/gen/tapes.js';
import { zoneLevel } from '../src/gen/zones.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';

const SHOP = { x0: 2, x1: 10, z0: 2, z1: 7, front: 8 };

/** Et rom med én butikk i nord (glassfronten i rad 8) og en gang foran. */
function oneShop(style) {
  const l = createLevel({ theme: 'mall', w: 13, h: 13, height: 4 });
  for (let x = 2; x <= 10; x++) {
    for (let z = 2; z <= 7; z++) [l.tiles[z * l.w + x], l.finish[z * l.w + x]] = [TILE.FLOOR, FINISH.TILES];
    for (let z = 9; z <= 11; z++) l.tiles[z * l.w + x] = TILE.FLOOR;
    l.meta[8 * l.w + x] = SHOPFRONT | (style << 2);
  }
  l.objects = [];
  dressShop(l, SHOP, style);
  return l;
}
const STYLES = SHOP_PROFILES.map((p, style) => [p.kind, style]);

describe('the ten kinds of shop', () => {
  it('each have their own floor and wall', () => {
    expect(SHOP_INTERIORS.length).toBe(SHOP_PROFILES.length);
    const { floor, wall } = { floor: SHOP_INTERIORS.map((s) => s.floor), wall: SHOP_INTERIORS.map((s) => s.wall) };
    expect(new Set(floor.map((f) => JSON.stringify(f))).size).toBe(SHOP_PROFILES.length);
    expect(new Set(wall.map((w) => JSON.stringify(w))).size).toBe(SHOP_PROFILES.length);
  });

  it.each(STYLES)('%s: is furnished with things that fit, and differs from the others', (kind, style) => {
    const l = oneShop(style);
    expect(l.objects.length).toBeGreaterThan(5);
    for (const o of l.objects) {
      expect(OBJECTS[o.id], o.id).toBeTruthy();
      expect(objectFits(l, o), `${kind}: ${o.id}`).toBe(true);
      expect(l.finish[o.z * l.w + o.x], o.id).toBe(FINISH.TILES);
    }
    const own = (s) => [...new Set(oneShop(s).objects.map((o) => o.id))].sort().join();
    for (const [, other] of STYLES) if (other !== style) expect(own(other)).not.toBe(own(style));
  });

  it.each(STYLES)('%s: keeps its identity through files and links', async (_, style) => {
    const l = oneShop(style);
    for (const copy of [levelFromJSON(levelToJSON(l)), await decodeLevel(await encodeLevel(l))]) {
      expect(shopfronts(copy).map((s) => s.style)).toEqual([style]);
      expect(shopInteriorMap(copy)[4 * l.w + 5]).toBe(style + 1);
    }
  });

  it('uses all the new furniture', () => {
    const used = new Set(STYLES.flatMap(([, s]) => oneShop(s).objects.map((o) => o.id)));
    for (const id of Object.keys(SHOP_OBJECTS)) {
      expect(SHOP_ITEMS).toContain(id);
      expect(used.has(id), id).toBe(true);
    }
  });

  it('stays well within the object limit in a large mall', () => {
    for (const seed of [3, 11]) expect(generateLevel({ theme: 'mall', w: 64, h: 44, seed }).objects.length).toBeLessThan(400);
  });
});

describe('shops in Noclip', () => {
  it('are closed behind glass on every level: lit, furnished, all ten unique, and never entered', () => {
    const seen = {}, styles = [];
    for (const { depth, theme } of NOCLIP_LEVELS) {
      if (theme !== 'mall') continue;
      const l = zoneLevel(depth, () => 0.5);
      const fronts = shopfronts(l);
      if (!fronts.length) continue;
      seen[depth] = fronts.length;
      const reach = reachableCells(l, l.spawn.x, l.spawn.z);
      for (const s of fronts) {
        styles.push(s.style);
        const cells = Array.from({ length: s.x1 - s.x0 + 1 }, (_, i) => s.x0 + i);
        const inside = (z) => cells.map((x) => (s.z - s.n * z) * l.w + x);
        expect(cells.every((x) => l.tiles[s.z * l.w + x] === TILE.WALL), `level ${depth}: glass all the way`).toBe(true);
        expect([1, 2, 3, 4, 5].flatMap(inside).some((i) => reach[i]), `level ${depth}: closed`).toBe(false);
        expect([1, 2, 3, 4, 5].flatMap(inside).some((i) => l.lights[i]), `level ${depth}: lit`).toBe(true);
      }
    }
    expect(seen).toEqual({ 8: 5, 19: 5 });
    expect(new Set(styles).size).toBe(SHOP_PROFILES.length);
  });
});
