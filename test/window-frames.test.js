// Karmen, sprossene og vinduskarmene (world/windows.js) har ingen flater oppå hverandre i samme plan: to deler som gikk inn i
// hverandre (overliggeren over sidestykkene, sprossene i krysset, vinduskarmene til to vinduer side om side) flimret om hverandre.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { paintWindows } from '../src/core/windows.js';
import { buildWindows } from '../src/world/windows.js';

/** Rom 14 × 10 med tre vinduer side om side i nordveggen. */
function row(theme) {
  const level = createLevel({ w: 14, h: 10, height: 3.2 });
  level.theme = theme;
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 12, z1: 8 }), TILE.FLOOR);
  paintWindows(level, [[5, 0], [6, 0], [7, 0]], true);
  return level;
}

/** Trekantene i en MeshData: { p: [a, b, c], n, d }. */
function triangles(mesh) {
  const out = [];
  const v = (i) => mesh.pos.slice(i * 3, i * 3 + 3);
  for (let k = 0; k < mesh.index.length; k += 3) {
    const p = [v(mesh.index[k]), v(mesh.index[k + 1]), v(mesh.index[k + 2])];
    const e1 = p[1].map((x, i) => x - p[0][i]);
    const e2 = p[2].map((x, i) => x - p[0][i]);
    const c = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(...c);
    if (len < 1e-9) continue;
    const n = c.map((x) => x / len);
    out.push({ p, n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] });
  }
  return out;
}

/** Ligger punktet q (2D) strengt inne i trekanten t (2D)? */
function inside(q, [a, b, c], eps = 1e-5) {
  const s = (p0, p1) => (p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0]);
  const [s0, s1, s2] = [s(a, b), s(b, c), s(c, a)];
  return (s0 > eps && s1 > eps && s2 > eps) || (s0 < -eps && s1 < -eps && s2 < -eps);
}

/** Par av trekanter som vender samme vei, ligger i samme plan og dekker noe av det samme. */
function overlaps(mesh) {
  const tris = triangles(mesh);
  const found = [];
  for (let i = 0; i < tris.length; i++) {
    for (let j = i + 1; j < tris.length; j++) {
      const [A, B] = [tris[i], tris[j]];
      if (A.n[0] * B.n[0] + A.n[1] * B.n[1] + A.n[2] * B.n[2] < 0.9999 || Math.abs(A.d - B.d) > 1e-4) continue;
      const drop = A.n.map(Math.abs).indexOf(Math.max(...A.n.map(Math.abs)));
      const flat = (p) => p.filter((_, k) => k !== drop);
      const [a, b] = [A.p.map(flat), B.p.map(flat)];
      let hit = false;
      for (let u = 1; u < 12 && !hit; u++) {
        for (let w = 1; u + w < 12 && !hit; w++) {
          const q = [0, 1].map((k) => a[0][k] + (a[1][k] - a[0][k]) * (u / 12) + (a[2][k] - a[0][k]) * (w / 12));
          hit = inside(q, b);
        }
      }
      if (hit) found.push([A.p, B.p]);
    }
  }
  return found;
}

describe('vinduskarmer uten flimmer', () => {
  for (const theme of ['office', 'school', 'pool', 'store']) {
    it(`${theme}: ingen flater oppå hverandre i karmen`, () => {
      const { frame } = buildWindows(row(theme), null);
      expect(frame.index.length).toBeGreaterThan(0);
      expect(overlaps(frame)).toEqual([]);
    });
  }
});
