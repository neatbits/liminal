// Rekkverk i 3D: håndlist som følger trappen, spiler (to per trinn) og stolper der
// rekkverket slutter, og håndlist på veggen langs trapper. Ren logikk – MeshData med bakt lys.
import { TILE, getTile } from '../core/level.js';
import { groundAt } from '../core/heights.js';
import { isEscalator } from '../core/escalators.js';
import { isRamp } from '../core/ramps.js';
import { railSides, RAIL_HEIGHT } from '../core/railings.js';
import { MeshData, faceQuad } from './mesher.js';
import { stepProfile, surfaceHeight } from './stairs.js';
import { getTheme, hasAtrium } from '../core/themes.js';
import { buildLadders } from './ladders.js';
import { buildLifts, neutralField } from './lifts.js';
import { tube } from './tubes.js';

const INSET = 0.05; // vernets senterlinje innenfor kanten
const WALL_GAP = 0.07; // håndlist på vegg: avstand fra veggen
const RAIL_R = 0.025; // håndlisten (rund, 50 mm)
const WALL_R = 0.021; // håndlisten på veggen
const BAR_R = 0.009; // spilene
const FLANGE_R = BAR_R * 2.1; // fotrosett der en trappespile er montert i trinnet
const FLANGE_H = 0.01;
const POST_R = 0.032; // stolpene der vernet slutter
const POST_END = 0.06; // innrykk for frittstående trappestolpe så fotplaten hviler flatt på trinnet
const LOW_RAIL = 0.1; // den nedre listen over gulvet (flate gulv og ramper)
const PARAPET = 0.16; // tykkelsen på en massiv brystning (temaets railing.solid)
const SINK = 0.003; // brystningen trekkes så langt inn fra kanten og fra en vegg den stopper mot (z-fighting)

/** Bjelke med tverrsnitt w (vannrett) × h (loddrett) mellom senterpunktene a og b. */
export function beam(mesh, a, b, w, h) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const lh = Math.hypot(dx, dz);
  const len = Math.hypot(dx, dy, dz);
  const u = [dx / lh, dz / lh];
  const t = [-u[1], u[0]];
  const P = (p, s, k) => [p[0] + (t[0] * s * w) / 2, p[1] + (k * h) / 2, p[2] + (t[1] * s * w) / 2];
  const [a0, a1, a2, a3] = [P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)];
  const [b0, b1, b2, b3] = [P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)];
  // Oversidens normal = tverrvektoren × bjelkeretningen (begge enhetsvektorer, vinkelrette).
  const al = [dx / len, dy / len, dz / len];
  let up = [-t[1] * al[1], t[1] * al[0] - t[0] * al[2], t[0] * al[1]];
  if (up[1] < 0) up = up.map((v) => -v);
  faceQuad(mesh, [a3, a2, b2, b3], up);
  faceQuad(mesh, [a0, a1, b1, b0], up.map((v) => -v));
  faceQuad(mesh, [a1, b1, b2, a2], [t[0], 0, t[1]]);
  faceQuad(mesh, [a0, b0, b3, a3], [-t[0], 0, -t[1]]);
  faceQuad(mesh, [a0, a1, a2, a3], [-u[0], 0, -u[1]]);
  faceQuad(mesh, [b0, b1, b2, b3], [u[0], 0, u[1]]);
}

/** Kanten på siden (dx, dz) som to punkter [x, z], fra lav til høy koordinat. */
function edge(x, z, dx, dz) {
  if (dx) return [[x + (dx > 0 ? 1 : 0), z], [x + (dx > 0 ? 1 : 0), z + 1]];
  return [[x, z + (dz > 0 ? 1 : 0)], [x + 1, z + (dz > 0 ? 1 : 0)]];
}

/** Fortsetter samme rekkverk inn i naboruten langs kanten (ende 0 eller 1)? */
function continues(level, x, z, side, end) {
  const s = end ? 1 : -1;
  const [nx, nz] = side.dx ? [x, z + s] : [x + s, z];
  return railSides(level, nx, nz).some((r) => r.dx === side.dx && r.dz === side.dz && r.kind === side.kind && r.y === side.y);
}

