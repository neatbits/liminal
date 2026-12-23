import { describe, it, expect } from 'vitest';
import { portalWedge, onlyThroughSeam, zoneBox, inZoneBox, nearSeam } from '../src/view3d/zone-sight.js';
import { createLevel } from '../src/core/level.js';

describe('naboene i Noclip gjennom gangen (view3d/zone-sight.js)', () => {
  it('kilen tar med alt en rett linje gjennom åpningen kan treffe, på begge sider', () => {
    for (const side of [1, -1]) {
      const [x, z, at, z0, z1] = [10, 12, 10 + 20 * side, 9, 12];
      const inside = portalWedge(x, z, at, z0, z1, side);
      for (let k = 0; k <= 10; k++) for (const far of [1.01, 1.5, 4]) {
        const pz = z0 + ((z1 - z0) * k) / 10;
        expect(inside(x + (at - x) * far, z + (pz - z) * far, 0.01)).toBe(true);
      }
      expect(inside(x + 40 * side, z + 8, 1)).toBe(false);
      expect(inside(x + 40 * side, z - 12, 1)).toBe(false);
      expect(inside(x + 40 * side, z + 8, 9)).toBe(true); // stor nok til å nå inn i kilen
    }
  });

  it('ved og forbi åpningen velges ingenting bort', () => {
    expect(portalWedge(19, 12, 20, 9, 12, 1)).toBe(null);
    expect(portalWedge(25, 12, 20, 9, 12, 1)).toBe(null);
  });

  it('uten vinduer synes naboen bare gjennom gangen; med vinduer bare når byen kler den inn', () => {
    const zone = { level: createLevel({ w: 20, h: 20 }) };
    const here = { level: createLevel({ w: 20, h: 20 }), looksOut: false, world: { city: null } };
    expect(onlyThroughSeam(here, zone)).toBe(true);
    expect(onlyThroughSeam({ ...here, looksOut: true }, zone)).toBe(false);
    expect(onlyThroughSeam({ ...here, looksOut: true, world: { city: {} } }, zone)).toBe(true);
    expect(onlyThroughSeam({ ...here, looksOut: true, world: { city: {} } }, { level: { ...zone.level, flight: {} } })).toBe(false);
  });

  it('esken går fra skjøten inn til skjøten ut', () => {
    const level = createLevel({ w: 50, h: 30 });
    const [x0, , z0, x1, , z1] = zoneBox({ level, entry: 10, exit: 12, last: false });
    expect([x0, z0, x1, z1]).toEqual([3, -1, 47, 31]);
  });

  it('kameraet inni eller tett inntil naboens eske skjuler ikke naboen (unngår blinking i skjøten)', () => {
    const box = [3, -8, -1, 67, 7, 27];
    expect(inZoneBox(box, [-62, 8], 2, { x: 5.0, y: 3.6, z: 25.5 })).toBe(true);
    expect(inZoneBox(box, [-62, 8], 2, { x: 5.5, y: 3.6, z: 25.5 })).toBe(true);
    expect(inZoneBox(box, [-62, 8], 2, { x: 6.5, y: 3.6, z: 25.5 })).toBe(false);
  });

  it('kameraet nær skjøtåpningen holder nærmeste nabo synlig uten GPU-okklusjon', () => {
    const here = { level: createLevel({ w: 58, h: 30 }), entry: 14, exit: 15, seams: { inn: 'stairs', out: 'stairs' } };
    expect(nearSeam(here, true, { x: 46, z: 16.5 })).toBe(true);
    expect(nearSeam(here, true, { x: 52, z: 16.5 })).toBe(true);
    expect(nearSeam(here, true, { x: 30, z: 16.5 })).toBe(false);
    expect(nearSeam(here, false, { x: 8, z: 15.5 })).toBe(true);
  });
});
