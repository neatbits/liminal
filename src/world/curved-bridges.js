// 3D-geometri for buede gangbroer og balkonger (core/curved-bridges.js):
// glatt buet dekke med sømløse gulv-UV-er, buet sidekappe og underside, kantlist,
// slanke runde støttesøyler og sammenhengende buede rekkverk (gjærede rør, spiler og stolper).
// Ren logikk – skriver rett inn i eksisterende MeshData med bakt lys (fungerer i bakgrunnstråden).
import { compileBridge } from '../core/curved-bridges.js';
import { RAIL_HEIGHT } from '../core/railings.js';
import { getTheme, hasAtrium } from '../core/themes.js';
import { faceQuad } from './mesher.js';
import { tube } from './tubes.js';

const UP = [0, 1, 0];
const DOWN = [0, -1, 0];
const RAIL_R = 0.025;
const BAR_R = 0.009;
const POST_R = 0.032;
const LOW_RAIL = 0.1;
const PARAPET = 0.16;
const CURB_W = 0.095; // smal kantlist som rammer inn buede gulvfliser langs kanten
const CURB_H = 0.022;
const BAR_STEP = 0.25; // fire spiler per meter, som world/railings.js
const POST_STEP = 5.5; // mellomstolper langs lange buer

const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const unit2 = (x, z) => { const l = Math.hypot(x, z); return l > 1e-9 ? [x / l, z / l] : [1, 0]; };
const unit3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 1, 0]; };
const p3 = (p, y) => [p[0], y, p[1]];
const v5 = (p, y) => [p[0], y, p[1], p[0], p[1]];

/** Legger inn alle buede broer/balkonger i nivåets eksisterende MeshData-grupper. */
export function addCurvedBridges(level, meshes) {
  if (!level.bridges?.length) return;
  const solid = !!(level.railing?.solid ?? getTheme(level.theme).railing?.solid);
  const glass = hasAtrium(level);
  for (const bridge of level.bridges) {
    const c = compileBridge(bridge);
    if (c.kind === 'bow') buildBowDeck(c, meshes);
    else buildRibbonDeck(c, meshes);
    for (const rail of c.rails) buildCurvedRail(rail, c.y, solid, glass, meshes);
    for (const [px, pz, pr] of c.pillars) buildColumn(px, pz, pr, c.y - c.thickness, meshes);
  }
}

/** Buet gangbro-dekke: topp (tre bånd for myk kantskygge), sidekapper, kantlister og underside. */
function buildRibbonDeck(c, meshes) {
  const { left, right, leftN, rightN, y, thickness, fasciaV } = c;
  const yTop = c.lift ? y + 0.003 : y; // 3 mm løft på frihåndsbroer hindrer z-fighting der de overlapper en plattform
  const yBot = y - thickness;
  const strips = [0, 0.14, 0.86, 1];
  const aos = [0.92, 1, 1, 0.92];
  for (let i = 0; i < left.length - 1; i++) {
    for (let s = 0; s < 3; s++) {
      const a = lerp2(left[i], right[i], strips[s]);
      const b = lerp2(left[i], right[i], strips[s + 1]);
      const d = lerp2(left[i + 1], right[i + 1], strips[s + 1]);
      const e = lerp2(left[i + 1], right[i + 1], strips[s]);
      meshes.floor.quad(v5(a, yTop), v5(b, yTop), v5(d, yTop), v5(e, yTop), UP, [aos[s], aos[s + 1], aos[s + 1], aos[s]]);
    }
    const [la, lb, ra, rb] = [left[i], left[i + 1], right[i], right[i + 1]];
    faceQuad(meshes.ceiling, [p3(la, yBot), p3(lb, yBot), p3(rb, yBot), p3(ra, yBot)], DOWN, [la, lb, rb, ra], null, [0.72, 0.72, 0.72, 0.72]);
  }
  buildFascia(left, leftN, yBot, yTop, fasciaV, meshes.wall);
  buildFascia(right, rightN, yBot, yTop, fasciaV, meshes.wall);
  buildCurb(left, leftN, yTop, meshes.rail);
  buildCurb(right, rightN, yTop, meshes.rail);
  // Lukk endeflatene på frihåndsbroer (slik at tverrsnittet ikke er åpent sett fra siden).
  if (c.caps?.[0]) {
    const n0 = unit2(left[0][0] - left[1][0], left[0][1] - left[1][1]);
    buildFascia([left[0], right[0]], [n0, n0], yBot, yTop, fasciaV, meshes.wall);
  }
  if (c.caps?.[1]) {
    const m = left.length - 1;
    const n1 = unit2(left[m][0] - left[m - 1][0], left[m][1] - left[m - 1][1]);
    buildFascia([right[m], left[m]], [n1, n1], yBot, yTop, fasciaV, meshes.wall);
  }
}

