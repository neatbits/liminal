import { describe, it, expect } from 'vitest';
import { createLevel, setTile, TILE } from '../src/core/level.js';
import { CITY_AROUND, cityAroundSpec, outerWindow } from '../src/world/city-around.js';
import { cityLayout } from '../src/world/flight-city.js';
import { OPEN } from '../src/core/sky-cells.js';

// Et lite rom: gulv innenfor en vegg langs kanten, med et vindu i nordveggen om `window`.
function room({ theme = 'office', window = true, ...extra } = {}) {
  const level = createLevel({ theme, w: 10, h: 8 });
  for (let z = 1; z < 7; z++) for (let x = 1; x < 9; x++) setTile(level, x, z, TILE.FLOOR);
  if (window) level.meta[0 * level.w + 4] |= 1;
  return Object.assign(level, extra);
}

describe('city around', () => {
  it('finds a window in the outer wall', () => {
    expect(outerWindow(room())).toBe(true);
    expect(outerWindow(room({ window: false }))).toBe(false);
  });

  it('puts a room with outer windows on a floor of a tower in the city', () => {
    const spec = cityAroundSpec(room());
    expect(spec.ground).toBe(CITY_AROUND.GROUND);
    expect(spec.keep).toEqual([[0, 0, 9, 7]]);
    // Tårnet går fra gatene til like under gulvet.
    const [x0, y0, z0, x1, y1, z1, kind] = spec.blocks[0];
    expect([x0, z0, x1, z1, kind]).toEqual([0, 0, 10, 8, 1]);
    expect(y0).toBe(CITY_AROUND.GROUND);
    expect(y1).toBeLessThan(0);
    expect(spec.top).toBeGreaterThan(2);
    expect(spec.origin).toEqual([0, 0]);
  });

  it('needs a window that looks out', () => {
    expect(cityAroundSpec(room({ window: false }))).toBeNull();
  });

  it('clads a Noclip neighbour as a building, open towards the room, so nobody looks into it from outside', () => {
    const spec = cityAroundSpec(room(), [0], { near: [{ at: [-30, 0, 4], w: 32, h: 20, clad: { top: 5, cut: 2, west: true } }] });
    const clad = spec.blocks.find((b) => b.open);
    expect(clad.open).toBe(1); // siden mot rommet (+x) står åpen
    expect(clad[0]).toBeLessThan(-30);
    expect(clad[3]).toBe(2); // til skjøten, ikke inn i rommet
    expect(clad[2]).toBeLessThan(4);
    expect(clad[5]).toBeGreaterThan(24);
    expect(clad[1]).toBeLessThan(0);
    expect(clad[4]).toBeGreaterThan(5);
    const eastSpec = cityAroundSpec(room(), [0], { near: [{ at: [6, 0, 0], w: 30, h: 8, clad: { top: 5, cut: 8, west: false, gap: [-0.1, 2.7, 2, 5] } }], span: [2, 8] });
    const east = eastSpec.blocks.find((b) => b.open);
    expect([east.open, east[0]]).toEqual([-1, 8]);
    expect(east.gap).toEqual([-0.1, 2.7, 2, 5]);
    expect(clad.gap).toEqual([-0.05, spec.shell.top, 0, 8]);
    expect(clad[1]).toBeLessThanOrEqual(-4);
    // Naboens tårn klippes ved skjøten (cut) så det aldri stikker inn i rommets bassengvegger under vann.
    expect(spec.blocks[1][3]).toBe(2);
    expect(eastSpec.blocks[0][0]).toBe(2);
    expect(eastSpec.blocks[0][3]).toBe(8);
    expect(eastSpec.blocks[1][0]).toBe(8);
  });

  it('also stands around a room that only looks out from a terrace (the windows there face the terrace)', () => {
    const level = room({ window: false });
    for (let x = 1; x < 9; x++) level.ceilings[1 * level.w + x] = OPEN;
    expect(cityAroundSpec(level)).not.toBeNull();
  });

  it('keeps the views that are something else on purpose', () => {
    for (const view of ['airport', 'store', 'alpine', 'skybridge']) expect(cityAroundSpec(room({ view }))).toBeNull();
    expect(cityAroundSpec(room({ theme: 'airport' }))).toBeNull();
    expect(cityAroundSpec(room({ flight: {} }))).toBeNull();
  });

  it('can be switched off or given a seed', () => {
    expect(cityAroundSpec(room({ city: false }))).toBeNull();
    expect(cityAroundSpec(room({ city: { seed: 5 } })).origin).toEqual([5 * CITY_AROUND.SEED_STEP, 0]);
  });

  it('stands among its neighbours in one city', () => {
    const spec = cityAroundSpec(room(), [0], { origin: [100, 4], near: [{ at: [7, -3, 2], w: 20, h: 12 }] });
    expect(spec.origin).toEqual([100, 4]);
    expect(spec.keep[1]).toEqual([7, 2, 26, 13]);
    expect(spec.blocks[1]).toEqual([7, CITY_AROUND.GROUND, 2, 27, -3.05, 14, 1]);
  });

  it('reaches the roof of the storeys above', () => {
    const one = cityAroundSpec(room());
    const two = cityAroundSpec(room(), [0, 4]);
    expect(two.top).toBeGreaterThanOrEqual(one.top);
  });
});

describe('the city around a landscape', () => {
  it('stands as a ring beyond the fence of the meadow, with no tower under it', () => {
    const spec = cityAroundSpec(room({ theme: 'meadow', window: false }));
    const r = CITY_AROUND.RING;
    expect(spec.ring).toBe(true);
    expect(spec.blocks).toEqual([]);
    expect(spec.keep).toEqual([[-r, -r, 10 + r, 8 + r]]);
    const city = cityLayout(spec, [10, 8]);
    const gap = (q) => Math.max(-r - q[3], q[0] - (10 + r), -r - q[5], q[2] - (8 + r)); // utenfor ringen: > 0
    expect(city.boxes.length).toBeGreaterThan(50);
    for (const q of city.boxes.filter((b) => b[6] === 0)) expect(gap(q)).toBeGreaterThan(0);
  });

  it('not around the rare landscapes, which are worlds of their own', () => {
    for (const theme of ['sea', 'dunes', 'whiteout']) expect(cityAroundSpec(room({ theme, window: false }))).toBeNull();
  });
});

describe('one city for the zones in a row', () => {
  it('two rooms side by side get the same buildings in the city', () => {
    const [a, b] = [cityAroundSpec(room()), cityAroundSpec(room(), [0], { origin: [300, 0] })];
    const far = (boxes, dx) => new Set(boxes.filter((q) => q[6] === 0 && q[2] > 400).map((q) => [q[0] + dx, q[2], q[3] + dx, q[5]].map((v) => v.toFixed(2)).join()));
    const [la, lb] = [cityLayout(a, [10, 8]), cityLayout(b, [10, 8])];
    const [sa, sb] = [far(la.boxes, 0), far(lb.boxes, 300)];
    const shared = [...sa].filter((k) => sb.has(k));
    expect(shared.length).toBeGreaterThan(sa.size / 3);
  });
});
