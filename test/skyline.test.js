import { describe, it, expect } from 'vitest';
import { skylineProfile, skylineFor, windowSide, SKYLINE } from '../src/world/skyline.js';
import { createLevel, TILE } from '../src/core/level.js';
import { paintWindows } from '../src/core/windows.js';

const { BINS, SLICES } = SKYLINE;
/** Toppen av byen per bin (rad), −1 der det ikke står noe. */
function tops(p) {
  return Array.from({ length: BINS }, (_, b) => {
    let top = -1;
    for (let k = 0; k < SLICES; k++) top = Math.max(top, p.slices[(k * BINS + b) * 4]);
    return top;
  });
}

function room(theme, north, south = 0) {
  const level = createLevel({ theme, w: 20, h: 12, height: 4 });
  for (let z = 1; z < 11; z++) for (let x = 1; x < 19; x++) level.tiles[z * 20 + x] = TILE.FLOOR;
  paintWindows(level, Array.from({ length: north }, (_, i) => [i + 2, 0]), true);
  paintWindows(level, Array.from({ length: south }, (_, i) => [i + 2, 11]), true);
  return level;
}

describe('skyline profile', () => {
  const far = skylineProfile({ dist: 2200 });

  it('covers the city, with slices ordered near to far and rising', () => {
    const t = tops(far);
    expect(t.filter((v) => v > 0).length).toBeGreaterThan(BINS * 0.9);
    expect(far.az[0]).toBeLessThan(0);
    expect(far.az[1]).toBeGreaterThan(0);
    for (let b = 0; b < BINS; b += 7) {
      let [prev, n] = [-Infinity, 0];
      for (let k = 0; k < SLICES; k++) {
        const [top, dist] = far.slices.subarray((k * BINS + b) * 4, (k * BINS + b) * 4 + 2);
        if (top < -0.5) continue;
        expect(top).toBeGreaterThan(prev);
        expect(dist).toBeGreaterThan(1000);
        [prev, n] = [top, n + 1];
      }
      if (t[b] > 0) expect(n).toBeGreaterThan(0);
    }
  });

  it('stands low on the horizon far away and rises nearer', () => {
    const max = (p) => Math.max(...tops(p));
    expect(max(far)).toBeGreaterThan(0.04); // muren over byen
    expect(max(far)).toBeLessThan(0.15);
    const near = skylineProfile({ dist: 1300 });
    expect(max(near)).toBeGreaterThan(max(far) * 1.4);
    expect(near.az[1] - near.az[0]).toBeGreaterThan(far.az[1] - far.az[0]);
  });

  it('shows the long wall broadside from the east and end-on from the south', () => {
    // Fra øst ligger muren tvers over: mange binner har den høye toppen. Fra sør er den én smal skive.
    const high = (p) => tops(p).filter((v) => v > 0.06).length;
    expect(high(skylineProfile({ dist: 2200, side: Math.PI / 2 }))).toBeGreaterThan(high(far) * 3);
  });

  it('is the same city every time, and changes a little with the seed', () => {
    expect(skylineProfile({ dist: 2200 }).slices).toEqual(far.slices);
    const [a, b] = [tops(skylineProfile({ dist: 2200, seed: 4 })), tops(far)];
    const changed = a.filter((v, i) => Math.abs(v - b[i]) > 0.001).length;
    expect(changed).toBeGreaterThan(BINS * 0.05); // litt annerledes …
    const close = a.filter((v, i) => Math.abs(v - b[i]) < 0.012).length;
    expect(close).toBeGreaterThan(BINS * 0.7); // … men fortsatt samme by
  });

  it('keeps red warning lights on top of what they stand on, above the buildings in front', () => {
    expect(far.lights.length).toBe(SKYLINE.LIGHTS);
    const t = tops(far), step = (far.az[1] - far.az[0]) / BINS;
    for (const [az, el, dist] of far.lights) {
      expect(az).toBeGreaterThan(far.az[0]);
      expect(az).toBeLessThan(far.az[1]);
      expect(dist).toBeGreaterThan(1500);
      expect(el).toBeGreaterThan(t[Math.floor((az - far.az[0]) / step)] - 0.0045);
    }
  });
});

describe('skylineFor', () => {
  it('puts the city out from the wall with most windows', () => {
    expect(windowSide(room('airport', 8, 2))).toEqual([0, -1]);
    expect(windowSide(room('airport', 2, 8))).toEqual([0, 1]);
    expect(windowSide(room('airport', 0))).toBeNull();
    const spec = skylineFor(room('airport', 8, 2), 'airport');
    expect(spec.dir[1]).toBeLessThan(-Math.cos(SKYLINE.TURN) + 1e-9); // mot nord, høyst TURN til siden
    expect(spec.dist).toBeGreaterThan(1000);
  });

  it('is on by default only at the airport, and the level decides elsewhere', () => {
    expect(skylineFor(room('office', 6), 'office')).toBeNull();
    const office = room('office', 6);
    office.skyline = { dist: 3000, turn: 0, side: 1, seed: 3 };
    expect(skylineFor(office, 'office')).toEqual({ dir: [0, -1], dist: 3000, clarity: 1, side: 1, seed: 3 });
    const off = room('airport', 6);
    off.skyline = false;
    expect(skylineFor(off, 'airport')).toBeNull();
    expect(skylineFor(room('airport', 0), 'airport')).toBeNull(); // ingen vinduer
    expect(skylineFor(null, 'airport')).toBeNull();
  });

  it('varies from room to room but stays the same for one room', () => {
    const [a, b] = [room('airport', 8), room('airport', 8)];
    b.tiles[5 * 20 + 5] = TILE.WALL;
    expect(skylineFor(a, 'airport')).toEqual(skylineFor(room('airport', 8), 'airport'));
    expect(skylineFor(a, 'airport').seed).not.toBe(skylineFor(b, 'airport').seed);
  });
});