/** Buet balkong-dekke (halvellipse fra rett gallerikant): topp i to ringer, kappe, kantlist og underside. */
function buildBowDeck(c, meshes) {
  const { center, arc, arcN, y, thickness, fasciaV } = c;
  const yBot = y - thickness;
  const inner = arc.map((p) => lerp2(center, p, 0.82));
  for (let i = 0; i < arc.length - 1; i++) {
    const [p0, p1, q0, q1] = [arc[i], arc[i + 1], inner[i], inner[i + 1]];
    faceQuad(meshes.floor, [p3(center, y), p3(q0, y), p3(q1, y), p3(center, y)], UP, [center, q0, q1, center]);
    faceQuad(meshes.floor, [p3(q0, y), p3(p0, y), p3(p1, y), p3(q1, y)], UP, [q0, p0, p1, q1], null, [1, 0.92, 0.92, 1]);
    faceQuad(meshes.ceiling, [p3(center, yBot), p3(p1, yBot), p3(p0, yBot), p3(center, yBot)], DOWN, [center, p1, p0, center], null, [0.68, 0.68, 0.68, 0.68]);
  }
  buildFascia(arc, arcN, yBot, y, fasciaV, meshes.wall);
  buildCurb(arc, arcN, y, meshes.rail);
}

/** Glatt loddrett sidekappe langs en buet ytterkant fra yBot til yTop. */
function buildFascia(pts, normals, yBot, yTop, fasciaV, mesh) {
  let u = 0;
  const v0 = fasciaV ?? yBot;
  const v1 = v0 + (yTop - yBot);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [n0, n1] = [[normals[i][0], 0, normals[i][1]], [normals[i + 1][0], 0, normals[i + 1][1]]];
    const mid = unit3([n0[0] + n1[0], 0, n0[2] + n1[2]]);
    faceQuad(mesh, [p3(a, yBot), p3(b, yBot), p3(b, yTop), p3(a, yTop)], mid, [[u, v0], [u + len, v0], [u + len, v1], [u, v1]], [n0, n1, n1, n0], [0.86, 0.86, 0.98, 0.98]);
    u += len;
  }
}

/** Lav, buet kantlist langs ytterkanten som rammer inn de avskårne gulvflisene og bærer spilene. */
function buildCurb(pts, normals, y, mesh) {
  const [y0, y1] = [y - 0.015, y + CURB_H];
  const inn = pts.map((p, i) => [p[0] - normals[i][0] * CURB_W, p[1] - normals[i][1] * CURB_W]);
  let u = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [o0, o1, i0, i1] = [pts[i], pts[i + 1], inn[i], inn[i + 1]];
    const len = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]);
    const [n0, n1] = [[normals[i][0], 0, normals[i][1]], [normals[i + 1][0], 0, normals[i + 1][1]]];
    const mid = unit3([n0[0] + n1[0], 0, n0[2] + n1[2]]);
    const uvSide = [[u, 0], [u + len, 0], [u + len, CURB_H], [u, CURB_H]];
    faceQuad(mesh, [p3(o0, y1), p3(o1, y1), p3(i1, y1), p3(i0, y1)], UP, [[u, 0], [u + len, 0], [u + len, CURB_W], [u, CURB_W]], [UP, UP, UP, UP]);
    faceQuad(mesh, [p3(o0, y0), p3(o1, y0), p3(o1, y1), p3(o0, y1)], mid, uvSide, [n0, n1, n1, n0]);
    faceQuad(mesh, [p3(i0, y), p3(i1, y), p3(i1, y1), p3(i0, y1)], [-mid[0], 0, -mid[2]], uvSide, [[-n0[0], 0, -n0[2]], [-n1[0], 0, -n1[2]], [-n1[0], 0, -n1[2]], [-n0[0], 0, -n0[2]]]);
    u += len;
  }
}