function railing(out, level, x, z, side) {
  const [E0, E1] = edge(x, z, side.dx, side.dz);
  const off = side.kind === 'guard' ? INSET : WALL_GAP;
  const at = (f) => [E0[0] + (E1[0] - E0[0]) * f - side.dx * off, E0[1] + (E1[1] - E0[1]) * f - side.dz * off];
  // Høyden leses alltid inne i denne ruten: et punkt på rutekanten ville ellers fått naboens
  // høyde, og håndlisten ville stått på skrå.
  const inCell = (p) => [Math.min(x + 0.999, Math.max(x + 0.001, p[0])), Math.min(z + 0.999, Math.max(z + 0.001, p[1]))];
  // Vern på et dekke står i dekkets høyde (side.y), ellers på gulvet/trappen.
  const g = (p) => side.y ?? groundAt(level, ...inCell(p));
  const foot = (p) => side.y ?? surfaceHeight(level, x, z, ...inCell(p));
  const top = (p, lift) => [p[0], g(p) + lift, p[1]];
  const goes = [0, 1].map((end) => continues(level, x, z, side, end));
  if (side.kind === 'wall') {
    // Rund håndlist på konsoller: en kort stolpe under listen og en arm inn til veggen.
    const ends = [at(0), at(1)];
    tube(out.rail, top(ends[0], RAIL_HEIGHT - 0.05), top(ends[1], RAIL_HEIGHT - 0.05), WALL_R, 10, goes.map((c) => !c));
    for (const f of [0.25, 0.75]) {
      const p = at(f);
      const y = g(p) + RAIL_HEIGHT - 0.11;
      tube(out.rail, [p[0], y, p[1]], [p[0], y + 0.06 - WALL_R, p[1]], 0.007, 6);
      tube(out.rail, [p[0], y, p[1]], [p[0] + side.dx * WALL_GAP, y, p[1] + side.dz * WALL_GAP], 0.007, 6);
      tube(out.rail, [p[0] + side.dx * (WALL_GAP - 0.006), y, p[1] + side.dz * (WALL_GAP - 0.006)], [p[0] + side.dx * WALL_GAP, y, p[1] + side.dz * WALL_GAP], 0.025, 10, [true, false]);
    }
    return;
  }
  if (level.railing?.solid ?? getTheme(level.theme).railing?.solid) return parapet(out.rail, level, x, z, side, E0, E1, foot, g);
  // I et hjørne av ruten (vern på to sider som møtes) går begge listene helt inn til hjørnepunktet, og stolpen står der én gang.
  const stairs = getTile(level, x, z) === TILE.STAIRS ? stepProfile(level, x, z) : null;
  const stepped = Boolean(stairs && !isRamp(level, x, z));
  const turns = [0, 1].map((end) => !goes[end] && turnsAt(level, x, z, side, end));
  const inset = (end) => (turns[end] ? INSET : stepped && !goes[end] ? POST_END : 0);
  const endF = [inset(0), 1 - inset(1)];
  const ends = endF.map(at);
  tube(out.rail, top(ends[0], RAIL_HEIGHT), top(ends[1], RAIL_HEIGHT), RAIL_R, 12);
  const count = stairs ? 2 * stairs.n : 4;
  if (hasAtrium(level) && side.kind === 'guard' && !stairs) {
    tube(out.rail, top(ends[0], 0.08), top(ends[1], 0.08), RAIL_R * 0.72, 10); // brass bottom shoe rail for glass balustrade
    faceQuad(out.railGlass, [top(ends[0], 0.1), top(ends[1], 0.1), top(ends[1], RAIL_HEIGHT - RAIL_R), top(ends[0], RAIL_HEIGHT - RAIL_R)], [side.dx, 0, side.dz]);
  } else {
    if (!stepped) tube(out.rail, top(ends[0], LOW_RAIL), top(ends[1], LOW_RAIL), BAR_R * 1.15, 8); // den nedre listen
    for (let k = 0; k < count; k++) {
      const f = (k + 0.5) / count;
      if (stepped && [0, 1].some((e) => !goes[e] && Math.abs(f - endF[e]) < POST_R * 2)) continue; // erstattet av endestolpen
      const p = at(f);
      const y0 = foot(p);
      tube(out.bars, [p[0], y0, p[1]], [p[0], g(p) + RAIL_HEIGHT - RAIL_R * 0.5, p[1]], BAR_R, 6);
      if (stepped) tube(out.rail, [p[0], y0, p[1]], [p[0], y0 + FLANGE_H, p[1]], FLANGE_R, 8, [false, true]); // fotrosett i trinnet
    }
  }
  ends.forEach((p, end) => {
    if (goes[end] || (turns[end] && side.dx)) return; // langs x-kanten: hjørnestolpen står der allerede
    newel(out.rail, p, foot(p), g(p) + RAIL_HEIGHT + 0.06);
  });
}

