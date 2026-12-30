// Samler firkanter (quads) med bakt lys i vanlige tall-arrays. Uavhengig av three.js.
import { EDGE, falloff, cuts } from './edge-shade.js';

const FULL = [1, 1, 1, 1];
const UNLIT = [1, 1, 1, 0, 0, 0, 0];

export class MeshData {
  /** @param field lysfelt fra createLightField, eller null for konstant lys (1). */
  constructor(field = null) {
    this.field = field;
    this.pos = [];
    this.uv = [];
    this.light = [];
    this.flick = [];
    this.ao = []; // skyggen i krokene for seg (allerede ganget inn i light/flick): lyskartene trenger den (world/lightmap.js)
    this.nrm = null; // normal per hjørne, bare for runde flater som skal se glatte ut i shaderen (smooth(): rekkverkene)
    this.index = [];
    this.vertexCount = 0;
  }

  get quadCount() {
    return this.vertexCount / 4;
  }

  /** Lagrer normalen per hjørne (attributtet normal, materialets smooth): runde rør blir glatte, ikke kantete. */
  smooth() {
    this.nrm ??= [];
    return this;
  }

  /**
   * Hjørnene a, b, c, d er [x, y, z, u, v] i mot-klokken rekkefølge sett fra forsiden
   * (nede-venstre, nede-høyre, oppe-høyre, oppe-venstre).
   * @param n  normal [nx, ny, nz] (aksejustert)
   * @param ao skyggefaktor per hjørne
   * @param normals valgfri normal per hjørne for lyset (runde flater), ellers n
   */
  quad(a, b, c, d, n, ao = FULL, normals = null) {
    const base = this.vertexCount;
    const corners = [a, b, c, d];
    for (let k = 0; k < 4; k++) {
      const v = corners[k];
      this.pos.push(v[0], v[1], v[2]);
      this.uv.push(v[3], v[4]);
      const m = normals ? normals[k] : n;
      const s = this.field ? this.field.sample(v[0], v[1], v[2], m[0], m[1], m[2]) : UNLIT;
      const o = ao[k];
      this.light.push(s[0] * o, s[1] * o, s[2] * o);
      this.flick.push(s[3] * o, s[4] * o, s[5] * o, s[6] * o);
      this.ao.push(o);
      this.nrm?.push(m[0], m[1], m[2]);
    }
    this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.vertexCount += 4;
  }

  /**
   * Loddrett veggstripe fra (Lx,Lz) til (Rx,Rz), delt opp i høyden for jevnere lys og mørkere kanter mot gulv og tak
   * – og ved innvendige hjørner en smal kolonne til, så skyggen der er tett (world/edge-shade.js).
   * @param ends [aoVenstre, aoHøyre]: lyset helt inne i et innvendig hjørne (1 = ikke noe hjørne)
   * @param edges { bottom, top } – om kanten møter gulv/tak (gir skygge); foot: [yL, yR] der gulvet møter veggen i hver
   *   ende når det ikke er y0 (langs en rampe: skyggen følger den skrå flaten, ellers ble den et trinn per rute)
   * @param vBase gulvhøyden veggen står på: v = y − vBase, så gulvlist og brystning følger gulvet
   */
  wall(Lx, Lz, Rx, Rz, n, uL, uR, y0, y1, ends = [1, 1], edges = { bottom: true, top: true }, vBase = 0) {
    if (y1 - y0 < 1e-4) return;
    const ys = heightLevels(y0, y1, edges);
    const len = Math.hypot(Rx - Lx, Rz - Lz);
    const ts = ends[0] < 1 || ends[1] < 1 ? cuts(1, ends[0] < 1, ends[1] < 1, len) : [0, 1];
    const foot = (t) => (edges.foot ? edges.foot[0] + (edges.foot[1] - edges.foot[0]) * t : y0);
    // Langs en rampe (edges.foot): la veggens UV-høyde følge bakken skrått oppover i stedet for trappetrinn per rute.
    const base = (t) => (edges.foot ? foot(t) : vBase);
    // Under gulvet (inne i rampen) er skyggen som helt inntil, så overgangen opp til flaten blir riktig.
    const aoAt = (y, t) => (edges.bottom ? 1 - falloff(Math.max(0, y - foot(t)), EDGE.WALL_FOOT) : 1) * (edges.top ? 1 - falloff(y1 - y, EDGE.WALL_TOP) : 1);
    const side = (t) => (1 - falloff(t * len, 1 - ends[0])) * (1 - falloff((1 - t) * len, 1 - ends[1]));
    for (let c = 0; c + 1 < ts.length; c++) {
      const [ta, tb] = [ts[c], ts[c + 1]];
      const [ax, az, bx, bz] = [Lx + (Rx - Lx) * ta, Lz + (Rz - Lz) * ta, Lx + (Rx - Lx) * tb, Lz + (Rz - Lz) * tb];
      const [ua, ub] = [uL + (uR - uL) * ta, uL + (uR - uL) * tb];
      const [sa, sb] = [side(ta), side(tb)];
      const [ba, bb] = [base(ta), base(tb)];
      for (let k = 0; k < ys.length - 1; k++) {
        const [ya, yb] = [ys[k], ys[k + 1]];
        this.quad([ax, ya, az, ua, ya - ba], [bx, ya, bz, ub, ya - bb], [bx, yb, bz, ub, yb - bb], [ax, yb, az, ua, yb - ba], n,
          [aoAt(ya, ta) * sa, aoAt(ya, tb) * sb, aoAt(yb, tb) * sb, aoAt(yb, ta) * sa]);
      }
    }
  }
}

