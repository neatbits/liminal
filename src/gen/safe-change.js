// Én endring i et område av et generert nivå som angres hvis den stenger noe inne eller setter noe der det ikke får plass.
// Delt av spesialrommene (gen/specials.js) og motivene (gen/motifs.js). Ren logikk.
import { TILE } from '../core/level.js';
import { snapshot, applySnapshot } from '../core/history.js';
import { objectFits, MAX_OBJECTS, OBJECTS } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';

export const reach = (level) => reachableCells(level, level.spawn.x, level.spawn.z);

/** Fjerner gjenstandene som står i (eller stikker inn i) rutene, og det som står oppå dem. */
export function clearObjects(level, cells) {
  const inside = cells instanceof Set ? cells : new Set(cells);
  const gone = level.objects.filter((o) => [...footprintCells({ ...level, objects: [o] })].some((i) => inside.has(i)));
  const anchors = new Set(gone.map((o) => o.z * level.w + o.x));
  level.objects = level.objects.filter((o) => !gone.includes(o) && !anchors.has(o.z * level.w + o.x));
}

/**
 * Gjør apply(level, rand, room) i rommet ({ cells, … }). Blir en rute utenfor rommet man nådde fra start borte, eller får
 * noe som kom til ikke plass, settes rommet tilbake. clear: tøm rommet for gjenstander først. before: rutene man når nå
 * (reachableCells), når den som kaller prøver flere steder etter hverandre. Returnerer true når den står.
 */
export function tryChange(level, rand, room, apply, { clear = true, before = reach(level) } = {}) {
  const snap = snapshot(level);
  const inside = new Set(room.cells);
  if (clear) clearObjects(level, inside);
  const done = apply(level, rand, room) !== false;
  const after = done && reach(level);
  // Også inne i rommet: et gulv som fortsatt er gulv, men ikke nås lenger (en søyle i den eneste åpningen inn til resten av rommet).
  const lost = done && [...before.keys()].some((i) => before[i] && !after[i] && (!inside.has(i) || level.tiles[i] === TILE.FLOOR));
  // Bare det som kom til: stolhaugene i Level 0 ligger oppå hverandre med vilje og ville aldri bestått.
  const added = done ? level.objects.filter((o) => !snap.objects.includes(o)) : [];
  const fits = done && level.objects.length <= MAX_OBJECTS && added.every((o) => objectFits(level, o));
  if (done && !lost && fits) {
    // Det som henger på en vegg eller i taket og ikke lenger får plass (taket ble senket, veggen ble borte), tas ned.
    level.objects = level.objects.filter((o) => added.includes(o) || !OBJECTS[o.id]?.mount || objectFits(level, o));
    return true;
  }
  applySnapshot(level, snap);
  return false;
}
