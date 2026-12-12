// Søyler i rommet: deler rommets veggmateriale og bakte lys. Poolrooms/cisternen bruker runde
// sylindre; øvrige temaer får mykt avrundede hjørner (fasett-bue) i stedet for skarpe 90°-kanter,
// og arkitektonisk sokkel + toppkrage i temaer der det kler rommet. Ren logikk.
import { pillarInfo } from '../core/pillars.js';
import { faceQuad, heightLevels } from './mesher.js';
import { EDGE, falloff } from './edge-shade.js';

const TRIM_PILLARS = new Set(['hotel', 'mall', 'library', 'conservatory', 'subway', 'airport', 'office', 'school', 'cinema']);
const ARC_STEPS = 3; // 3 myke steg per hjørne = 16 sider totalt, glatt lys over kanten
const PLINTH_H = 0.16;
const CAPITAL_H = 0.14;
const TRIM_OUT = 0.032; // m utstikk for sokkel og toppkrage
const TRIM_LIP = 0.03; // m skråkant mellom sokkel/krage og skaftet

/** Lukket profil (punkter + utadrettet normal + løpende u) for en firkantet søyle med avrundede hjørner. */
function roundedSquareRing(cx, cz, r, fillet) {
  const inner = Math.max(0.01, r - fillet);
  const corners = [
    [cx + inner, cz + inner, 0],
    [cx - inner, cz + inner, Math.PI * 0.5],
    [cx - inner, cz - inner, Math.PI],
    [cx + inner, cz - inner, Math.PI * 1.5],
  ];
  const pts = [];
  for (const [qx, qz, a0] of corners) {
    for (let s = 0; s <= ARC_STEPS; s++) {
      const a = a0 + (s / ARC_STEPS) * (Math.PI * 0.5);
      const nx = Math.cos(a), nz = Math.sin(a);
      pts.push({ x: qx + fillet * nx, z: qz + fillet * nz, nx, nz });
    }
  }
  const perim = 8 * inner + 2 * Math.PI * fillet;
  const repeat = Math.max(1, Math.round(perim));
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    if (i > 0) acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    pts[i].u = (acc / perim) * repeat;
  }
  pts.push({ ...pts[0], u: repeat });
  return pts;
}

/** Bygger loddrett mantelflate mellom to høyder for en profilring, med skjøtefri vertikal AO. */
function extrudeRing(mesh, ring, y0, y1, fullY0, fullY1, base) {
  const ys = heightLevels(y0, y1);
  const shade = (y) => (1 - falloff(y - fullY0, EDGE.WALL_FOOT)) * (1 - falloff(fullY1 - y, EDGE.WALL_TOP));
  for (let j = 0; j + 1 < ring.length; j++) {
    const a = ring[j], b = ring[j + 1];
    const mn = [a.nx + b.nx, 0, a.nz + b.nz];
    const len = Math.hypot(mn[0], mn[2]) || 1;
    const midN = [mn[0] / len, 0, mn[2] / len];
    const na = [a.nx, 0, a.nz], nb = [b.nx, 0, b.nz];
    for (let k = 0; k < ys.length - 1; k++) {
      const lo = ys[k], hi = ys[k + 1];
      const [ao0, ao1] = [shade(lo), shade(hi)];
      faceQuad(
        mesh,
        [[a.x, lo, a.z], [b.x, lo, b.z], [b.x, hi, b.z], [a.x, hi, a.z]],
        midN,
        [[a.u, lo - base], [b.u, lo - base], [b.u, hi - base], [a.u, hi - base]],
        [na, nb, nb, na],
        [ao0, ao0, ao1, ao1],
      );
    }
  }
}

