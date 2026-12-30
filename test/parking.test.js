import { describe, expect, it } from 'vitest';
import { parkedCars, PARKING } from '../src/world/parking.js';
import { storeLevel, STORE_ORIGIN, STORE_SIZE } from '../src/gen/noclip.js';
import { OBJECTS } from '../src/core/objects.js';
import { createLevel, TILE } from '../src/core/level.js';
import { paintWindows } from '../src/core/windows.js';
import { windowViewFor } from '../src/core/window-views.js';

describe('bilene utenfor butikken i Noclip', () => {
  const level = storeLevel();
  const cars = parkedCars(level);

  it('står på plassene som er malt i utsikten, utenfor veggen og i bakkehøyde', () => {
    expect(cars.length).toBeGreaterThan(30);
    const view = windowViewFor('store');
    for (const car of cars) {
      expect(PARKING.MODELS).toContain(car.id);
      expect(OBJECTS[car.id].file).toBeTruthy();
      expect(car.y).toBe(view.groundY);
      // Frontveggen er rad STORE_ORIGIN.z og glasset 0,86 m inn i rommet: utsiktens z = z0 + 0,86 − z, x = −x.
      const Z = STORE_ORIGIN.z + 0.86 - car.z, X = -car.x;
      expect(PARKING.ROWS.some((row) => Math.abs(Z - row.z) <= 0.21)).toBe(true);
      const offset = X / PARKING.STALL - Math.floor(X / PARKING.STALL) - 0.5; // fra midten av plassen
      expect(Math.abs(offset * PARKING.STALL)).toBeLessThanOrEqual(0.151);
      // Langs plassen (z) med fronten mot glasset eller ut, litt skjevt.
      expect(Math.abs(Math.sin(car.yaw))).toBeLessThan(0.05);
    }
  });

  it('bare noen plasser er opptatt, begge bilene brukes, og det er likt hver gang', () => {
    const stalls = PARKING.ROWS.length * Math.round((30 + 2 * PARKING.REACH) / PARKING.STALL);
    expect(cars.length / stalls).toBeGreaterThan(0.35);
    expect(cars.length / stalls).toBeLessThan(0.65);
    expect(new Set(cars.map((c) => c.id)).size).toBe(2);
    expect(parkedCars(storeLevel())).toEqual(cars);
    // To biler på samme plass gir aldri overlapp.
    const keys = cars.map((c) => `${Math.floor(-c.x / PARKING.STALL)},${Math.round(0.86 - c.z)}`);
    expect(new Set(keys).size).toBe(cars.length);
  });

  it('andre temaer og rom uten vinduer får ingen biler', () => {
    const office = createLevel({ theme: 'office', w: 10, h: 10 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 9; x++) office.tiles[z * 10 + x] = TILE.FLOOR;
    paintWindows(office, [[4, 0], [5, 0]], true);
    expect(parkedCars(office)).toEqual([]);
    const shut = storeLevel();
    paintWindows(shut, Array.from({ length: STORE_SIZE.w }, (_, x) => [STORE_ORIGIN.x + x, STORE_ORIGIN.z]), false);
    expect(parkedCars(shut)).toEqual([]);
  });
});
