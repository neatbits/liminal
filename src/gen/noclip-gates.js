// Sperren mellom nivåene i Noclip: på nivå 1–99 er det en låst dør i gangen ut, og et sted langt inne i nivået står en ting
// (gen/gate-items.js) man må finne og bruke (E) før den går opp (view3d/noclip-gate.js). Døren står helt i vestenden av gangen ut, så
// gangtypen og døråpningen ved skjøten er som før; med trapp opp eller vann i gangen er det døråpningen som får dørblad, med en lukket
// dør (door) er det den døren, og i landskapet døren i skuret. Tingen står et sted man når fra inngangen uten å gå gjennom en låst dør,
// i den lengste halvdelen av veien (målt i ruter man går), oppå et bord eller en pult om det går. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { OBJECTS, objectsAt, placeObject } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';
import { walkReach } from './zone-paths.js';
import { SEAM, seamDoorX, clearCell } from './zone-corridor.js';
import { gateItem, PLACE } from './gate-items.js';
import { findLoops } from '../world/anomalies.js';

export const GATE = {
  LAST: 99, // nivå 100 har døren til butikken i stedet
  FAR: 0.5, // tingen står minst så langt ut av den lengste veien fra inngangen
  FROM_DOOR: 8, // m: og ikke rett ved den låste døren
  SPARE: ['alarmclock', 'mug', 'papers'], // får ikke tingen plass noe sted, en av disse
};

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** Ruten der den låste døren står (og gjør den til en lukket dør), eller null. spec: gangen ut (gen/seam-kinds.js). */
export function gateDoor(level, exit, spec) {
  const mid = exit + Math.floor((spec.rows - 1) / 2);
  const shed = level.w - SEAM.S - 1; // landskapet: døren i skuret foran gangen (gen/zones.js shedFront)
  if (level.tiles[mid * level.w + shed] === TILE.DOOR) return mid * level.w + shed;
  if (!spec.crawl && (spec.lift > 0 || spec.wade || spec.door)) {
    // Trappen opp begynner i vestenden og vannet står der: døråpningen ved skjøten får dørbladet.
    const x = seamDoorX(level, false);
    if (level.tiles[mid * level.w + x] !== TILE.DOOR) return null;
    level.meta[mid * level.w + x] = 0; // ikke en bue (gen/zone-corridor.js doorway)
    setDoor(level, x, mid, DOOR.CLOSED);
    return mid * level.w + x;
  }
  // I vestenden av gangen, i den midterste raden (den nederste av to i den smale).
  const x = level.w - SEAM.S;
  const row = exit + Math.floor(spec.rows / 2);
  for (let r = 0; r < spec.rows; r++) if (exit + r !== row) clearCell(level, x, exit + r, TILE.WALL);
  clearCell(level, x, row, TILE.DOOR);
  setDoor(level, x, row, DOOR.CLOSED);
  return row * level.w + x;
}

/** Avstanden i ruter (4 retninger) fra `from` til hver rute i masken; −1 utenfor. */
function steps(level, mask, [fx, fz]) {
  const dist = new Int32Array(mask.length).fill(-1);
  const start = fz * level.w + fx;
  if (!mask[start]) return dist;
  dist[start] = 0;
  const queue = [start];
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    for (const [dx, dz] of DIRS) {
      const j = (z + dz) * level.w + x + dx;
      if (x + dx < 0 || x + dx >= level.w || !mask[j] || dist[j] >= 0) continue;
      dist[j] = dist[i] + 1;
      queue.push(j);
    }
  }
  return dist;
}

/** Prøver å sette tingen i ruten: på veggen (ryggen mot en vegg), oppå det som står der, eller på gulvet. covered: ruter med noe i. */
function tryAt(level, id, x, z, covered) {
  const wall = DIRS.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.WALL);
  if (PLACE.wall.includes(id) && !wall) return null;
  const under = covered.has(z * level.w + x) ? objectsAt(level, x, z) : [];
  if (under.length && (PLACE.floor.includes(id) || PLACE.wall.includes(id) || under.length > 1 || !OBJECTS[level.objects[under[0]].id]?.surface)) return null;
  const before = level.objects.length;
  if (!placeObject(level, x, z, id) || level.objects.length === before) return null;
  return level.objects[level.objects.length - 1];
}

/**
 * Tingen på nivå `depth`, som låser opp døren `door` (gateDoor, satt inn rett etter gangene). inside: der man kommer inn (rute).
 * Setter level.gate = { door, depth } og tingen med gate: depth. Returnerer tingen, eller null (da er døren en vanlig dør).
 */
export function placeGate(level, depth, inside, door, rand) {
  const item = depth <= GATE.LAST && door !== null ? gateItem(depth) : null;
  if (!item) return null;
  // Scenene fra brevene (gen/noclip-scenes.js) har satt tingen der den hører hjemme: den varme stolen, skrivemaskinen, døren …
  const own = level.objects.find((o) => o.gateSpot);
  if (own) {
    own.gate = depth;
    delete own.gateSpot;
    level.gate = { door, depth };
    return own;
  }
  const exit = Math.floor(door / level.w);
  const blocked = new Set(level.locks ?? []);
  // Bare der man kommer til fots: reachableCells ser ikke høydene, og tingen havnet på et platå 5 m oppe (aulaen på nivå 69).
  const feet = walkReach(level, inside[0] + 0.5, inside[1] + 0.5, blocked);
  const mask = reachableCells(level, inside[0] + 0.5, inside[1] + 0.5, blocked).map((v, i) => v && feet[i]);
  const dist = steps(level, mask, inside);
  const max = Math.max(...dist);
  const doorX = level.w - SEAM.S;
  // Alt man når, utenom gangene og døren; den lengste halvdelen av veien først (får tingen ikke plass der, som på glassbroen,
  // står den nærmere).
  const cells = [];
  for (let i = 0; i < dist.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (dist[i] < 0 || x <= SEAM.S || x >= doorX - 1 || level.tiles[i] !== TILE.FLOOR) continue;
    if (Math.hypot(x - doorX, z - exit) < GATE.FROM_DOOR) continue;
    cells.push(i);
  }
  // Oppå noe først (en pult, et bord), så resten – i tilfeldig rekkefølge innenfor hver.
  for (let k = cells.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [cells[k], cells[j]] = [cells[j], cells[k]];
  }
  const covered = footprintCells(level);
  const far = (i) => dist[i] >= max * GATE.FAR;
  cells.sort((a, b) => far(b) - far(a) || covered.has(b) - covered.has(a));
  // Glassbroen (level.endless) gjentar seg: tingen må ikke bryte gangen som gjentas (world/anomalies.js findLoops).
  const loops = level.endless ? JSON.stringify(findLoops(level)) : null;
  for (const id of [item.id, ...GATE.SPARE]) {
    for (const i of cells) {
      const o = tryAt(level, id, i % level.w, Math.floor(i / level.w), covered);
      if (!o) continue;
      if (loops && JSON.stringify(findLoops(level)) !== loops) {
        level.objects = level.objects.filter((q) => q !== o);
        continue;
      }
      o.gate = depth;
      level.gate = { door, depth };
      return o;
    }
  }
  return null;
}
