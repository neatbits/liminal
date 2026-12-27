// Deler opp de store, nakne salene: pilastre langs langveggene, bjelker på tvers rett over dem og ventilasjonskanaler langs salen
// (world/props-trim.js). Bare pynt på vegger og tak, så ingenting stenger veien. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { objectFits } from '../core/objects.js';

/** Bjelker og kanaler bare der taket er minst så høyt (m). */
export const TRIM = { BEAMS: 4, DUCTS: 5, STEP: 8 };

function add(level, o) {
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}

/** En hel vegg bak (x, z) i retningen dz: ikke vindu, dør, LED-stripe eller noe som alt henger der. */
function plainWall(level, x, z, dz) {
  const { w, tiles, meta, leds, objects } = level, i = (z + dz) * w + x;
  if (tiles[z * w + x] !== TILE.FLOOR || tiles[i] !== TILE.WALL || meta[i] & 1 || leds[i]) return false;
  return !objects.some((o) => o.z === z && Math.abs(o.x - x) <= 1);
}

/**
 * @param rect [x0, z0, x1, z1]: gulvet i salen (inklusive), lengst langs x
 * @param opts from: den første bjelken (ruter fra x0), step: ruter mellom bjelkene, ducts: radene (z) kanalene følger, beams/pilasters: av med false
 */
export function trimHall(level, [x0, z0, x1, z1], { step = TRIM.STEP, from = step >> 1, ducts = [], beams = true, pilasters = true } = {}) {
  const { w, tiles, lights, ceilings, floors } = level, mid = (z0 + z1) >> 1;
  const ceil = (x, z) => (ceilings[z * w + x] || Math.round(level.height * 10)) / 10;
  const lamps = (x) => { for (let z = z0; z <= z1; z++) if (lights[z * w + x] !== LIGHT.NONE) return true; return false; };
  for (let at = x0 + from; at <= x1 - 2; at += step) {
    // Mellom lampene, ellers midt i en armatur.
    const x = [at, at + 1, at - 1, at + 2, at - 2].find((c) => c > x0 && c < x1 && !lamps(c)) ?? at;
    if (pilasters) {
      if (plainWall(level, x, z0, -1)) add(level, { id: 'pilaster', x, z: z0, rot: 0 });
      if (plainWall(level, x, z1, 1)) add(level, { id: 'pilaster', x, z: z1, rot: 2 });
    }
    const H = ceil(x, mid);
    if (!beams || lamps(x) || H - floors[mid * w + x] / 10 < TRIM.BEAMS) continue;
    let whole = true;
    for (let z = z0; z <= z1; z++) if (tiles[z * w + x] === TILE.WALL || ceil(x, z) !== H) whole = false;
    const span = z1 - z0 + 1;
    if (whole) add(level, { id: 'ceilingbeam', x, z: mid, rot: 1, v: span, off: [0, (z0 + z1) / 2 - mid] });
  }
  const span = x1 - x0 - 1;
  for (const z of ducts) if (ceil((x0 + x1) >> 1, z) >= TRIM.DUCTS) add(level, { id: 'duct', x: (x0 + x1) >> 1, z, rot: 0, v: span });
}
