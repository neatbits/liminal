// Gulvet i landskapet (world/outdoor-surfaces.js): terrenget med høyden fra core/terrain.js, og stien (belegget) med skrå kanter
// i stedet for trapper. Overgangen mellom grus og gress regnes med «marching squares» på det forskjøvne rutenettet mellom
// rutenes midtpunkter: en sti på én rute holder seg én rute bred, og en trappete sti blir en skrå. Hver slik firkant (fra midten
// av én rute til midten av naboen på skrå) bygges av ruten øverst til venstre; inntil vegger og hus bygges hver kvart rute for
// seg, med samme belegg som ruten og skygge mot veggen. Ren logikk.
import { terrainAt, terrainNormal } from '../core/terrain.js';
import { faceQuad } from './mesher.js';
import { edgeShade } from './edge-shade.js';

function normal(a, b, c) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1;
  const s = n[1] < 0 ? -1 : 1; // alltid oppover
  return [(n[0] / len) * s, (n[1] / len) * s, (n[2] / len) * s];
}

/** En flat-ish mangekant [[x, z], …] (konveks, i rekkefølge) på terrenget, som vifte av trekanter. */
function polygon(level, mesh, points, ao = () => 1) {
  const p = points.map(([x, z]) => [x, terrainAt(level, x, z), z]);
  const uv = (q) => [q[0], q[2]];
  const smooth = (q) => terrainNormal(level, q[0], q[2]); // normalen i hvert hjørne: lyset går jevnt over de runde åsene
  if (p.length === 4) {
    faceQuad(mesh, p, normal(p[0], p[1], p[2]), p.map(uv), p.map(smooth), p.map((q) => ao(q[0], q[2])));
    return;
  }
  for (let k = 1; k + 1 < p.length; k++) {
    const tri = [p[0], p[k], p[k + 1], p[k + 1]];
    faceQuad(mesh, tri, normal(p[0], p[k], p[k + 1]), tri.map(uv), tri.map(smooth), tri.map((q) => ao(q[0], q[2])));
  }
}

/**
 * Firkanten rundt rutehjørnet (gx, gz), fra midten av de fire rutene rundt det: delt mellom grus (stien) og gress der stien
 * går. v: hvor mye sti det er i hver av de fire rutene (0–1, se pathValue): [øverst til venstre, øverst til høyre, nederst til
 * høyre, nederst til venstre]. Kanten går der verdien er ½ – mellom to ruter der den er, så stien får jevne kurver.
 */
function splitSquare(level, c, v, { grass, gravel }, ao) {
  const path = v.map((x) => x >= 0.5);
  const n = path.filter(Boolean).length;
  if (n === 0 || n === 4) return polygon(level, n ? gravel : grass, c, ao);
  const cross = (a, b) => {
    const t = Math.min(0.95, Math.max(0.05, (0.5 - v[a]) / (v[b] - v[a])));
    return [c[a][0] + (c[b][0] - c[a][0]) * t, c[a][1] + (c[b][1] - c[a][1]) * t];
  };
  // Rundt kanten: hjørne, (punktet der belegget skifter), neste hjørne …
  const ring = [];
  for (let k = 0; k < 4; k++) {
    ring.push({ p: c[k], path: path[k], corner: true });
    const next = (k + 1) % 4;
    if (path[k] !== path[next]) ring.push({ p: cross(k, next), edge: true });
  }
  if (n === 2 && path[0] === path[2]) {
    // På skrå: det som er mest av i midten, henger sammen gjennom firkanten; de to andre hjørnene får hver sin trekant.
    const through = (v[0] + v[1] + v[2] + v[3]) / 4 >= 0.5;
    const [band, corners] = through ? [gravel, grass] : [grass, gravel];
    polygon(level, band, ring.filter((r) => r.edge || r.path === through).map((r) => r.p), ao);
    ring.forEach((r, k) => {
      if (!r.corner || r.path === through) return;
      polygon(level, corners, [ring[(k + ring.length - 1) % ring.length].p, r.p, ring[(k + 1) % ring.length].p], ao);
    });
    return;
  }
  // Ellers ett sammenhengende stykke av hver: begynn rett etter et skifte, så punktene kommer i rekkefølge.
  const start = ring.findIndex((r) => r.edge);
  const ordered = [...ring.slice(start), ...ring.slice(0, start)];
  for (const [mesh, want] of [[gravel, true], [grass, false]]) {
    polygon(level, mesh, ordered.filter((r) => r.edge || r.path === want).map((r) => r.p), ao);
  }
}

/**
 * Hvor mye sti det er i ruten: halvparten fra ruten selv og en åttendedel fra hver nabo. En rett sti holder bredden (kanten
 * ligger mellom rutene), trappetrinn på skrå glattes ut, og en sti på én rute blir litt smalere enn ruten.
 */
export function pathValue(path, x, z) {
  return 0.5 * path(x, z) + 0.125 * (path(x - 1, z) + path(x + 1, z) + path(x, z - 1) + path(x, z + 1));
}
/**
 * Gulvet i én terrengrute. ctx: { terrain(x, z), path(x, z), closes(x, z), k } – om naboruten er terreng, om den er sti, og
 * skyggen mot vegger (world/edge-shade.js).
 */
export function terrainCell(level, cx, cz, meshes, ctx) {
  for (const [qx, qz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const [gx, gz] = [cx + qx, cz + qz];
    const cells = [[gx - 1, gz - 1], [gx, gz - 1], [gx, gz], [gx - 1, gz]];
    if (cells.every(([x, z]) => ctx.terrain(x, z))) {
      if (qx === 1 && qz === 1) {
        const c = [[gx - 0.5, gz - 0.5], [gx + 0.5, gz - 0.5], [gx + 0.5, gz + 0.5], [gx - 0.5, gz + 0.5]];
        splitSquare(level, c, cells.map(([x, z]) => pathValue(ctx.path, x, z)), meshes); // denne ruten eier den
      }
      continue;
    }
    // Inntil noe som ikke er terreng (f.eks. husvegg/dør): del kvadranten med samme stibredde som nabo-firkanten (speil terrengverdien over kanten).
    const cv = cells.map(([x, z]) =>
      ctx.terrain(x, z) ? pathValue(ctx.path, x, z)
      : ctx.terrain(x, cz) ? pathValue(ctx.path, x, cz)
      : ctx.terrain(cx, z) ? pathValue(ctx.path, cx, z)
      : pathValue(ctx.path, cx, cz));
    const [x0, z0] = [cx + qx * 0.5, cz + qz * 0.5];
    const quad = [[x0, z0], [x0 + 0.5, z0], [x0 + 0.5, z0 + 0.5], [x0, z0 + 0.5]];
    const qv = quad.map(([px, pz]) => {
      const [u, w] = [px - (gx - 0.5), pz - (gz - 0.5)];
      return (1 - w) * ((1 - u) * cv[0] + u * cv[1]) + w * ((1 - u) * cv[3] + u * cv[2]);
    });
    splitSquare(level, quad, qv, meshes, (x, z) => edgeShade(cx, cz, x, z, ctx.closes, ctx.k));
  }
}
