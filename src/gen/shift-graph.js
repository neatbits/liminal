// Night Shift (gen/shift.js): hele bygget – navet, fløyene og grafen den høye går i. Punktene i hver fløy ligger på rad fra det
// innerste til døren; døren i fløyen henger sammen med døren i navet; i navet går det fra dørene til en av fire sider rundt vaktrommet,
// sidene henger sammen i ring, og fra sørsiden kommer man til døren inn til vaktrommet (`guard`). Hvert punkt (utenom guard, som man ser
// med egne øyne) har et kamera. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { cellHeights } from '../world/sightline.js';
import { SHIFT, WINGS, hubLevel, hubDoor, wingLevel, wingOffset, wingNodes, placeCamera } from './shift.js';

const OUT = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const SIDES = ['N', 'E', 'S', 'W'];

/** Nærmeste gulvrute (ikke søyle) til (x, z). */
function floorNear(level, x, z) {
  for (let r = 0; r < 4; r++) {
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (getTile(level, x + dx, z + dz) === TILE.FLOOR) return [x + dx, z + dz];
  }
  return [x, z];
}

/**
 * Bygget: { hub, wings: [{ level, offset, theme }], nodes: Map(id → { id, zone, cell, edges, cam, label }) }. zone: −1 = navet, ellers
 * fløyens nummer. cell: ruten i sitt eget nivå; cam: { pos, look } i samme nivå, eller null.
 */
export function shiftFacility() {
  const hub = hubLevel();
  const nodes = new Map();
  const add = (id, zone, cell, label) => nodes.set(id, { id, zone, cell, edges: new Set(), cam: null, label });
  const link = (a, b) => {
    nodes.get(a).edges.add(b);
    nodes.get(b).edges.add(a);
  };
  // Navet: sidene rundt vaktrommet i ring, og fra sørsiden døren inn.
  const r = hub.guard;
  const sideCell = { N: [r.cx, r.z0 - 5], S: [r.cx + 3, r.z1 + 5], W: [r.x0 - 6, r.cz], E: [r.x1 + 6, r.cz] };
  for (const s of SIDES) add(`hub:${s}`, -1, floorNear(hub, ...sideCell[s]), `HALL ${s === 'N' ? 'NORTH' : s === 'S' ? 'SOUTH' : s === 'W' ? 'WEST' : 'EAST'}`);
  SIDES.forEach((s, k) => link(`hub:${s}`, `hub:${SIDES[(k + 1) % 4]}`));
  add('guard', -1, [r.door[0], r.door[1] + 1], 'GUARD ROOM DOOR');
  link('hub:S', 'guard');
  // Fløyene: punktene på rad inn mot døren, døren i fløyen mot døren i navet.
  const wings = WINGS.map((wing, i) => {
    const level = wingLevel(i);
    const cells = wingNodes(level);
    const name = wing.theme.toUpperCase();
    cells.forEach((cell, k) => add(`w${i}:${k}`, i, cell, k === cells.length - 1 ? `${name} – DOOR` : `${name} ${k + 1}`));
    for (let k = 1; k < cells.length; k++) link(`w${i}:${k - 1}`, `w${i}:${k}`);
    const [dx, dz] = hubDoor(wing.side, wing.slot);
    const [ox, oz] = OUT[wing.side];
    add(`hub:door${i}`, -1, [dx - ox, dz - oz], `HALL – ${name} DOOR`);
    link(`w${i}:${cells.length - 1}`, `hub:door${i}`);
    link(`hub:door${i}`, `hub:${wing.side}`);
    return { level, offset: wingOffset(i, level), theme: wing.theme, entry: `w${i}:${cells.length - 1}`, deep: `w${i}:0` };
  });
  // Kameraene: ett per punkt (ikke ved døren til vaktrommet: den ser man selv).
  const heights = new Map([[-1, cellHeights(hub)], ...wings.map((w, i) => [i, cellHeights(w.level)])]);
  for (const n of nodes.values()) {
    if (n.id === 'guard') continue;
    n.cam = placeCamera(n.zone < 0 ? hub : wings[n.zone].level, n.cell, heights.get(n.zone));
  }
  return { hub, wings, nodes };
}

/** Punktene som er åpne natt `night` (1–7): navet og de første night + 1 fløyene. */
export function openNodes(facility, night) {
  const open = Math.min(WINGS.length, night + 1);
  return new Set([...facility.nodes.values()].filter((n) => n.zone < open && !(n.id.startsWith('hub:door') && Number(n.id.slice(8)) >= open)).map((n) => n.id));
}

/** Korteste vei i hopp fra a til b innenfor `open` (en liste av id-er fra a til b), eller null. */
export function route(facility, a, b, open) {
  const prev = new Map([[a, null]]);
  const queue = [a];
  for (let k = 0; k < queue.length; k++) {
    const id = queue[k];
    if (id === b) break;
    for (const next of facility.nodes.get(id).edges) if (open.has(next) && !prev.has(next)) { prev.set(next, id); queue.push(next); }
  }
  if (!prev.has(b)) return null;
  const path = [];
  for (let id = b; id !== null; id = prev.get(id)) path.unshift(id);
  return path;
}

export { SHIFT };
