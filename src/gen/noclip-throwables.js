// Plasserer kastbare smågjenstander i prosedyrelle Noclip-nivåer (kontor, basseng, arkade)
// slik at de alltid står på tilgjengelig, fritt gulv uten å endre eksisterende RNG eller sperre veien. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { objectFits, objectsAt } from '../core/objects.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

export const OFFICE_THROW_LEVELS = [2, 7, 14, 85];
export const POOL_THROW_LEVELS = [11, 18, 26, 86];
export const ARCADE_THROW_LEVELS = [9, 73];
export const CISTERN_THROW_LEVELS = [67];

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function addProp(level, o) {
  if (o.x < SEAM.S || o.x >= level.w - SEAM.S) return false;
  if (getTile(level, o.x, o.z) !== TILE.FLOOR) return false;
  if (objectsAt(level, o.x, o.z).length) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}

function reachableFloor(level, start) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const cells = [];
  for (let i = 0; i < reach.length; i++) {
    if (!reach[i] || level.tiles[i] !== TILE.FLOOR) continue;
    const x = i % level.w, z = Math.floor(i / level.w);
    if (x < SEAM.S + 1 || x >= level.w - SEAM.S - 1) continue;
    if (objectsAt(level, x, z).length) continue;
    cells.push([x, z]);
  }
  return cells;
}

/** Kontorbaner: én søppelbøtte (om ingen i nærheten) og 3 papirballer på gulvet rundt. */
function placeOfficePaper(level, cells) {
  const mid = [level.w / 2, level.h / 2];
  const sorted = [...cells].sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]));
  let bin = level.objects.find((o) => o.id === 'trashcan');
  if (!bin) {
    for (const [x, z] of sorted) {
      if (addProp(level, { id: 'trashcan', x, z, rot: 0 })) { bin = { x, z }; break; }
    }
  }
  const anchor = bin ? [bin.x, bin.z] : mid;
  const near = [...cells].sort((a, b) => Math.abs(Math.hypot(a[0] - anchor[0], a[1] - anchor[1]) - 3.5) - Math.abs(Math.hypot(b[0] - anchor[0], b[1] - anchor[1]) - 3.5));
  let placed = 0;
  for (const [x, z] of near) {
    if (placed >= 3) break;
    if (addProp(level, { id: 'paperball', x, z, rot: 0 })) placed++;
  }
}

/** Bassengbaner: 2 badeballer og 2 gummiender langs bassengkanten. */
function placePoolToys(level, cells) {
  const edge = cells.filter(([x, z]) => DIRS.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.WATER));
  const pool = edge.length >= 4 ? edge : cells;
  const picks = ['beachball', 'dryduck', 'beachball', 'dryduck'];
  const step = Math.max(1, Math.floor(pool.length / (picks.length + 1)));
  let placed = 0;
  for (let k = 0; k < pool.length && placed < picks.length; k++) {
    const [x, z] = pool[(k * step + 2) % pool.length];
    if (addProp(level, { id: picks[placed], x, z, rot: placed & 3 })) placed++;
  }
}

/** Arkadebaner: 3 kulebanekuler foran maskinene. */
function placeArcadeBalls(level, cells) {
  const skee = level.objects.find((o) => o.id === 'skeeball') ?? level.objects.find((o) => o.id === 'arcade2');
  const anchor = skee ? [skee.x, skee.z] : [level.w / 2, level.h / 2];
  const near = [...cells].sort((a, b) => Math.hypot(a[0] - anchor[0], a[1] - anchor[1]) - Math.hypot(b[0] - anchor[0], b[1] - anchor[1]));
  let placed = 0;
  for (const [x, z] of near) {
    if (placed >= 3) break;
    if (addProp(level, { id: 'arcball', x, z, rot: 0, v: placed })) placed++;
  }
}

/** Cisternen (67): kastesteiner på den tørre terskelen rett før det ankeldybe vannet. */
function placeCisternPebbles(level, start) {
  let placed = 0;
  for (const [dx, dz] of [[-1, 0], [-1, -1], [-1, 1], [-2, 0]]) {
    if (placed >= 3) break;
    const x = start[0] + dx, z = start[1] + dz;
    if (getTile(level, x, z) !== TILE.FLOOR || objectsAt(level, x, z).length) continue;
    const o = { id: 'pebble', x, z, rot: 0 };
    const next = [...level.objects, o];
    if (objectFits({ ...level, objects: next }, o, next)) { level.objects = next; placed++; }
  }
}

/** Legger til kastbare smågjenstander i de utvalgte prosedyrelle Noclip-nivåene. */
export function placeThrowables(level, depth, start) {
  if (CISTERN_THROW_LEVELS.includes(depth)) { placeCisternPebbles(level, start); return; }
  if (!OFFICE_THROW_LEVELS.includes(depth) && !POOL_THROW_LEVELS.includes(depth) && !ARCADE_THROW_LEVELS.includes(depth)) return;
  const cells = reachableFloor(level, start);
  if (!cells.length) return;
  if (OFFICE_THROW_LEVELS.includes(depth)) placeOfficePaper(level, cells);
  if (POOL_THROW_LEVELS.includes(depth)) placePoolToys(level, cells);
  if (ARCADE_THROW_LEVELS.includes(depth)) placeArcadeBalls(level, cells);
}
