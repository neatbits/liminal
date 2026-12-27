// Vegglampene i hotellene: i jevn takt langs hele vegger, så korridorene har varme øyer av lys og ikke bare taklampene. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';

export const SCONCES = { STEP: 5, MAX: 18 };

/** Hel, vanlig vegg bak og ved siden av, og ingenting som står der fra før. */
function free(level, taken, x, z, [fx, fz], tiled) {
  if (getTile(level, x, z) !== TILE.FLOOR || (!tiled && level.finish[z * level.w + x])) return false;
  for (const s of [-1, 0, 1]) {
    const [cx, cz] = [x + (fz ? s : 0), z + (fx ? s : 0)], back = (cz - fz) * level.w + cx - fx;
    if (level.tiles[back] !== TILE.WALL || level.meta[back] & 1 || level.leds[back] || taken.has(cz * level.w + cx)) return false;
  }
  return true;
}

/** @param opts x0/x1: kolonnene lampene kan stå i (Noclip holder gangene ved skjøtene fri), skip: ruter uten lamper (badene), tiled: også der gulvet har fliser */
export function wallLamps(level, { step = SCONCES.STEP, max = SCONCES.MAX, x0 = 1, x1 = level.w - 2, skip = new Set(), tiled = false } = {}) {
  const taken = new Set(level.objects.map((o) => o.z * level.w + o.x)), spots = [];
  FACING.forEach((f, rot) => {
    for (let z = 1; z < level.h - 1; z++) for (let x = x0; x <= x1; x++) {
      if ((f[0] ? z : x) % step === (rot > 1 ? step >> 1 : 0) && !skip.has(z * level.w + x) && free(level, taken, x, z, f, tiled)) spots.push({ id: 'hotelsconce', x, z, rot });
    }
  });
  const every = Math.max(1, spots.length / max); // jevnt over hele nivået når det er plass til flere enn det kan ha
  let n = 0;
  for (let k = 0; k < spots.length; k += every) {
    const o = spots[Math.floor(k)], next = [...level.objects, o];
    if (!objectFits({ ...level, objects: next }, o, next)) continue;
    level.objects = next;
    n++;
  }
  return n;
}