/** Sammenhengende buet rekkverk: massiv brystning, glassvern eller runde rør med spiler og stolper. */
function buildCurvedRail(rail, y, solid, glass, meshes) {
  const { pts, normals } = rail;
  if (solid) return buildCurvedParapet(pts, normals, y, meshes.rail);
  curvedTube(meshes.rail, pts, y + RAIL_HEIGHT, RAIL_R, 12);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = cum[cum.length - 1];
  const sampleAt = (s) => {
    let [lo, hi] = [0, cum.length - 2];
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m + 1] < s) lo = m + 1; else hi = m; }
    const seg = cum[lo + 1] - cum[lo];
    return lerp2(pts[lo], pts[lo + 1], seg > 1e-6 ? (s - cum[lo]) / seg : 0);
  };
  const postCount = Math.max(0, Math.round(total / POST_STEP) - 1);
  const postS = Array.from({ length: postCount }, (_, k) => (total * (k + 1)) / (postCount + 1));
  for (const s of postS) newel(meshes.rail, sampleAt(s), y, y + RAIL_HEIGHT + 0.055);
  if (rail.freeEnds?.[0]) newel(meshes.rail, pts[0], y, y + RAIL_HEIGHT + 0.055);
  if (rail.freeEnds?.[1]) newel(meshes.rail, pts[pts.length - 1], y, y + RAIL_HEIGHT + 0.055);
  if (glass) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const mid = unit3([normals[i][0] + normals[i + 1][0], 0, normals[i][1] + normals[i + 1][1]]);
      faceQuad(meshes.railGlass, [p3(a, y + 0.1), p3(b, y + 0.1), p3(b, y + RAIL_HEIGHT - RAIL_R), p3(a, y + RAIL_HEIGHT - RAIL_R)], mid);
    }
    return;
  }
  curvedTube(meshes.rail, pts, y + LOW_RAIL, BAR_R * 1.15, 8);
  const nBars = Math.max(2, Math.round(total / BAR_STEP));
  for (let k = 1; k < nBars; k++) {
    const s = (total * k) / nBars;
    if (s < 0.14 || total - s < 0.14 || postS.some((ps) => Math.abs(ps - s) < 0.11)) continue;
    const p = sampleAt(s);
    tube(meshes.bars, p3(p, y), p3(p, y + RAIL_HEIGHT - RAIL_R * 0.5), BAR_R, 6);
  }
}

/** Massiv, buet brystning for temaer med railing.solid. */
function buildCurvedParapet(pts, normals, y, mesh) {
  const top = y + RAIL_HEIGHT;
  const inn = pts.map((p, i) => [p[0] - normals[i][0] * PARAPET, p[1] - normals[i][1] * PARAPET]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [o0, o1, i0, i1] = [pts[i], pts[i + 1], inn[i], inn[i + 1]];
    const [n0, n1] = [[normals[i][0], 0, normals[i][1]], [normals[i + 1][0], 0, normals[i + 1][1]]];
    const mid = unit3([n0[0] + n1[0], 0, n0[2] + n1[2]]);
    faceQuad(mesh, [p3(o0, y), p3(o1, y), p3(o1, top), p3(o0, top)], mid, undefined, [n0, n1, n1, n0]);
    faceQuad(mesh, [p3(i0, y), p3(i1, y), p3(i1, top), p3(i0, top)], [-mid[0], 0, -mid[2]], undefined, [[-n0[0], 0, -n0[2]], [-n1[0], 0, -n1[2]], [-n1[0], 0, -n1[2]], [-n0[0], 0, -n0[2]]]);
    faceQuad(mesh, [p3(o0, top), p3(o1, top), p3(i1, top), p3(i0, top)], UP, undefined, [UP, UP, UP, UP]);
  }
}

