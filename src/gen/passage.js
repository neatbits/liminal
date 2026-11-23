// Møbler som stenger en passasje i genererte nivåer: en del av rommet man når til fots uten gjenstandene, men ikke med dem
// (en potteplante i en smal gang, en rad med kafestoler på tvers av hallen), åpnes igjen ved å ta bort de færrest mulige
// gjenstandene langs korteste vei inn – og det som stod oppå dem. Små lommer bak en sofa får være. Ren logikk.
import { TILE } from '../core/level.js';
import { poser, footprintCells } from '../core/object-pose.js';
import { OBJECTS } from '../core/objects.js';
import { walkReach, solidObjects, stepOk, open } from './zone-paths.js';

export const MIN_POCKET = 4; // ruter: mindre lommer (et hjørne bak en sofa) får være
const NONE = new Set();
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const cellsOf = (level, o) => footprintCells({ ...level, objects: [o] });

function crawlCells(level) {
  const out = new Set();
  level.tiles.forEach((t, i) => t === TILE.CRAWL && out.add(i));
  return out;
}

/** Rutene man når fra et av startpunktene ([x, z] eller en liste av dem); de som er stengt, gir ingenting. */
const startsOf = (from) => (Array.isArray(from[0]) ? from : [from]);

function reachFrom(level, from, stop) {
  const starts = startsOf(from);
  const out = new Uint8Array(level.w * level.h);
  for (const p of starts) walkReach(level, ...p, stop).forEach((v, i) => v && (out[i] = 1));
  return out;
}

/**
 * Rutene man når uten gjenstandene, men ikke med dem (og som ingen gjenstand står i), delt i sammenhengende deler (størst
 * først). from: [x, z] eller flere startpunkter (en gangåpning der noe står i én av rutene).
 */
export function blockedPockets(level, from) {
  const solid = solidObjects(level);
  const under = footprintCells({ ...level, objects: solid });
  const crawl = crawlCells(level);
  const stop = new Set([...under, ...crawl]);
  const bare = reachFrom(level, from, crawl);
  const reach = reachFrom(level, from, stop);
  const { w } = level;
  const seen = new Uint8Array(bare.length);
  const parts = [];
  for (let i = 0; i < bare.length; i++) {
    if (!bare[i] || reach[i] || under.has(i) || seen[i]) continue;
    const part = [i];
    seen[i] = 1;
    for (let k = 0; k < part.length; k++) {
      const c = part[k];
      for (const [dx, dz] of DIRS) {
        const [x, z] = [(c % w) + dx, Math.floor(c / w) + dz];
        const j = z * w + x;
        if (x >= 0 && z >= 0 && x < w && z < level.h && bare[j] && !reach[j] && !under.has(j) && !seen[j]) {
          seen[j] = 1;
          part.push(j);
        }
      }
    }
    parts.push(part);
  }
  return { parts: parts.sort((a, b) => b.length - a.length), reach, stop };
}

/**
 * Korteste vei fra det man når inn til en av rutene i `goal`, der hver rute med en gjenstand koster 1 og resten 0
 * (0-1-BFS med samme kanter som walkReach). Står noe i selve startruten, begynner veien der. hard: rutene veien aldri går
 * gjennom. Returnerer rutene med gjenstander på veien.
 */
