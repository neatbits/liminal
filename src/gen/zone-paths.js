// Veien gjennom et område i Noclip (gen/zones.js): man skal komme seg fra der man kommer inn til gangen ut til fots –
// uten å krype, uten å gå gjennom møbler og uten kanter som er for høye å gå opp (eller har rekkverk). Finnes ingen slik
// vei, graves den korteste gjennom veggene, og gulvhøyden går jevnt fra der den begynner til der den ender. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { edgeHeight, STAIR_DIRS } from '../core/heights.js';
import { doorInfo } from '../core/doors.js';
import { OBJECTS, stepOver } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { pillarContains } from '../core/pillars.js';
import { halfWallContains } from '../core/half-walls.js';
import { railSides } from '../core/railings.js';
import { bridgeCellHeight } from '../core/curved-bridges.js';

export const STEP = 0.4; // m: høyeste kant man går opp (STEP_UP i world/collision.js er 0,45; litt margin)
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NONE = new Set();
export const FOOT_SHARE = 0.6; // så mye av området man minst skal nå til fots fra inngangen (footShare, gen/zones.js)

/**
 * Rutene man ikke går gjennom: krypeganger og faste gjenstander (løse og flytende dyttes unna, det som henger, er ikke i veien,
 * og det som er lavere enn STEP_OVER, går man over).
 */
export function blocked(level) {
  const out = footprintCells({ ...level, objects: solidObjects(level) });
  level.tiles.forEach((t, i) => t === TILE.CRAWL && out.add(i));
  return out;
}

/** Gjenstandene man ikke går gjennom (se blocked). */
export function solidObjects(level) {
  // En løs ting som står fast (o.fixed, uten en hendelse som skal røre den: core/loose-props.js) stenger som et møbel.
  return level.objects.filter((o) => { const d = OBJECTS[o.id]; return d && (!(d.loose || d.soft) || (o.fixed && !o.kinetic)) && !d.floats && !d.mount && !d.shell && !d.thin && !stepOver(d); }); // thin: stolper man går forbi (svingdøra)
}

const edge = (level, x, z, dx, dz) => {
  const by = bridgeCellHeight(level, x, z);
  if (by !== null) return by;
  return getTile(level, x, z) === TILE.WATER ? 0 : edgeHeight(level, x, z, dx, dz); // man svømmer i overflaten
};

/**
 * Står det rekkverk på kanten fra (x, z) mot (dx, dz), fra en av sidene? Trappesider har vern selv der trinnet er lavt
 * nok å gå opp på (core/railings.js), så høyden alene sier ikke at man kommer inn i trappen fra siden. Vern på dekker
 * (`y`) er oppe ved dekket, ikke i veien nede. cache: rute → kantene med vern.
 */
function railed(level, cache, x, z, dx, dz) {
  const sides = (cx, cz) => {
    const i = cz * level.w + cx;
    if (!cache.has(i)) cache.set(i, railSides(level, cx, cz).filter((s) => s.kind === 'guard' && s.y === undefined));
    return cache.get(i);
  };
  return sides(x, z).some((s) => s.dx === dx && s.dz === dz) || sides(x + dx, z + dz).some((s) => s.dx === -dx && s.dz === -dz);
}

/** Går man inn i trappen i (x, z) fra siden (beveger seg i retning dx, dz)? */
function stairSide(level, x, z, dx, dz) {
  if (getTile(level, x, z) !== TILE.STAIRS) return false;
  const [ax, az] = STAIR_DIRS[level.meta[z * level.w + x] & 3];
  return dx * ax + dz * az === 0;
}

/** Kommer man til fots fra (x, z) over kanten til naboen (dx, dz): lav nok kant og ikke rekkverk? rails: cache (Map). */
export function stepOk(level, rails, x, z, dx, dz) {
  return Math.abs(edge(level, x, z, dx, dz) - edge(level, x + dx, z + dz, -dx, -dz)) <= STEP && !railed(level, rails, x, z, dx, dz);
}

export function open(level, x, z, stop) {
  const t = getTile(level, x, z);
  if (t === TILE.WALL || t === TILE.PILLAR) return false;
  if (bridgeCellHeight(level, x, z) !== null) return true;
  if (stop.has(z * level.w + x)) return false;
  if (t === TILE.DOOR && doorInfo(level, x, z)?.oneSided) return false;
  return !pillarContains(level, x + 0.5, z + 0.5, 0.3) && !halfWallContains(level, x + 0.5, z + 0.5, 0.3);
}

/**
 * Rutene man når til fots fra (x, z): over hver rutekant er høydeforskjellen høyst STEP (trapper og ramper stiger jevnt). I flyturen
 * (gen/flight.js, Noclip 39) tar flyet en videre: når man flyet, når man også alt fra landingsbalkongen (fly: false – bare til fots).
 */
