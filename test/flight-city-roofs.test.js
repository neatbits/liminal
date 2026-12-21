// Det som står på takene i betongbyen under flyturen (world/flight-city-roofs.js): maskinrom, ventilasjon, vanntanker og master står
// på et tak, innenfor kanten og ikke oppå hverandre; varsellysene sitter på toppen av noe høyt; og ruten
// flyet følger er fortsatt fri.
import { describe, expect, it } from 'vitest';
import { makeZone } from '../src/gen/zones.js';
import { FLIGHT } from '../src/gen/flight.js';
import { CITY, cityLayout, cityIndex, cityHit } from '../src/world/flight-city.js';
import { ROOFS } from '../src/world/flight-city-roofs.js';

const { level } = makeZone({ index: FLIGHT.DEPTH - 1, letter: FLIGHT.DEPTH - 1 });
const city = cityLayout(level.flight, [level.w, level.h]);
const index = cityIndex(city);
const buildings = city.boxes.filter((b) => b[6] === 0);
const things = city.boxes.filter((b) => b[6] === ROOFS.ROOF);
const tanks = city.drums.filter((d) => d[5] === ROOFS.TANK);
const towers = city.drums.filter((d) => d.length === 5);

/** Bygget (boks eller tromme) som har taket sitt i høyden y under punktet (x, z). */
const roofUnder = (x, z, y) =>
  buildings.some((b) => Math.abs(b[4] - y) < 1e-6 && x > b[0] && x < b[3] && z > b[2] && z < b[5]) ||
  towers.some((d) => Math.abs(d[4] - y) < 1e-6 && Math.hypot(x - d[0], z - d[1]) < d[2]);

describe('takene i betongbyen (world/flight-city-roofs.js)', () => {
  it('det står mange ting på takene, og hver av dem står på et tak, innenfor kanten', () => {
    expect(things.length).toBeGreaterThan(buildings.length);
    expect(tanks.length).toBeGreaterThan(50);
    // Radiomasten står på sin egen betongsokkel (world/flight-city-landmarks.js addRadioTowers), som står på taket.
    const onPlinth = (x, z, y) => things.some((p) => Math.abs(p[4] - y) < 1e-6 && x > p[0] && x < p[3] && z > p[2] && z < p[5]);
    for (const t of things) {
      const [x, z] = [(t[0] + t[3]) / 2, (t[2] + t[5]) / 2];
      expect(roofUnder(x, z, t[1]) || onPlinth(x, z, t[1]), JSON.stringify(t)).toBe(true);
      expect(t[4]).toBeGreaterThan(t[1]);
    }
    for (const [x, z, r, y0] of tanks) {
      const b = buildings.find((o) => Math.abs(o[4] - y0) < 1e-6 && x > o[0] && x < o[3] && z > o[2] && z < o[5]);
      expect(b, `tanken ved ${x}, ${z}`).toBeTruthy();
      expect(x - r).toBeGreaterThanOrEqual(b[0] + ROOFS.EDGE - 1e-6);
      expect(x + r).toBeLessThanOrEqual(b[3] - ROOFS.EDGE + 1e-6);
    }
  });

  it('tingene på det samme taket står ikke oppå hverandre', () => {
    const feet = [...things.map((t) => [t[0], t[2], t[3], t[5], t[1]]), ...tanks.map(([x, z, r, y0]) => [x - r, z - r, x + r, z + r, y0])];
    const byRoof = Map.groupBy(feet, (f) => f[4].toFixed(4));
    for (const list of byRoof.values()) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const [a, b] = [list[i], list[j]];
          const apart = a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
          if (!apart) expect(Math.abs((a[0] + a[2]) / 2 - (b[0] + b[2]) / 2) < 1e-9, `${a} / ${b}`).toBe(true); // bare tromme-maskinrommet på tårnet
        }
      }
    }
  });

  it('varsellysene sitter på toppen av noe høyt, og det er ikke for mange', () => {
    expect(city.warn.length).toBeGreaterThan(20);
    expect(city.warn.length).toBeLessThan(500);
    for (const [x, y, z] of city.warn) {
      expect(y - city.ground).toBeGreaterThan(ROOFS.WARN - 1);
      expect(cityHit(index, x, y + 0.5, z), `${x}, ${y}, ${z}`).toBe(false);
      expect(cityHit(index, x, y - 0.8, z), `${x}, ${y}, ${z}`).toBe(true);
    }
  });

  it('veien de røde lysene viser, er fortsatt fri for det som står på takene', () => {
    const route = level.flight.route;
    for (let i = 1; i < route.length - 2; i++) {
      const [a, b] = [route[i], route[i + 1]];
      for (let t = 0; t <= 1; t += 0.02) {
        const [x, z, y] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
        expect(cityHit(index, x, y, z), `${x}, ${y}, ${z}`).toBe(false);
      }
    }
  });
});
