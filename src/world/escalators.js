// Rulletrapper med børstet stål-konstruksjon, herdet glassrekkverk, blanke gummihåndløpere,
// kamplater på reposene og ren underside man kan gå under der høyden er stor nok.
import { escalatorRuns } from '../core/escalators.js';
import { MeshData, faceQuad } from './mesher.js';
import { beam } from './railings.js';

export function escalatorPoint(run, t, s, y) {
  return [run.origin[0] + run.dir[0] * t + (run.dir[0] ? 0 : s), y,
    run.origin[1] + run.dir[1] * t + (run.dir[0] ? s : 0)];
}

export function buildEscalators(level, field) {
  const out = { escalatorPanel: new MeshData(field), escalatorRail: new MeshData(field), escalatorMetal: new MeshData(field) };
  for (const r of escalatorRuns(level)) {
    const P = (t, s, y) => escalatorPoint(r, t, s, y);
    const high = r.low + r.rise;
    // Bærebjelke / lukket underside i børstet stål med langsgående kantlister (pent også sett nedenfra).
    beam(out.escalatorMetal, P(0, r.width / 2, r.low - 0.14), P(r.length, r.width / 2, high - 0.14), r.width - 0.04, 0.24);
    for (const s of [0.065, r.width - 0.065]) {
      // Lavt sokkelpanel i børstet stål nederst langs trinnene + tynn skinnelist rett under håndløperen.
      beam(out.escalatorMetal, P(0, s, r.low + 0.04), P(r.length, s, high + 0.04), 0.14, 0.34);
      beam(out.escalatorMetal, P(0, s, r.low + 0.84), P(r.length, s, high + 0.84), 0.075, 0.04);
      // Slankt, gjennomsiktig herdet glassrekkverk mellom stålsokkelen og håndløperen.
      beam(out.escalatorPanel, P(0, s, r.low + 0.52), P(r.length, s, high + 0.52), 0.032, 0.62);
      // Blank svart gummihåndløper på toppen.
      beam(out.escalatorRail, P(0, s, r.low + 0.90), P(r.length, s, high + 0.90), 0.11, 0.068);
      // Buet retur rundt topp- og bunnenden med glassfelt og stålsokkel.
      for (const [t, y, sign] of [[0, r.low, -1], [r.length, high, 1]]) {
        beam(out.escalatorMetal, P(t, s, y + 0.04), P(t + sign * 0.34, s, y + 0.04), 0.14, 0.34);
        for (let k = 0; k < 10; k++) {
          const arc = (angle, side) => P(t + sign * Math.sin(angle) * 0.34, side, y + 0.52 + Math.cos(angle) * 0.38);
          const a = k * Math.PI / 10, b = (k + 1) * Math.PI / 10;
          beam(out.escalatorRail, arc(a, s), arc(b, s), 0.11, 0.068);
          for (const side of [-1, 1]) {
            const q = s + side * 0.016;
            const n = r.dir[0] ? [0, 0, side] : [side, 0, 0];
            faceQuad(out.escalatorPanel, [P(t, q, y + 0.52 + Math.cos(a) * 0.38), arc(a, q), arc(b, q), P(t, q, y + 0.52 + Math.cos(b) * 0.38)], n);
          }
        }
      }
    }
    // Børstet stål kamplate + overgangsplate på topp- og bunnreposet.
    for (const [a, b, y] of [[-0.48, 0, r.low], [r.length, r.length + 0.48, high]]) {
      faceQuad(out.escalatorMetal, [P(a, 0.13, y + 0.018), P(b, 0.13, y + 0.018), P(b, r.width - 0.13, y + 0.018), P(a, r.width - 0.13, y + 0.018)], [0, 1, 0]);
    }
  }
  return out;
}

/** Trinn med attributter som lar vertexshaderen flytte hele trinn, uten CPU-oppdateringer. */
export function escalatorSteps(run, field) {
  const mesh = new MeshData(field);
  mesh.travel = [];
  const count = Math.max(1, Math.round(run.rise / 0.18));
  const pitch = run.length / count;
  const P = (t, s, y) => escalatorPoint(run, t, s, y);
  for (let k = 0; k <= count; k++) {
    const t = (k - 1) * pitch;
    const y0 = run.low + t * run.rise / run.length;
    const y1 = y0 + run.rise / count;
    const lo = 0.14, hi = run.width - 0.14;
    const quad = (points, normal, travel, uv) => {
      const edge = points[1].map((v, i) => v - points[0][i]);
      const next = points[2].map((v, i) => v - points[0][i]);
      const dot = (edge[1] * next[2] - edge[2] * next[1]) * normal[0] +
        (edge[2] * next[0] - edge[0] * next[2]) * normal[1] + (edge[0] * next[1] - edge[1] * next[0]) * normal[2];
      const order = dot < 0 ? [0, 3, 2, 1] : [0, 1, 2, 3];
      mesh.quad(...order.map((i) => [...points[i], ...uv[i]]), normal);
      for (const i of order) mesh.travel.push(t, ...travel[i]);
    };
    // UV.x i [0, 1] på tvers av trinnet gir presise gule sikkerhetsstriper på begge sider og forkant.
    quad([P(t, lo, y1), P(t + pitch, lo, y1), P(t + pitch, hi, y1), P(t, hi, y1)], [0, 1, 0],
      [[0, 1], [1, 1], [1, 1], [0, 1]], [[0, 1], [0, 0], [1, 0], [1, 1]]);
    quad([P(t, lo, y0), P(t, hi, y0), P(t, hi, y1), P(t, lo, y1)], [-run.dir[0], 0, -run.dir[1]],
      [[0, 0], [0, 0], [0, 1], [0, 1]], [[0, -1], [1, -1], [1, -1], [0, -1]]);
  }
  mesh.pitch = pitch;
  return mesh;
}