export function walkReach(level, x, z, stop = blocked(level), fly = true) {
  const out = new Uint8Array(level.w * level.h);
  flood(level, out, [Math.floor(x), Math.floor(z)], stop);
  const f = fly && level.flight?.plane && level.flight; // nivåene man går i byen (gen/city-levels.js) har ikke fly
  if (f && out[Math.floor(f.plane.z) * level.w + Math.floor(f.plane.x)]) {
    const [x0, z0, x1, z1] = f.landing;
    flood(level, out, [Math.floor((x0 + x1 + 1) / 2), Math.floor((z0 + z1 + 1) / 2)], stop);
  }
  return out;
}

/** Fyller out med rutene man når til fots fra ruten [sx, sz] (som allerede er nådd, står). */
function flood(level, out, [sx, sz], stop) {
  const { w, h } = level;
  const rails = new Map();
  if (out[sz * w + sx] || !open(level, sx, sz, stop)) return;
  const queue = [sz * w + sx];
  out[queue[0]] = 1;
  for (let k = 0; k < queue.length; k++) {
    const [cx, cz] = [queue[k] % w, Math.floor(queue[k] / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || out[j] || !open(level, nx, nz, stop)) continue;
      if (!stepOk(level, rails, cx, cz, dx, dz)) continue;
      out[j] = 1;
      queue.push(j);
    }
  }
}

/**
 * Hvor stor del av gulvet man når fra (x, z) til fots (med høydene), av det man når i rutenettet uten å se på høydene. Lav når
 * mye av området ligger på et platå uten vei opp. Gjenstander og krypeganger stenger ikke (de ryddes eller krypes gjennom).
 */
export function footShare(level, [x, z]) {
  const { w, h } = level;
  const feet = walkReach(level, x, z, new Set());
  const flat = new Uint8Array(w * h);
  const [sx, sz] = [Math.floor(x), Math.floor(z)];
  if (!open(level, sx, sz, NONE)) return 0;
  const queue = [sz * w + sx];
  flat[queue[0]] = 1;
  let all = 0;
  let near = 0;
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    all++;
    if (feet[i]) near++;
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [(i % w) + dx, Math.floor(i / w) + dz];
      const j = nz * w + nx;
      // Salen under mezzaninen (level.below, gen/mezzanine.js) ser man, men skal ikke komme ned i: ikke med.
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || flat[j] || level.below?.[j] || !open(level, nx, nz, NONE)) continue;
      flat[j] = 1;
      queue.push(j);
    }
  }
  return near / all;
}

/** Gulv i høyden y (m), uten noe som hører til det som var der før (vegg, trapp, sone). */
function openCell(level, i, y) {
  level.tiles[i] = TILE.FLOOR;
  level.meta[i] = level.lights[i] = level.finish[i] = level.decks[i] = level.corners[i] = level.leds[i] = level.panels[i] = level.depths[i] = level.ceilings[i] = 0;
  level.floors[i] = Math.max(0, Math.round(y * 10));
}

/**
 * Sørger for at man når gangen ut fra `from` ([x, z]). Graver høyst noen ganger langs korteste vei gjennom det som er i
 * veien, tre ruter bredt, innenfor [x0, x1] (utenfor gangene ved kantene). Returnerer om det henger sammen til slutt.
 */
