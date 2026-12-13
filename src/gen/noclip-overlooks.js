// Register for de 30 skreddersydde forhøyede utsiktsnivåene i Noclip (gen/overlook-scenes-a.js og -b.js):
// erstatter 30 av de mest labyrintaktige / lavtaks- og standardgenererte nivåene (13–95) med unike
// balkong-, bro- og mezzaninnivåer der man ser ned på utilgjengelige scener under. Ren logikk.
import { OVERLOOK_A } from './overlook-scenes-a.js';
import { OVERLOOK_B } from './overlook-scenes-b.js';
import { OVERLOOK_C } from './overlook-scenes-c.js';

const BUILDERS = { ...OVERLOOK_A, ...OVERLOOK_B, ...OVERLOOK_C };

/** Gulvhøyden (m) gangene inn og ut ligger i for hvert av de 42 utsiktsnivåene (gen/zones.js zoneBase). */
const FLOOR_BY_DEPTH = {
  13: 4.5, 15: 4.5, 17: 5.0, 21: 4.5, 22: 4.5, 23: 4.5, 25: 4.5, 31: 4.5, 32: 4.5, 33: 5.0, 34: 4.5,
  37: 4.5, 38: 4.8, 39: 5.5, 40: 4.5, 43: 4.5, 44: 4.5, 47: 4.8, 51: 4.5, 52: 5.0, 53: 5.0, 55: 4.5,
  56: 5.0, 57: 5.0, 60: 4.5, 65: 4.5, 66: 4.5, 70: 5.0, 73: 4.5, 75: 5.5, 77: 4.8, 79: 5.5, 80: 4.5,
  84: 5.0, 85: 4.5, 88: 5.0, 91: 4.8, 92: 4.5, 93: 5.0, 94: 5.0, 95: 4.5, 98: 5.5,
};

export const OVERLOOK_DEPTHS = Object.freeze(Object.keys(BUILDERS).map(Number).sort((a, b) => a - b));

/** Har nivå nr. depth et skreddersydd utsiktsnivå? */
export const isOverlook = (depth) => !!BUILDERS[depth];

/** Ganghøyden (m) over gulvet nede for utsiktsnivå nr. depth, eller 0. */
export const overlookBase = (depth) => FLOOR_BY_DEPTH[depth] ?? 0;

/** Bygger utsiktsnivå nr. depth, eller null hvis nivået ikke er et utsiktsnivå. */
export function overlookLevel(depth, rand, name, opts = {}) {
  const fn = BUILDERS[depth];
  return fn ? fn(rand, name, opts) : null;
}
