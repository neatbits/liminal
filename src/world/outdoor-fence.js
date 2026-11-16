// Gjerdet langs kanten av landskapet (core/terrain.js): hvitt stakitt der feltet møter den usynlige kanten (core/houses.js
// ghostWalls) – ytterveggen, og i Noclip kanten utenfor gangene. Det er en del av landskapet, ikke gjenstander (rommet har en grense
// på antall), så også et landskap man tegner selv får det. Man ser det bare innenfra: bare flatene som vender inn i feltet, spisse
// spiler, to sprosser og en stolpe per meter. Ren logikk – MeshData med bakt lys.
import { TILE } from '../core/level.js';
import { outdoorMask, ghostWalls } from '../core/houses.js';
import { terrainCorner, isOutdoor } from '../core/terrain.js';
import { getTheme } from '../core/themes.js';
import { MeshData, faceQuad } from './mesher.js';
import { SIDES } from './caps.js';

const PICKETS = 8; // per meter
const PICKET = { w: 0.075, h: 0.9, tip: 0.05, inset: 0.03 };
const RAILS = [[0.25, 0.31], [0.67, 0.73]];
const POST = { w: 0.08, h: 1.02, d: 0.08 };

/** { fence } – tom for temaer med tak. */
export function buildOutdoorFence(level, field) {
  const mesh = new MeshData(field);
  if (!isOutdoor(level) || getTheme(level.theme).fence === false) return { fence: mesh }; // dynene har ikke noe gjerde
  const mask = outdoorMask(level);
  const ghost = ghostWalls(level, mask);
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      const i = z * level.w + x;
      if (!mask[i] || level.tiles[i] !== TILE.FLOOR) continue;
      for (const s of SIDES) {
        const [nx, nz] = [x + s.dx, z + s.dz];
        if (nx < 0 || nz < 0 || nx >= level.w || nz >= level.h || !ghost[nz * level.w + nx]) continue;
        segment(mesh, level, [x + s.L[0], z + s.L[1]], [x + s.R[0], z + s.R[1]], s.n);
      }
    }
  }
  return { fence: mesh };
}

/** Én meter gjerde langs kanten L → R, sett fra feltet (n peker inn i det). */
function segment(mesh, level, L, R, n) {
  const ground = (t) => {
    const a = terrainCorner(level, L[0], L[1]) ?? 0;
    const b = terrainCorner(level, R[0], R[1]) ?? 0;
    return a + (b - a) * t;
  };
  const at = (t, out, y) => [L[0] + (R[0] - L[0]) * t + n[0] * out, y, L[1] + (R[1] - L[1]) * t + n[2] * out];
  const up = (t, out, y0, y1) => [at(t, out, y0), at(t, out, y0).map((v, k) => (k === 1 ? y1 : v))];
  // Spilene, spisse i toppen.
  for (let k = 0; k < PICKETS; k++) {
    const [t0, t1] = [(k + 0.5) / PICKETS - PICKET.w / 2, (k + 0.5) / PICKETS + PICKET.w / 2];
    const g = ground((t0 + t1) / 2);
    const [a0, a1] = up(t0, PICKET.inset, g, g + PICKET.h);
    const [b0, b1] = up(t1, PICKET.inset, g, g + PICKET.h);
    faceQuad(mesh, [a0, b0, b1, a1], n);
    const tip = at((t0 + t1) / 2, PICKET.inset, g + PICKET.h + PICKET.tip);
    faceQuad(mesh, [a1, b1, tip, tip], n);
  }
  // Sprossene bak spilene, og stolpen i den ene enden.
  for (const [y0, y1] of RAILS) {
    const [g0, g1] = [ground(0), ground(1)];
    faceQuad(mesh, [at(0, 0.005, g0 + y0), at(1, 0.005, g1 + y0), at(1, 0.005, g1 + y1), at(0, 0.005, g0 + y1)], n);
  }
  const g = ground(0);
  const [p0, p1] = [POST.w / 2, POST.d];
  faceQuad(mesh, [at(0, p1, g), at(p0 * 2, p1, g), at(p0 * 2, p1, g + POST.h), at(0, p1, g + POST.h)], n);
  faceQuad(mesh, [at(p0 * 2, 0, g), at(p0 * 2, p1, g), at(p0 * 2, p1, g + POST.h), at(p0 * 2, 0, g + POST.h)], [R[0] - L[0], 0, R[1] - L[1]]);
  faceQuad(mesh, [at(0, 0, g + POST.h), at(p0 * 2, 0, g + POST.h), at(p0 * 2, p1, g + POST.h), at(0, p1, g + POST.h)], [0, 1, 0]);
}
