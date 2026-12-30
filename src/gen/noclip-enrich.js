// Målrettet utfylling av Noclip-nivåer som trengte mer særpreg og interaktivitet:
// - L21 (Library): unik 3D CRT-katalog-PC (STACKS.EXE + CATALOG.TXT) + kortbølgeradio
// - L85 (Office): unik 3D CRT-kontor-PC (SECTOR.EXE + MEMO_85.TXT)
// - L49 (Lot): kortbølgeradio nær parkeringsautomaten
// - L12, L36, L82 (Meadow): hvert sitt særpregede landemerke så ingen av gresslettene føles like!
// Ren logikk (ingen DOM/Three.js).
import { TILE, getTile } from '../core/level.js';
import { floorAt } from '../core/heights.js';
import { objectFits, objectsAt } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

function freeCells(level, start, exitRow) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const fy = floorAt(level, start[0], start[1]);
  const tx = level.w * 0.45, tz = exitRow != null ? (start[1] + exitRow + 1) * 0.5 : start[1];
  const cells = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = SEAM.S + 2; x < level.w - SEAM.S - 2; x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR) continue;
      if (Math.abs(floorAt(level, x, z) - fy) > 0.35) continue;
      if (Math.hypot(x - start[0], z - start[1]) < 4) continue;
      cells.push([x, z]);
    }
  }
  cells.sort((a, b) => Math.hypot(a[0] - tx, a[1] - tz) - Math.hypot(b[0] - tx, b[1] - tz));
  return cells;
}

function tryAdd(level, obj) {
  const next = [...level.objects, obj];
  if (!objectFits(level, obj, next)) return null;
  level.objects = next;
  return obj;
}

const DIRS = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]; // [wallDx, wallDz, rot vendt fra veggen]

/** Returnerer rotasjon vendt ut fra tilstøtende vegg hvis (x, z) har minst 2 frie ruter bred gang foran seg, ellers null. */
function wallSpot(level, x, z) {
  const fy = floorAt(level, x, z);
  const open = (px, pz) => getTile(level, px, pz) === TILE.FLOOR && Math.abs(floorAt(level, px, pz) - fy) < 0.35;
  for (const [wx, wz, rot] of DIRS) {
    if (getTile(level, x + wx, z + wz) !== TILE.WALL) continue;
    // Minst 2 åpne gulvruter i dybden rett foran bordet så gang/mezzanin aldri innsnevres.
    if (open(x - wx, z - wz) && open(x - wx * 2, z - wz * 2)) return rot;
  }
  return null;
}

/** Sant når ingen eksisterende gjenstander står nærmere enn `minDist` ruter i samme høyde. */
function clearOfObjects(level, x, z, minDist = 3) {
  const fy = floorAt(level, x, z);
  return !level.objects.some((o) => Math.hypot(o.x - x, o.z - z) < minDist && Math.abs(floorAt(level, o.x, o.z) - fy) < 0.5);
}

function placeDeskItem(level, cells, itemProps) {
  // Prøv først et ledig eksisterende bord/skrivebord.
  for (const tb of level.objects) {
    if (tb.id !== 'table' && tb.id !== 'desk' && tb.id !== 'counter') continue;
    if (tb.x < SEAM.S + 2 || tb.x >= level.w - SEAM.S - 2) continue;
    if (objectsAt(level, tb.x, tb.z).length > 1) continue;
    const placed = tryAdd(level, { x: tb.x, z: tb.z, rot: tb.rot ?? 0, ...itemProps });
    if (placed) return placed;
  }
  // Foretrekk veggplassering med minst 2 ruter fri gang foran (hindrer blokkering på mezzaniner/ganger), og god avstand til andre møbler.
  const ordered = [
    ...cells.map(([x, z]) => ({ x, z, rot: wallSpot(level, x, z) })).filter((c) => c.rot !== null),
    ...cells.map(([x, z]) => ({ x, z, rot: 0 })),
  ];
  for (const { x, z, rot } of ordered) {
    if (objectsAt(level, x, z).length || !clearOfObjects(level, x, z, 3)) continue;
    const desk = { id: 'table', x, z, rot };
    const item = { x, z, rot, ...itemProps };
    const next = [...level.objects, desk, item];
    if (objectFits(level, desk, next) && objectFits(level, item, next)) {
      level.objects = next;
      return item;
    }
  }
  return null;
}