function cheapestWay(level, from, reach, goal, objCells, hard) {
  const { w, h } = level;
  const dist = new Float64Array(w * h).fill(Infinity);
  const prev = new Int32Array(w * h).fill(-1);
  const deque = [];
  for (let i = 0; i < reach.length; i++) if (reach[i]) { dist[i] = 0; deque.push(i); }
  for (const [x, z] of startsOf(from)) {
    const i = Math.floor(z) * w + Math.floor(x);
    if (dist[i] === Infinity && objCells.has(i) && !hard.has(i) && open(level, Math.floor(x), Math.floor(z), NONE)) {
      dist[i] = 1;
      deque.push(i);
    }
  }
  const rails = new Map();
  let head = 0;
  const front = [];
  while (head < deque.length || front.length) {
    const c = front.length ? front.pop() : deque[head++];
    if (goal.has(c)) {
      const out = [];
      let k = c;
      for (; prev[k] >= 0; k = prev[k]) if (objCells.has(k)) out.push(k);
      if (objCells.has(k)) out.push(k); // startruten
      return out;
    }
    const [x, z] = [c % w, Math.floor(c / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [x + dx, z + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || hard.has(j) || !open(level, nx, nz, NONE) || !stepOk(level, rails, x, z, dx, dz)) continue;
      const cost = objCells.has(j) ? 1 : 0;
      if (dist[c] + cost >= dist[j]) continue;
      dist[j] = dist[c] + cost;
      prev[j] = c;
      (cost ? deque : front).push(j); // 0-kanter først (stakk), 1-kanter bakerst i køen
    }
  }
  return null;
}

/** Tar bort gjenstandene, og det som da havner lavere (stod oppå dem), til ingenting mer endrer seg. */
function removeWithStack(level, gone) {
  const was = poser(level);
  const y = new Map(level.objects.map((o) => [o, was(o).y]));
  level.objects = level.objects.filter((o) => !gone.has(o));
  for (let round = 0; round < 4; round++) {
    const now = poser(level);
    const fell = level.objects.filter((o) => Math.abs(now(o).y - y.get(o)) > 0.01);
    if (!fell.length) return;
    level.objects = level.objects.filter((o) => !fell.includes(o));
  }
}

/**
 * Hvilke gjenstander står i hvilke ruter (objCells: rute → [gjenstand]); det som må stå (keep), og det det står på, er som vegg
 * (hard, sammen med krypegangene).
 */
function costs(level, keep) {
  const pose = poser(level);
  const kept = level.objects.filter(keep).filter((q) => !OBJECTS[q.id]?.mount && pose(q).y > 0.05); // det som står oppå noe
  const objCells = new Map();
  const hard = crawlCells(level);
  for (const o of solidObjects(level)) {
    const cells = cellsOf(level, o);
    const fixed = keep(o) || kept.some((q) => q !== o && cells.has(q.z * level.w + q.x)); // det det som må stå, står på
    for (const i of cells) {
      if (fixed) hard.add(i);
      else objCells.set(i, [...(objCells.get(i) ?? []), o]);
    }
  }
  return { objCells, hard };
}

/** Fri sikt fra (x, z) til punktet p: ingen vegg eller søyle på veien. De siste `end` m er tingen selv (også på en vegg). */
export function clearSight(level, x, z, p, end = 0.45) {
  const d = Math.hypot(p.x - x, p.z - z);
  for (let s = 0; s < d - end; s += 0.1) {
    const t = level.tiles[Math.floor(z + ((p.z - z) * s) / d) * level.w + Math.floor(x + ((p.x - x) * s) / d)];
    if (t === TILE.WALL || t === TILE.PILLAR) return false;
  }
  return true;
}

/**
 * Sørger for at man når tingen (en gjenstand) til fots fra `from`: en rute med midten innen `reach` m og fri sikt dit (E,
 * view3d/noclip-gate.js). Står møbler i veien, tas de færrest mulige bort langs korteste vei (som openPassages); tingen selv og
 * det keep(o) sier, står. Returnerer antall gjenstander som ble fjernet.
 */
export function reachThing(level, from, thing, { reach = 1.65, keep = () => false } = {}) {
  const p = poser(level)(thing);
  const goal = new Set();
  const [cx, cz] = [Math.floor(p.x), Math.floor(p.z)];
  const r = Math.ceil(reach);
  for (let z = Math.max(0, cz - r); z <= Math.min(level.h - 1, cz + r); z++) {
    for (let x = Math.max(0, cx - r); x <= Math.min(level.w - 1, cx + r); x++) {
      if (Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < reach && open(level, x, z, NONE) && clearSight(level, x + 0.5, z + 0.5, p)) goal.add(z * level.w + x);
    }
  }
  if (!goal.size) return 0;
  const under = footprintCells({ ...level, objects: solidObjects(level) });
  const reached = reachFrom(level, from, new Set([...under, ...crawlCells(level)]));
  if ([...goal].some((i) => reached[i])) return 0;
  const before = level.objects.length;
  const { objCells, hard } = costs(level, (o) => o === thing || keep(o));
  const way = cheapestWay(level, from, reached, goal, objCells, hard);
  if (way?.length) removeWithStack(level, new Set(way.flatMap((i) => objCells.get(i))));
  return before - level.objects.length;
}

/**
 * Åpner delene av nivået som gjenstander stenger fra `from` ([x, z] eller flere startpunkter). keep(o): gjenstander som må stå (brevet, telefonen,
 * nøkkelen); det de står på, står også. Returnerer antall gjenstander som ble fjernet.
 */
export function openPassages(level, from, { keep = () => false, tries = 16 } = {}) {
  const before = level.objects.length;
  const skip = new Set();
  for (let k = 0; k < tries; k++) {
    const { parts, reach } = blockedPockets(level, from);
    const part = parts.find((p) => p.length >= MIN_POCKET && !skip.has(p[0]));
    if (!part) break;
    const { objCells, hard } = costs(level, keep);
    const way = cheapestWay(level, from, reach, new Set(part), objCells, hard);
    if (!way?.length) {
      skip.add(part[0]);
      continue;
    }
    removeWithStack(level, new Set(way.flatMap((i) => objCells.get(i))));
  }
  return before - level.objects.length;
}
