// Felles hjelp for nivåene man går i betongbyen (gen/city-levels.js): lufta (ruter under åpen himmel uten gulv, core/sky-cells.js),
// saler på toppen av tårn, dekk og trappeløp ut i lufta, og beskrivelsen av byen rundt (level.flight, world/flight-city.js) uten fly.
// Som flyturen (gen/flight.js): salen i vest har vestveggen i x = SEAM.S − 1 og salen i øst østveggen i x = w − SEAM.S, så gangene
// munner rett inn i dem, og byen kler gangene inn. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { OPEN } from '../core/sky-cells.js';
import { objectFits } from '../core/objects.js';
import { STAIR_DIRS } from '../core/heights.js';

export const KIT = Object.freeze({
  S: 8, // gangene ved kanten (gen/zone-corridor.js SEAM.S)
  GROUND: -62, // m: gatene langt nede, som i flyturen
  // Vernet ut mot lufta: runde stålrør (world/railings.js), ikke betongtemaets massive brystninger – man skal se ned.
  RAILING: { solid: false, rail: '#a7adb1', bars: '#a7adb1', finish: 'steel' },
});

/** Kaller fn(x, z, i) for hver rute i [x0, z0, x1, z1] (inklusive). */
export function each(level, [x0, z0, x1, z1], fn) {
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) fn(x, z, z * level.w + x);
}

/** Et nytt nivå der alt innenfor gangene er luft (gulv i 0 uten gulv, ingen tak). */
export function airLevel(theme, [w, h], roof, name) {
  const level = createLevel({ theme, w, h, height: Math.max(3, Math.min(20, roof)), name });
  level.below = new Uint8Array(w * h);
  level.railing = KIT.RAILING;
  each(level, [KIT.S, 1, w - KIT.S - 1, h - 2], (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.ceilings[i] = OPEN;
    level.below[i] = 1;
  });
  return level;
}

/**
 * En sal (et rom på toppen av et tårn): vegger rundt, gulv i floor og tak i ceil (dm), lamper i et rutenett (step, eller 0 for ingen).
 * open: sider uten vegg ('N' | 'S' | 'E' | 'W') – der står søyler for hver fjerde rute, og brystningen mot lufta.
 */
export function room(level, r, { floor, ceil, step = 6, open = '' }) {
  const [x0, z0, x1, z1] = r;
  each(level, r, (x, z, i) => {
    const edge = x === x0 || x === x1 || z === z0 || z === z1;
    const side = (open.includes('W') && x === x0 && z > z0 && z < z1 && 'W') || (open.includes('E') && x === x1 && z > z0 && z < z1 && 'E')
      || (open.includes('N') && z === z0 && x > x0 && x < x1 && 'N') || (open.includes('S') && z === z1 && x > x0 && x < x1 && 'S');
    const along = side === 'W' || side === 'E' ? z - z0 : x - x0;
    level.tiles[i] = !edge ? TILE.FLOOR : side ? (along % 4 === 2 ? TILE.PILLAR : TILE.FLOOR) : TILE.WALL;
    level.floors[i] = floor;
    level.ceilings[i] = ceil;
    if (level.below) level.below[i] = 0;
    level.lights[i] = step && !edge && (x - x0) % step === step >> 1 && (z - z0) % step === step >> 1 ? LIGHT.ON : 0;
  });
}

/** Ruter som blir gulv i en sal (en åpning i veggen). */
export function opening(level, r, floor, ceil) {
  each(level, r, (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.floors[i] = floor;
    level.ceilings[i] = ceil;
    if (level.below) level.below[i] = 0;
  });
}

/** Et gulv ut i lufta i høyden floor (dm), under åpen himmel, med vern på alle sider mot lufta (core/railings.js). */
export function deck(level, r, floor) {
  each(level, r, (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.floors[i] = floor;
    level.ceilings[i] = OPEN;
    if (level.below) level.below[i] = 0;
  });
}

/**
 * Et trappeløp ut i lufta: ruter i [x0, z0, x1, z1] som stiger STAIR_RISE per rute i retningen dir (0 N, 1 Ø, 2 S, 3 V – oppover),
 * fra gulvet `from` (dm) før det første trinnet. Returnerer toppen (dm).
 */
export function flight(level, [x0, z0, x1, z1], dir, from, rise = 6, sky = true) {
  const [dx, dz] = STAIR_DIRS[dir];
  const n = dx ? x1 - x0 + 1 : z1 - z0 + 1;
  each(level, [x0, z0, x1, z1], (x, z, i) => {
    const k = dx > 0 ? x - x0 : dx < 0 ? x1 - x : dz > 0 ? z - z0 : z1 - z; // trinn nr. k fra bunnen
    level.tiles[i] = TILE.STAIRS;
    level.meta[i] = dir;
    level.floors[i] = from + rise * (k + 1);
    if (sky) level.ceilings[i] = OPEN;
    if (level.below) level.below[i] = 0;
  });
  return from + rise * n;
}

/** Setter gjenstanden der den passer (ellers ikke). Returnerer den, eller null. */
export function put(level, id, x, z, rot = 0, more = {}) {
  const o = { id, x, z, rot, ...more };
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return null;
  level.objects = next;
  return o;
}

/** En plate under et dekk (byens boks, kind 2; dekket selv står fra 0 til gulvet): [x0, z0, x1, z1] i ruter. */
export const slabUnder = ([x0, z0, x1, z1], thick = 0.4) => [x0, -thick, z0, x1 + 1, 0.02, z1 + 1, 2];

/** Et tårn ned til gatene under ruten (kind 1, uten vinduer der det er kledning): [x0, z0, x1, z1] i ruter. */
export const towerUnder = ([x0, z0, x1, z1], ground = KIT.GROUND, top = 0) => [x0, ground, z0, x1 + 1, top, z1 + 1, 1];