/** Legger inn unike 3D CRT-PC-er (L21, L85), radioer (L21, L49) og særpregede meadow-landemerker (L12, L36, L82). */
export function placeNoclipEnrichments(level, depth, start, exitRow) {
  if (![12, 21, 36, 49, 82, 85].includes(depth)) return;
  const cells = freeCells(level, start, exitRow);

  if (depth === 21) { // Biblioteket: unik katalog-PC (STACKS.EXE) + kortbølgeradio (hvis nivået ikke allerede har radio)
    placeDeskItem(level, cells, { id: 'pc', dosProfile: 'library21' });
    if (!level.objects.some((o) => o.id === 'radio' || o.id === 'boombox')) placeDeskItem(level, cells.slice(12), { id: 'boombox' });
    return;
  }

  if (depth === 85) { // Kontor 85: bytt ut én retropcdesktop (eller sett ut ny) med unik 3D CRT-PC (SECTOR.EXE)
    const oldIdx = level.objects.findIndex((o) => o.id === 'retropcdesktop' && !o.gate && !o.moment);
    if (oldIdx >= 0) {
      const old = level.objects[oldIdx];
      const replacement = { id: 'pc', x: old.x, z: old.z, rot: old.rot ?? 0, dosProfile: 'office85' };
      const next = level.objects.map((o, i) => (i === oldIdx ? replacement : o));
      if (objectFits(level, replacement, next)) { level.objects = next; return; }
    }
    placeDeskItem(level, cells, { id: 'pc', dosProfile: 'office85' });
    return;
  }

  if (depth === 49) { // Parkeringsplassen: kortbølgeradio nær automaten
    placeDeskItem(level, cells.slice(6), { id: 'boombox' });
    return;
  }

  // De tre nakne gresslettene (meadow: L12, L36, L82) får hvert sitt tydelige landemerke!
  const taken = footprintCells(level);
  const open = cells.filter(([x, z]) => !taken.has(z * level.w + x) && getTile(level, x, z) === TILE.FLOOR);
  if (!open.length) return;
  const [mx, mz] = open[0];

  if (depth === 12) { // L12 «Counting in the Grass»: atmosfærekonsoll på gresset ved stien + viktoriansk lyktestolpe/benk
    const lamp = level.objects.find((o) => o.id === 'streetlamp' && o.x >= 60) ?? { x: 76, z: 38 };
    const spots = [[lamp.x - 4, lamp.z - 3], [lamp.x - 4, lamp.z - 2], [lamp.x - 3, lamp.z - 3], [lamp.x - 5, lamp.z - 3]];
    for (const [cx, cz] of spots) {
      if (tryAdd(level, { id: 'envconsole', x: cx, z: cz, rot: 0, envConsole: true })) break;
    }
    tryAdd(level, { id: 'gardenlamp', x: mx, z: mz, rot: 0 });
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
      if (tryAdd(level, { id: 'gardenbench', x: mx + dx, z: mz + dz, rot: 0 })) break;
    }
  } else if (depth === 36) { // L36 «Cut Grass and Rain»: værmålestasjon (bord + kortbølgeradio + arkivskap)
    placeDeskItem(level, open, { id: 'boombox' });
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2]]) {
      if (tryAdd(level, { id: 'filecabinet', x: mx + dx, z: mz + dz, rot: 0 })) break;
    }
  } else if (depth === 82) { // L82 «Carried in Order»: surrealistisk tildekket stue båret ut midt i gresset!
    tryAdd(level, { id: 'sheetarmchair', x: mx, z: mz, rot: 0 });
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2]]) {
      const tb = { id: 'table', x: mx + dx, z: mz + dz, rot: 0 };
      const lamp = { id: 'tablelamplit', x: mx + dx, z: mz + dz, rot: 0 };
      const next = [...level.objects, tb, lamp];
      if (objectFits(level, tb, next) && objectFits(level, lamp, next)) { level.objects = next; break; }
    }
    for (const [dx, dz] of [[-2, 0], [0, -2], [0, 2]]) {
      if (tryAdd(level, { id: 'sheetlamp', x: mx + dx, z: mz + dz, rot: 0 })) break;
    }
  }
}