/** Glatt, sammenhengende rør langs en horisontal polylinje i høyden y (gjærede ringer uten sprekker). */
function curvedTube(mesh, pts, y, r, sides = 10) {
  const n = pts.length;
  const [rings, norms, us] = [[], [], [0]];
  let u = 0;
  for (let i = 0; i < n; i++) {
    if (i > 0) us.push((u += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
    const t0 = i > 0 ? unit2(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) : null;
    const t1 = i < n - 1 ? unit2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) : null;
    const t = t0 && t1 ? unit2(t0[0] + t1[0], t0[1] + t1[1]) : (t1 ?? t0 ?? [1, 0]);
    const ref = t1 ?? t0 ?? t;
    const miter = 1 / Math.max(0.7, t[0] * ref[0] + t[1] * ref[1]);
    const [ux, uz] = [t[1], -t[0]];
    const [ring, nrm] = [[], []];
    for (let k = 0; k <= sides; k++) {
      const a = (2 * Math.PI * k) / sides;
      const [ca, sa] = [Math.cos(a), Math.sin(a)];
      ring.push([pts[i][0] + ux * ca * r * miter, y + sa * r, pts[i][1] + uz * ca * r * miter]);
      nrm.push(unit3([ux * ca, sa, uz * ca]));
    }
    rings.push(ring);
    norms.push(nrm);
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const [p0, p1, p2, p3v] = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]];
      const [n0, n1, n2, n3] = [norms[i][k], norms[i][k + 1], norms[i + 1][k + 1], norms[i + 1][k]];
      const mid = unit3([n0[0] + n1[0] + n2[0] + n3[0], n0[1] + n1[1] + n2[1] + n3[1], n0[2] + n1[2] + n2[2] + n3[2]]);
      const [v0, v1] = [k / sides, (k + 1) / sides];
      faceQuad(mesh, [p0, p1, p2, p3v], mid, [[us[i], v0], [us[i], v1], [us[i + 1], v1], [us[i + 1], v0]], [n0, n1, n2, n3]);
    }
  }
}

/** Stolpe med fotplate og kappe, i samme stil som world/railings.js. */
function newel(mesh, [x, z], y0, y1) {
  tube(mesh, [x, y0, z], [x, y0 + 0.015, z], POST_R * 1.6, 12, [false, true]);
  tube(mesh, [x, y0, z], [x, y1 - 0.03, z], POST_R, 12);
  tube(mesh, [x, y1 - 0.03, z], [x, y1, z], POST_R * 1.2, 12, [true, true]);
}

/** Slank, rund støttesøyle fra gulvet (y = 0) opp til undersiden av broen, med sokkel og kapitél. */
function buildColumn(px, pz, r, yTop, meshes) {
  const sides = 16;
  const ring = Array.from({ length: sides + 1 }, (_, k) => [Math.cos((2 * Math.PI * k) / sides), Math.sin((2 * Math.PI * k) / sides)]);
  for (let k = 0; k < sides; k++) {
    const [[c0, s0], [c1, s1]] = [ring[k], ring[k + 1]];
    const [n0, n1, mid] = [[c0, 0, s0], [c1, 0, s1], unit3([c0 + c1, 0, s0 + s1])];
    const [u0, u1] = [(k / sides) * 2 * Math.PI * r, ((k + 1) / sides) * 2 * Math.PI * r];
    faceQuad(
      meshes.wall,
      [[px + c0 * r, 0, pz + s0 * r], [px + c1 * r, 0, pz + s1 * r], [px + c1 * r, yTop, pz + s1 * r], [px + c0 * r, yTop, pz + s0 * r]],
      mid,
      [[u0, 0], [u1, 0], [u1, yTop], [u0, yTop]],
      [n0, n1, n1, n0],
      [0.82, 0.82, 0.9, 0.9],
    );
  }
  tube(meshes.rail, [px, 0, pz], [px, 0.1, pz], r * 1.22, sides, [false, true]);
  tube(meshes.rail, [px, yTop - 0.12, pz], [px, yTop, pz], r * 1.28, sides, [true, false]);
}
