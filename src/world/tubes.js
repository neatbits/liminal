// Runde rør (rekkverkene, stigene): sider med en normal per hjørne, så rørene ser glatte ut med glatte normaler (MeshData.smooth)
// og lyset bakes rundt dem. Ren logikk – MeshData med bakt lys.
import { faceQuad } from './mesher.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};

/**
 * Rør med radius r mellom senterpunktene a og b ([x, y, z]), med `sides` sider. caps = [ved a, ved b]: lokk i endene (en vifte av
 * firkanter i endeplanet). uv: u langs røret i meter, v rundt (0–1).
 */
export function tube(mesh, a, b, r, sides = 10, caps = [false, false]) {
  const d = sub(b, a);
  const len = Math.hypot(d[0], d[1], d[2]);
  if (len < 1e-6) return;
  const axis = [d[0] / len, d[1] / len, d[2] / len];
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(axis, u);
  const ring = Array.from({ length: sides + 1 }, (_, k) => {
    const t = (2 * Math.PI * k) / sides;
    return [0, 1, 2].map((i) => u[i] * Math.cos(t) + v[i] * Math.sin(t));
  });
  const at = (p, n) => [p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r];
  for (let k = 0; k < sides; k++) {
    const [n0, n1] = [ring[k], ring[k + 1]];
    const mid = unit([n0[0] + n1[0], n0[1] + n1[1], n0[2] + n1[2]]);
    const [v0, v1] = [k / sides, (k + 1) / sides];
    faceQuad(mesh, [at(a, n0), at(a, n1), at(b, n1), at(b, n0)], mid, [[0, v0], [0, v1], [len, v1], [len, v0]], [n0, n1, n1, n0]);
  }
  [a, b].forEach((p, end) => {
    if (!caps[end]) return;
    const n = end ? axis : axis.map((x) => -x);
    // Firkanter fra midten over to og to sider: konvekse så lenge en side er under 90°.
    for (let k = 0; k < sides; k += 2) {
      const pts = [p, at(p, ring[k]), at(p, ring[k + 1]), at(p, ring[Math.min(k + 2, sides)])];
      faceQuad(mesh, pts, n, undefined, [n, n, n, n]);
    }
  });
}