/** Stolpen der vernet slutter eller svinger: rund, med en fotplate og en kappe på toppen. */
function newel(mesh, [x, z], y0, y1) {
  tube(mesh, [x, y0, z], [x, y0 + 0.012, z], POST_R * 1.6, 12, [false, true]);
  tube(mesh, [x, y0, z], [x, y1 - 0.03, z], POST_R, 12);
  tube(mesh, [x, y1 - 0.03, z], [x, y1, z], POST_R * 1.2, 12, [true, true]);
}

/** Har ruten vern også på siden på tvers ved denne enden (et hjørne man går rundt)? */
function turnsAt(level, x, z, side, end) {
  const s = end ? 1 : -1;
  const [dx, dz] = side.dx ? [0, s] : [s, 0];
  return railSides(level, x, z).some((r) => r.kind === 'guard' && r.dx === dx && r.dz === dz && r.y === side.y);
}

/**
 * En massiv brystning i stedet for håndlist og spiler: ytterflaten i flukt med kanten (en
 * sammenhengende vegg med dekkets kantflate under), tykkelsen innover, lokk på toppen og der
 * løpet slutter. I hjørner forlenges løpet langs x inn i hakket (innvendig hjørne), og løpet
 * langs z kortes inn (utvendig hjørne), så ingen flater ligger oppå hverandre. Følger trappens
 * helling. Kollisjonen er den samme (railSides).
 */
function parapet(mesh, level, x, z, side, E0, E1, foot, g) {
  const guard = (cx, cz, dx, dz) => railSides(level, cx, cz).some((r) => r.kind === 'guard' && r.dx === dx && r.dz === dz && r.y === side.y);
  const dir = [E1[0] - E0[0], E1[1] - E0[1]]; // langs kanten, fra lav til høy koordinat
  // Enden som stopper mot en vegg, og forsiden over kanten ned, ville ligget i samme plan som veggen og trappesiden og flimret:
  // de trekkes SINK inn (veggen og kanten dekker da den delen helt).
  const ext = [0, 1].map((end) => {
    if (continues(level, x, z, side, end)) return 0;
    const s = end ? 1 : -1;
    if (side.dz) return guard(x + s, z + side.dz, -s, 0) ? PARAPET : -SINK;
    return guard(x, z, 0, s) ? -PARAPET : -SINK;
  });
  const along = (p, d) => [p[0] + dir[0] * d, p[1] + dir[1] * d];
  const inward = (p, d) => [p[0] - side.dx * d, p[1] - side.dz * d];
  const [a, b] = [inward(along(E0, -ext[0]), SINK), inward(along(E1, ext[1]), SINK)];
  const top = (p) => g(p) + RAIL_HEIGHT;
  const n = [side.dx, 0, side.dz];
  const quad = (pts, normal) => faceQuad(mesh, pts.map(([[px, pz], y]) => [px, y, pz]), normal);
  for (const [d, normal] of [[0, n], [PARAPET, [-n[0], 0, -n[2]]]]) {
    const [p, q] = [inward(a, d), inward(b, d)];
    quad([[p, foot(a)], [q, foot(b)], [q, top(b)], [p, top(a)]], normal);
  }
  quad([[a, top(a)], [inward(a, PARAPET), top(a)], [inward(b, PARAPET), top(b)], [b, top(b)]], [0, 1, 0]);
  [a, b].forEach((p, end) => {
    if (continues(level, x, z, side, end)) return;
    const q = inward(p, PARAPET), s = end ? 1 : -1;
    quad([[p, foot(p)], [q, foot(p)], [q, top(p)], [p, top(p)]], [dir[0] * s, 0, dir[1] * s]);
  });
}

/** MeshData for håndlister/stolper, spiler og Malls glassvern. */
export function buildRailings(level, field) {
  const out = { rail: new MeshData(field).smooth(), bars: new MeshData(field).smooth(), railGlass: new MeshData(field) }; // runde rør (world/tubes.js)
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      if (isEscalator(level, x, z)) continue; // eget lukket vern og håndløper
      if (level.seams?.noRail.has(z * level.w + x)) continue; // reposet i et trapperom: vernet stopper bare (world/seams.js)
      for (const side of railSides(level, x, z)) railing(out, level, x, z, side);
    }
  }
  buildLadders(level, out.rail); // stiger mellom etasjer og rekkverket rundt hullet (world/ladders.js)
  return { ...out, ...liftMeshes(level, field) };
}

/** Heisene i egne, faste materialer (ikke temaets rekkverk), så de er like i alle etasjer (world/lifts.js). */
function liftMeshes(level, field) {
  const neutral = neutralField(field); // uten temaets lysfarge
  const out = { lift: new MeshData(neutral), liftFloor: new MeshData(neutral), liftTrim: new MeshData(neutral) };
  buildLifts(level, out.lift, out.liftFloor, out.liftTrim);
  return out;
}