/** Skråkant (fas) mellom indre og ytre profilring – gir tydelig lysfang på sokkel og toppkrage. */
function bevelLip(mesh, fromRing, toRing, yFrom, yTo, upSign, fullY0, fullY1, base) {
  const shade = (y) => (1 - falloff(y - fullY0, EDGE.WALL_FOOT)) * (1 - falloff(fullY1 - y, EDGE.WALL_TOP));
  const [ao0, ao1] = [shade(yFrom), shade(yTo)];
  for (let j = 0; j + 1 < fromRing.length; j++) {
    const a0 = fromRing[j], b0 = fromRing[j + 1], a1 = toRing[j], b1 = toRing[j + 1];
    const mx = (a0.nx + b0.nx) * 0.5, mz = (a0.nz + b0.nz) * 0.5;
    const len = Math.hypot(mx, upSign, mz) || 1;
    const n = [mx / len, upSign / len, mz / len];
    faceQuad(
      mesh,
      [[a0.x, yFrom, a0.z], [b0.x, yFrom, b0.z], [b1.x, yTo, b1.z], [a1.x, yTo, a1.z]],
      n,
      [[a0.u, yFrom - base], [b0.u, yFrom - base], [b1.u, yTo - base], [a1.u, yTo - base]],
      [n, n, n, n],
      [ao0, ao0, ao1, ao1],
    );
  }
}

export function buildPillar(mesh, level, x, z, y0, y1, base = y0) {
  const p = pillarInfo(level, x, z);
  const r = p.radius;
  if (!p.round) {
    const fillet = Math.min(0.075, r * 0.28);
    const shaft = roundedSquareRing(p.x, p.z, r, fillet);
    const trimmed = TRIM_PILLARS.has(level.theme) && y1 - y0 >= 1.6;
    if (!trimmed) {
      extrudeRing(mesh, shaft, y0, y1, y0, y1, base);
      return;
    }
    const trim = roundedSquareRing(p.x, p.z, r + TRIM_OUT, fillet + TRIM_OUT * 0.5);
    const bot = y0 + PLINTH_H, top = y1 - CAPITAL_H;
    extrudeRing(mesh, trim, y0, bot - TRIM_LIP, y0, y1, base);
    bevelLip(mesh, trim, shaft, bot - TRIM_LIP, bot, 0.85, y0, y1, base);
    extrudeRing(mesh, shaft, bot, top, y0, y1, base);
    bevelLip(mesh, shaft, trim, top, top + TRIM_LIP, -0.85, y0, y1, base);
    extrudeRing(mesh, trim, top + TRIM_LIP, y1, y0, y1, base);
    return;
  }
  const segments = r >= 1 ? 48 : 32;
  const ys = heightLevels(y0, y1);
  // Whole texture repeats meet at the seam; texel density stays close to the flat walls.
  const repeat = Math.max(1, Math.round(2 * Math.PI * r));
  for (let j = 0; j < segments; j++) {
    const a = (j / segments) * Math.PI * 2, b = ((j + 1) / segments) * Math.PI * 2;
    const na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)];
    const A = [p.x + r * na[0], p.z + r * na[2]], B = [p.x + r * nb[0], p.z + r * nb[2]];
    const u = (j / segments) * repeat, v = ((j + 1) / segments) * repeat;
    for (let k = 0; k < ys.length - 1; k++) {
      const lo = ys[k], hi = ys[k + 1];
      // Mørkere mot gulvet og taket, som de flate veggene (world/edge-shade.js).
      const shade = (y) => (1 - falloff(y - y0, EDGE.WALL_FOOT)) * (1 - falloff(y1 - y, EDGE.WALL_TOP));
      const [ao0, ao1] = [shade(lo), shade(hi)];
      faceQuad(
        mesh,
        [[A[0], lo, A[1]], [B[0], lo, B[1]], [B[0], hi, B[1]], [A[0], hi, A[1]]],
        na,
        [[u, lo - base], [v, lo - base], [v, hi - base], [u, hi - base]],
        [na, nb, nb, na],
        [ao0, ao0, ao1, ao1],
      );
    }
  }
}
