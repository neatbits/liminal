// Register for de ni skreddersydde forhøyede utsiktsnivåene i Noclip (gen/overlook-scenes-a.js, -b.js og -c.js): balkong-,
// bro- og mezzaninnivåer der man ser ned på utilgjengelige scener under. Halvparten av de 18 ble byttet ut med egne nivåer i
// betongbyen (gen/city-levels.js: 33, 38, 44, 56, 75, 77, 91, 93 og 95). Ren logikk.
import { OVERLOOK_A } from './overlook-scenes-a.js';
import { OVERLOOK_B } from './overlook-scenes-b.js';
import { OVERLOOK_C } from './overlook-scenes-c.js';

const BUILDERS = { ...OVERLOOK_A, ...OVERLOOK_B, ...OVERLOOK_C };

/** Gulvhøyden (m) gangene inn og ut ligger i for hvert av de ni utsiktsnivåene (gen/zones.js zoneBase; 39 er flyturen, gen/flight.js, 17 nivåer er i byen, gen/city-levels.js, og 15 skreddersydde bakkenivå-rom i gen/noclip-craft.js). */
const FLOOR_BY_DEPTH = {
  21: 4.5, 32: 5.5, 47: 4.8, 52: 5.5, 53: 5.0,
  65: 4.5, 66: 4.5, 70: 6.0, 94: 5.0,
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
