// Bilene som står parkert utenfor butikken i Noclip: hvilke plasser som er opptatt, av hvilken bil og hvilken vei den står,
// regnet om fra utsiktens koordinater (world/landscape-store.js: x langs veggen, z ut fra glasset) til verden. Plassene og
// radene er de samme som er malt på bakken der. Bare vinduer med butikkens utsikt (bakketype 7) får biler. Ren logikk.
import { windows } from '../core/windows.js';
import { getTheme } from '../core/themes.js';
import { windowViewFor } from '../core/window-views.js';
import { mulberry32 } from '../core/rng.js';

export const PARKING = {
  STALL: 2.6, // plassbredden (STALL i landscape-store.js)
  ROWS: [{ z: 7, nose: -1 }, { z: 18.5, nose: 1 }, { z: 23.5, nose: -1 }], // nose: fronten mot glasset (−1) eller bort
  REACH: 32, // m til hver side av vinduene
  SHARE: 0.5, // andelen plasser som er opptatt
  MODELS: ['sedan', 'smallcar'],
  GLASS: 0.14, // hvor langt inn i veggen glasset sitter (world/windows.js), med mindre temaet sier noe annet
};

/**
 * Bilene utenfor: [{ id, x, y, z, yaw }] i verden. yaw dreier modellen (forsiden mot +z) om y; y er bakken i utsikten.
 * Én parkeringsplass per vegg med vinduer (samme retning og glassplan deler den, som i utsikten).
 */
export function parkedCars(level, seed = 1) {
  const view = windowViewFor(level.theme);
  if (view?.groundStyle !== 7 || level.deserted) return []; // den tomme butikken på slutten av Noclip (gen/end-store.js)
  const depth = getTheme(level.theme).window?.depth ?? PARKING.GLASS;
  const walls = new Map();
  for (const w of windows(level)) {
    const [nx, nz] = w.n; // inn i rommet
    const plane = nx * (w.x + 0.5 + nx * 0.5) + nz * (w.z + 0.5 + nz * 0.5) - depth; // n · glassplanet
    const along = -nz * (w.x + 0.5) + nx * (w.z + 0.5); // utsiktens x for vinduet
    const key = `${nx},${nz},${plane.toFixed(3)}`;
    const wall = walls.get(key) ?? { nx, nz, plane, lo: along, hi: along };
    wall.lo = Math.min(wall.lo, along);
    wall.hi = Math.max(wall.hi, along);
    walls.set(key, wall);
  }
  const cars = [];
  for (const { nx, nz, plane, lo, hi } of walls.values()) {
    const rand = mulberry32(seed * 7919 + (nx + 2) * 31 + (nz + 2));
    // Fra utsikten (X langs veggen, Z ut fra glasset) til verden: W = X · along + (plane − Z) · n.
    const toWorld = (X, Z) => [-nz * X + (plane - Z) * nx, nx * X + (plane - Z) * nz];
    const first = Math.floor((lo - PARKING.REACH) / PARKING.STALL), last = Math.ceil((hi + PARKING.REACH) / PARKING.STALL);
    for (const row of PARKING.ROWS) {
      for (let s = first; s <= last; s++) {
        if (rand() >= PARKING.SHARE) continue;
        const id = PARKING.MODELS[rand() < 0.55 ? 0 : 1];
        const nose = rand() < 0.2 ? -row.nose : row.nose; // noen rygger inn
        const X = (s + 0.5) * PARKING.STALL + (rand() - 0.5) * 0.3;
        const Z = row.z + (rand() - 0.5) * 0.4;
        const [x, z] = toWorld(X, Z);
        // Fronten peker mot glasset (nose −1: mot rommet, +n) eller ut (−n); litt skjevt parkert.
        const [dx, dz] = [-nose * nx, -nose * nz];
        cars.push({ id, x, y: view.groundY, z, yaw: Math.atan2(dx, dz) + (rand() - 0.5) * 0.08 });
      }
    }
  }
  return cars;
}