/** Høydenivåer for en veggstripe: tette rader nær gulv/tak (der skyggen er, EDGE.CUT), ellers ca. 0,9 m. */
export function heightLevels(y0, y1, edges = { bottom: true, top: true }) {
  const span = y1 - y0;
  if (span <= 0.25 || (span <= 0.8 && !edges.top)) return [y0, y1];
  const lo = edges.bottom ? y0 + 0.45 : y0;
  const hi = edges.top ? y1 - 0.45 : y1;
  if (hi <= lo + 0.08) {
    const out = [y0];
    if (edges.bottom && y0 + EDGE.CUT < y1 - 0.08) out.push(y0 + EDGE.CUT);
    if (edges.top && y1 - EDGE.CUT > out[out.length - 1] + 0.08) out.push(y1 - EDGE.CUT);
    out.push(y1);
    return out;
  }
  const steps = Math.max(1, Math.round((hi - lo) / 0.9));
  const out = edges.bottom ? [y0, y0 + EDGE.CUT, lo] : [y0];
  for (let i = 1; i < steps; i++) out.push(lo + ((hi - lo) * i) / steps);
  if (edges.top) out.push(hi, y1 - EDGE.CUT, y1);
  else out.push(y1);
  return out;
}

const UV = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];

/**
 * Firkant der omløpet rettes etter normalen n. p = fire punkter [x, y, z] i rekkefølge rundt
 * kanten, uv = tilhørende teksturkoordinater. normals (valgfri) gir lyset per hjørne, for
 * runde flater som skal se glatte ut.
 */
export function faceQuad(mesh, p, n, uv = UV, normals = null, ao = undefined) {
  // Omløpet fra trekanten 0-1-2, eller 0-2-3 når den første er utartet (to like hjørner, f.eks. en
  // firkant som spisser seg til en trekant i toppen av en bue).
  const facing = (i, j, k) => {
    const e1 = [p[j][0] - p[i][0], p[j][1] - p[i][1], p[j][2] - p[i][2]];
    const e2 = [p[k][0] - p[i][0], p[k][1] - p[i][1], p[k][2] - p[i][2]];
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    return c[0] * n[0] + c[1] * n[1] + c[2] * n[2];
  };
  const d = Math.abs(facing(0, 1, 2)) > 1e-12 ? facing(0, 1, 2) : facing(0, 2, 3);
  const order = d < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3];
  const v = order.map((k) => [...p[k], ...uv[k]]);
  mesh.quad(v[0], v[1], v[2], v[3], n, ao && order.map((k) => ao[k]), normals && order.map((k) => normals[k]));
}

/**
 * Boks rotert om en loddrett akse. o = [x, z] er hjørnet, u = [ux, uz] enhetsvektor langs
 * bredden w, t = [tx, tz] enhetsvektor langs tykkelsen (fra t0 til t1). Forsiden får uv 0–1.
 */
export function orientedBox(mesh, o, u, w, t, t0, t1, y0, y1) {
  const P = (s, k, y) => [o[0] + u[0] * s + t[0] * k, y, o[1] + u[1] * s + t[1] * k];
  const N = (v, sign) => [v[0] * sign, 0, v[1] * sign];
  faceQuad(mesh, [P(0, t1, y0), P(w, t1, y0), P(w, t1, y1), P(0, t1, y1)], N(t, 1));
  faceQuad(mesh, [P(0, t0, y0), P(w, t0, y0), P(w, t0, y1), P(0, t0, y1)], N(t, -1));
  faceQuad(mesh, [P(0, t0, y0), P(0, t1, y0), P(0, t1, y1), P(0, t0, y1)], N(u, -1));
  faceQuad(mesh, [P(w, t0, y0), P(w, t1, y0), P(w, t1, y1), P(w, t0, y1)], N(u, 1));
  faceQuad(mesh, [P(0, t0, y1), P(w, t0, y1), P(w, t1, y1), P(0, t1, y1)], [0, 1, 0]);
  faceQuad(mesh, [P(0, t0, y0), P(w, t0, y0), P(w, t1, y0), P(0, t1, y0)], [0, -1, 0]);
}
