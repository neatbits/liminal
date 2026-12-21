// Gatene i betongbyen (world/city-streets.js): byggene står bak fortauet, lyktene og trærne står på fortauet og ikke i noe bygg, og to
// Noclip-områder som står i den samme byen, får de samme lyktene og trærne.
import { describe, expect, it } from 'vitest';
import { createLevel, setTile, TILE } from '../src/core/level.js';
import { cityAroundSpec } from '../src/world/city-around.js';
import { CITY, cityHit, cityIndex, cityLayout } from '../src/world/flight-city.js';
import { CORRIDOR, STREET, shiftPeriod, streetProps, streetShift } from '../src/world/city-streets.js';
import { makeZone } from '../src/gen/zones.js';
import { FLIGHT } from '../src/gen/flight.js';

function room() {
  const level = createLevel({ theme: 'office', w: 10, h: 8 });
  for (let z = 1; z < 7; z++) for (let x = 1; x < 9; x++) setTile(level, x, z, TILE.FLOOR);
  level.meta[4] |= 1;
  return level;
}

const city = (origin) => cityLayout(cityAroundSpec(room(), [0], { origin }), [10, 8]);
/** Avstanden fra v til nærmeste gate i rutenettet (gatene ved g·pitch − shift). */
const fromLine = (v, pitch, shift) => Math.abs((((v + shift) % pitch) + pitch * 1.5) % pitch - pitch / 2);

describe('streets in the concrete city', () => {
  it('keeps every building behind the pavement, wherever the level stands in the city', () => {
    for (const origin of [[0, 0], [4621, -317], [123457, 9876]]) {
      const c = city(origin);
      const [sx, sz] = streetShift(c.origin, CITY.PITCH);
      const crosses = (lo, hi, pitch, shift) => {
        for (let g = Math.ceil((lo + shift - CORRIDOR) / pitch); g * pitch - shift <= hi + CORRIDOR; g++) {
          const line = g * pitch - shift;
          if (line > lo - CORRIDOR + 1e-6 && line < hi + CORRIDOR - 1e-6) return true;
        }
        return false;
      };
      const lots = c.boxes.filter((b) => b[6] === 0 && b[1] === c.ground);
      expect(lots.length).toBeGreaterThan(200);
      for (const b of lots) {
        expect(crosses(b[0], b[3], CITY.PITCH[0], sx), `x ${b}`).toBe(false);
        expect(crosses(b[2], b[5], CITY.PITCH[1], sz), `z ${b}`).toBe(false);
      }
      for (const [x, z, r, y0] of c.drums.filter((d) => d.length === 5 && d[3] === c.ground)) {
        expect(fromLine(x, CITY.PITCH[0], sx)).toBeGreaterThanOrEqual(r + CORRIDOR - 1e-6);
        expect(fromLine(z, CITY.PITCH[1], sz)).toBeGreaterThanOrEqual(r + CORRIDOR - 1e-6);
        expect(y0).toBe(c.ground);
      }
    }
  });

  it('keeps the shift small, so the street shader keeps its precision', () => {
    const [qx, qz] = shiftPeriod(CITY.PITCH);
    const [sx, sz] = streetShift([123457, -9876], CITY.PITCH);
    expect(sx).toBeGreaterThanOrEqual(0);
    expect(sx).toBeLessThan(qx);
    expect(sz).toBeGreaterThanOrEqual(0);
    expect(sz).toBeLessThan(qz);
    expect((123457 - sx) % CITY.PITCH[0]).toBe(0);
    expect(Math.abs((-9876 - sz) % CITY.PITCH[1])).toBe(0);
  });

  it('puts the lamp posts and the trees on the pavement, clear of the buildings', () => {
    const c = city([4621, -317]);
    const index = cityIndex(c);
    const [sx, sz] = streetShift(c.origin, CITY.PITCH);
    const { lamps, heads, trees } = streetProps(index, c, CITY.PITCH);
    expect(lamps.length).toBeGreaterThan(80);
    expect(trees.length).toBeGreaterThan(80);
    expect(heads.length).toBeGreaterThanOrEqual(lamps.length);
    const onLine = (x, z, v) => Math.abs(fromLine(x, CITY.PITCH[0], sx) - v) < 1e-6 || Math.abs(fromLine(z, CITY.PITCH[1], sz) - v) < 1e-6;
    for (const [x, z, dx, dz] of lamps) {
      expect(onLine(x, z, STREET.LAMP_POST), `${x}, ${z}`).toBe(true);
      expect(Math.abs(dx) + Math.abs(dz)).toBe(1);
      for (const y of [1, 6]) expect(cityHit(index, x, c.ground + y, z)).toBe(false);
      // Hodet stikker ut over kjørebanen, mot midten av gata.
      expect(fromLine(x + dx * 2, CITY.PITCH[0], sx) < STREET.LAMP_POST || fromLine(z + dz * 2, CITY.PITCH[1], sz) < STREET.LAMP_POST).toBe(true);
    }
    for (const [x, z] of trees) {
      expect(onLine(x, z, STREET.TREE_SIDE), `${x}, ${z}`).toBe(true);
      expect(cityHit(index, x, c.ground + 1, z)).toBe(false);
    }
    // Ingenting der nivået står (tårnet og luften rundt).
    for (const [x, z] of [...lamps, ...trees]) for (const r of c.clear) expect(x > r[0] && x < r[2] && z > r[1] && z < r[3]).toBe(false);
  });

  it('gives two zones in the same city the same lamps and trees', () => {
    const [a, b] = [city([1000, 0]), city([1050, 21])];
    const key = (list, [dx, dz]) => new Set(list.map(([x, z]) => `${Math.round((x + dx) * 100)},${Math.round((z + dz) * 100)}`));
    const pa = streetProps(cityIndex(a), a, CITY.PITCH);
    const pb = streetProps(cityIndex(b), b, CITY.PITCH);
    for (const kind of ['lamps', 'trees']) {
      const [ka, kb] = [key(pa[kind], [1000, 0]), key(pb[kind], [1050, 21])];
      const shared = [...kb].filter((k) => ka.has(k));
      expect(shared.length, kind).toBeGreaterThan(kb.size * 0.6);
    }
  });

  it('still leaves the flight a city with streets and no lamp in a building', () => {
    const { level } = makeZone({ index: FLIGHT.DEPTH - 1, letter: FLIGHT.DEPTH - 1 });
    const c = cityLayout(level.flight, [level.w, level.h]);
    const index = cityIndex(c);
    const { lamps } = streetProps(index, c, CITY.PITCH);
    expect(lamps.length).toBeGreaterThan(40);
    for (const [x, z] of lamps) expect(cityHit(index, x, c.ground + 3, z)).toBe(false);
  });
});
