// Trampolinene (core/object-catalog-built.js, core/object-walk.js, view3d/walker.js TRAMPOLINE) og trampolineparken
// (gen/trampolines.js): duken gir etter, man spretter høyt – høyere med hopp holdt inne – og parken har alle størrelsene.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, getTile } from '../src/core/level.js';
import { OBJECTS, objectGround } from '../src/core/objects.js';
import { getTheme } from '../src/core/themes.js';
import { ceilingAt } from '../src/core/heights.js';
import { Walker, TRAMPOLINE } from '../src/view3d/walker.js';
import { generateLevel } from '../src/gen/index.js';
import { levelTraits, VARIANTS } from '../src/gen/variants.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { mulberry32 } from '../src/core/rng.js';

const KINDS = ['trampoline', 'trampolinesmall', 'trampolinelong', 'trampolinebig'];
const input = (jumping) => ({ forward: 0, strafe: 0, running: false, jumping, consumeLook: () => [0, 0] });

function room(id = 'trampoline') {
  const level = createLevel({ w: 12, h: 12, theme: 'playroom', height: 8 });
  for (let z = 1; z < 11; z++) for (let x = 1; x < 11; x++) level.tiles[z * level.w + x] = TILE.FLOOR;
  level.objects = [{ id, x: 5, z: 5, rot: 0 }];
  return level;
}

/** Høyeste punkt og antall sprett i løpet av `seconds`, med hopp holdt slik `held(t)` sier. */
function bounce(level, seconds, held) {
  const walker = new Walker();
  walker.reset(level, { x: 5.5, z: 5.5, a: 0 });
  const theme = getTheme('playroom');
  let [top, bounces] = [0, 0];
  for (let t = 0; t < seconds; t += 1 / 60) {
    walker.update(1 / 60, input(held(t)), level, theme);
    top = Math.max(top, walker.floorY);
    if (walker.bounced) bounces++;
    walker.bounced = 0;
  }
  return { top, bounces, walker };
}

describe('trampolinene', () => {
  it('finnes i fire størrelser, alle med en duk man spretter på', () => {
    for (const id of KINDS) {
      expect(OBJECTS[id].walk.bounce, id).toBe(true);
      expect(OBJECTS[id].walk.width).toBe(OBJECTS[id].size[0]);
    }
    const level = room('trampolinelong');
    expect(objectGround(level, 5.5, 7.3)).toMatchObject({ bounce: true }); // fire meter langs forsiden
    expect(objectGround(level, 7, 5.5)).toBeNull(); // to meter bred
  });

  it('duken gir etter når man står på den', () => {
    const { walker } = bounce(room(), 1.5, () => false);
    expect(walker.floorY).toBeCloseTo(OBJECTS.trampoline.walk.top - TRAMPOLINE.SAG, 2);
  });

  it('ett hopp går mye høyere enn fra gulvet, og sprettene dør ut av seg selv', () => {
    const one = bounce(room(), 8, (t) => t > 0.5 && t < 0.6);
    expect(one.top).toBeGreaterThan(1.7);
    expect(one.top).toBeLessThan(2.3);
    expect(one.bounces).toBeGreaterThanOrEqual(1);
    expect(one.walker.vy).toBe(0); // står stille igjen
  });

  it('med hopp holdt inne blir det høyere for hvert sprett, opp til et tak', () => {
    const held = bounce(room(), 14, (t) => t > 0.5);
    const limit = (TRAMPOLINE.MAX * TRAMPOLINE.MAX) / (2 * 9.8);
    expect(held.top).toBeGreaterThan(3);
    expect(held.top).toBeLessThanOrEqual(limit + 0.2);
    expect(held.bounces).toBeGreaterThan(4);
  });
});

describe('trampolineparken', () => {
  it('har alle størrelsene, en binge og høyt under taket, og alt står på gulv', () => {
    for (const [w, h, seed] of [[44, 30, 3], [60, 40, 5], [70, 28, 2]]) {
      const level = generateLevel({ theme: 'playroom', w, h, seed, layout: 'trampolines', traits: levelTraits('playroom', mulberry32(seed), 'bounce') });
      const tramps = level.objects.filter((o) => KINDS.includes(o.id));
      for (const id of KINDS) expect(tramps.some((o) => o.id === id), `${w}×${h}: ${id}`).toBe(true);
      expect(tramps.length).toBeGreaterThan(30);
      expect(tramps.length).toBeLessThan(140);
      for (const o of tramps) expect(getTile(level, o.x, o.z), `${o.id} ${o.x},${o.z}`).toBe(TILE.FLOOR);
      expect(level.tiles.some((t) => t === TILE.WATER)).toBe(true);
      expect(ceilingAt(level, tramps[0].x, tramps[0].z)).toBeGreaterThanOrEqual(6);
    }
  });

  it('er to av lekerommene i Noclip, med hver sin variant', () => {
    const parks = NOCLIP_LEVELS.filter((l) => l.layout === 'trampolines');
    expect(parks.map((l) => l.variant).sort()).toEqual(['bounce', 'glowpark']);
    for (const id of ['bounce', 'glowpark']) expect(VARIANTS.playroom.find((v) => v.id === id).layouts.trampolines).toBeGreaterThanOrEqual(3);
  });
});