export function connect(level, from, to, [x0, x1], tries = 4) {
  const { w, h } = level;
  const target = Math.floor(to[1]) * w + Math.floor(to[0]);
  for (let k = 0; k < tries; k++) {
    const stop = blocked(level);
    const start = walkReach(level, ...from, stop);
    if (start[target]) return true;
    const goal = walkReach(level, ...to, stop);
    const height = (c) => edgeHeight(level, c % w, Math.floor(c / w), 0, 0);
    const rails = new Map();
    const prev = new Int32Array(w * h).fill(-1);
    const dist = new Int32Array(w * h);
    const from0 = new Float32Array(w * h); // høyden der veien begynner
    const queue = [];
    for (let i = 0; i < start.length; i++) if (start[i]) { prev[i] = i; from0[i] = height(i); queue.push(i); }
    let hit = -1;
    for (let q = 0; q < queue.length && hit < 0; q++) {
      const c = queue[q];
      const [x, z] = [c % w, Math.floor(c / w)];
      for (const [dx, dz] of DIRS) {
        const [nx, nz] = [x + dx, z + dz];
        const j = nz * w + nx;
        if (nx < 0 || nz < 0 || nx >= w || nz >= h || prev[j] >= 0) continue;
        if (!goal[j] && (nx < x0 || nz < 2 || nx > x1 || nz > h - 3)) continue; // graver bare innenfor, men målet kan ligge i gangen        // Inn til målet bare der veien er lang nok til å gå opp eller ned i trinn man klarer (en tribune rett ved siden av går ikke).
        if (goal[j]) {
          // Rekkverk teller der veien begynner (ruten graves ikke om); en trapp går man uansett bare inn i forfra eller bakfra.
          if (Math.abs(height(j) - from0[c]) > STEP * (dist[c] + 1) || stairSide(level, nx, nz, dx, dz) || (prev[c] === c && railed(level, rails, x, z, dx, dz))) continue;
          prev[j] = c;
          hit = j;
          break;
        }
        prev[j] = c;
        dist[j] = dist[c] + 1;
        from0[j] = from0[c];
        queue.push(j);
      }
    }
    if (hit < 0) return false;
    // Veien fra start til mål (uten endene, som allerede er der man når), og høyden jevnt mellom endene.
    const path = [];
    for (let c = prev[hit]; prev[c] !== c; c = prev[c]) path.unshift(c);
    let c0 = path.length ? prev[path[0]] : prev[hit];
    const [a, b] = [c0, hit].map((c) => edgeHeight(level, c % w, Math.floor(c / w), 0, 0));
    const done = new Set();
    path.forEach((c, n) => {
      const y = a + ((b - a) * (n + 1)) / (path.length + 1);
      for (const [dx, dz] of [[0, 0], ...DIRS]) {
        const [x, z] = [(c % w) + dx, Math.floor(c / w) + dz];
        const i = z * w + x;
        if (x < x0 || x > x1 || z < 1 || z > h - 2 || done.has(i) || start[i] || goal[i]) continue;
        done.add(i);
        openCell(level, i, y);
      }
    });
    level.objects = level.objects.filter((o) => ![...footprintCells({ ...level, objects: [o] })].some((i) => done.has(i)));
  }
  return !!walkReach(level, ...from)[target];
}

const MIN_LOST = 4; // ruter: en mindre lomme (et hjørne gangen skar av) får være

/** Rutene man når fra (x, z) når bare vegger, søyler og halvvegger stenger – ikke høyder, møbler eller krypeganger. */
export function openArea(level, x, z) {
  const { w, h } = level;
  const out = new Uint8Array(w * h);
  const [sx, sz] = [Math.floor(x), Math.floor(z)];
  if (!open(level, sx, sz, NONE)) return out;
  const queue = [sz * w + sx];
  out[queue[0]] = 1;
  for (let k = 0; k < queue.length; k++) {
    const [cx, cz] = [queue[k] % w, Math.floor(queue[k] / w)];
    for (const [dx, dz] of DIRS) {
      const [nx, nz] = [cx + dx, cz + dz];
      const j = nz * w + nx;
      if (nx < 0 || nz < 0 || nx >= w || nz >= h || out[j] || !open(level, nx, nz, NONE)) continue;
      out[j] = 1;
      queue.push(j);
    }
  }
  return out;
}

/**
 * Gangene ved kantene (gen/zones.js corridor) gjør kantene til vegg, og der kunne planløsningen ha koblingene sine (åpningen mellom
 * to haller, gangen på tvers i et lager): da ble resten av nivået murt inne. Hver del man nådde i rånivået (was: openArea fra
 * startpunktet), men ikke når fra `from` nå, graves fram igjen med connect, innenfor [x0, x1]. Ble ingenting stengt inne, endres ingenting.
 */
export function reconnect(level, was, from, bounds, tries = 12) {
  const { w } = level;
  const skip = new Uint8Array(was.length);
  for (let k = 0; k < tries; k++) {
    const now = openArea(level, ...from);
    const stop = blocked(level);
    let part = null;
    let at = -1;
    for (let i = 0; i < was.length && !part; i++) {
      if (!was[i] || now[i] || skip[i] || !open(level, i % w, Math.floor(i / w), stop)) continue;
      const area = openArea(level, (i % w) + 0.5, Math.floor(i / w) + 0.5);
      const size = area.reduce((n, v, j) => n + (v && was[j] ? 1 : 0), 0);
      if (size >= MIN_LOST) [part, at] = [area, i];
      else area.forEach((v, j) => v && (skip[j] = 1));
    }
    if (!part) return;
    // Går det ikke (f.eks. for høyt å gå opp til), får delen være som den er.
    if (!connect(level, [(at % w) + 0.5, Math.floor(at / w) + 0.5], from, bounds, 2)) part.forEach((v, j) => v && (skip[j] = 1));
  }
}

/** Andelen av gulvet (alt som ikke er vegg eller søyle) man når fra (x, z) med openArea – 1 når ingenting er murt inne. */
export function openShare(level, x, z) {
  const reach = openArea(level, x, z);
  let open = 0;
  let got = 0;
  level.tiles.forEach((t, i) => {
    if (t === TILE.WALL || t === TILE.PILLAR) return;
    open++;
    got += reach[i];
  });
  return got / open;
}
