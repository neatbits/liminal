// Saltakene over husene i landskapet (core/houses.js): to takflater fra takfoten opp til mønet, utstikk rundt hele med
// underside og vindski, og gavltrekanter i kledningen på endeveggene. Inne er det flatt tak (world/surfaces.js), så loftet
// synes aldri. Ren logikk – MeshData med bakt lys.
import { MeshData, faceQuad } from './mesher.js';
import { houses, roofTop, roofSlope, ROOF } from '../core/houses.js';
import { isOutdoor } from '../core/terrain.js';

const THICK = 0.12; // takets tykkelse ved kanten (vindskien)
const SEG = 1; // m: takflatene deles opp så lyset blir jevnt

/** Del et intervall i biter på høyst SEG. */
function steps(a, b) {
  const n = Math.max(1, Math.ceil((b - a) / SEG - 1e-6));
  return Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
}

/** { roof, gable } for rommet; tomme for temaer med tak. */
export function buildHouseRoofs(level, field) {
  const out = { roof: new MeshData(field), gable: new MeshData(field) };
  if (!isOutdoor(level)) return out;
  for (const house of houses(level)) roof(out, house);
  return out;
}

/**
 * Ett tak. Regnes i et lokalt (a, b)-plan: a langs mønet, b på tvers; point() gjør det om til verden. Mønet går langs x når
 * alongX, ellers langs z.
 */
function roof(out, house) {
  const o = ROOF.OVERHANG;
  const [a0, a1, b0, b1] = house.alongX ? [house.x0, house.x1, house.z0, house.z1] : [house.z0, house.z1, house.x0, house.x1];
  const mid = (b0 + b1) / 2;
  const slope = roofSlope(house);
  const point = (a, b, y) => (house.alongX ? [a, y, b] : [b, y, a]);
  const height = (a, b) => (house.alongX ? roofTop(house, a, b) : roofTop(house, b, a));
  const len = Math.hypot(1, slope);
  const normal = (side, up = 1) => {
    const [nb, ny] = [(side * slope) / len, 1 / len];
    return house.alongX ? [0, ny * up, nb * up] : [nb * up, ny * up, 0];
  };
  const along = steps(a0 - o, a1 + o);
  for (const side of [-1, 1]) {
    // Fra kanten av utstikket opp til mønet; v = avstanden langs skråningen.
    const across = steps(0, mid - b0 + o).map((d) => mid + side * (mid - b0 + o - d));
    const vAt = (b) => (Math.abs(mid - b0 + o) - Math.abs(b - mid)) * len;
    for (let i = 0; i + 1 < along.length; i++) {
      for (let j = 0; j + 1 < across.length; j++) {
        const [pa, pb, qa, qb] = [along[i], across[j], along[i + 1], across[j + 1]];
        const quad = [point(pa, pb, height(pa, pb)), point(qa, pb, height(qa, pb)), point(qa, qb, height(qa, qb)), point(pa, qb, height(pa, qb))];
        faceQuad(out.roof, quad, normal(side), [[pa, vAt(pb)], [qa, vAt(pb)], [qa, vAt(qb)], [pa, vAt(qb)]]);
      }
    }
    // Undersiden av utstikket langs takfoten, og vindskien (kanten).
    const [edge, wall] = [mid + side * (mid - b0 + o), mid + side * (mid - b0)];
    const under = (a, b) => height(a, b) - THICK;
    for (let i = 0; i + 1 < along.length; i++) {
      const [pa, qa] = [along[i], along[i + 1]];
      faceQuad(out.roof, [point(pa, edge, under(pa, edge)), point(qa, edge, under(qa, edge)), point(qa, edge, height(qa, edge)), point(pa, edge, height(pa, edge))],
        house.alongX ? [0, 0, side] : [side, 0, 0]);
    }
    // Undersiden bare mellom gavlene: utenfor dem dekker undersiden av gavlutstikket hjørnet (ellers to flater oppå hverandre).
    const inner = steps(a0, a1);
    for (let i = 0; i + 1 < inner.length; i++) {
      const [pa, qa] = [inner[i], inner[i + 1]];
      faceQuad(out.roof, [point(pa, edge, under(pa, edge)), point(qa, edge, under(qa, edge)), point(qa, wall, under(qa, wall)), point(pa, wall, under(pa, wall))], normal(-side, -1));
    }
  }
  // Endene: gavltrekanten på veggen, undersiden av utstikket over den og vindskien langs takkanten.
  for (const [end, sign] of [[a0, -1], [a1, 1]]) {
    const n = house.alongX ? [sign, 0, 0] : [0, 0, sign];
    const tip = height(end, mid);
    const uv = (b, y) => [b, y - house.floor];
    faceQuad(out.gable, [point(end, b0, house.eave), point(end, b1, house.eave), point(end, mid, tip), point(end, mid, tip)], n,
      [uv(b0, house.eave), uv(b1, house.eave), uv(mid, tip), uv(mid, tip)]);
    const face = end + sign * o;
    for (const [from, to] of [[b0 - o, mid], [mid, b1 + o]]) {
      const top = (b) => height(face, b);
      faceQuad(out.roof, [point(face, from, top(from) - THICK), point(face, to, top(to) - THICK), point(face, to, top(to)), point(face, from, top(from))], n);
      faceQuad(out.roof, [point(end, from, top(from) - THICK), point(face, from, top(from) - THICK), point(face, to, top(to) - THICK), point(end, to, top(to) - THICK)], [0, -1, 0]);
    }
  }
}
