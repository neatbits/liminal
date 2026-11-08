// Bakken utenfor kartet i utendørs temaer (core/terrain.js): et flatt felt fra innsiden av ytterveggen og langt ut, med
// temaets gress og samme dagslys som terrenget (bakt med lysfeltet, world/daylight.js), så landskapet fortsetter til tåken
// og himmelkuppelen (world/sky-dome.js) tar over. I Noclip begynner den ved gjerdet (`level.edge`): gangene inn og ut står i
// kanten, så den går under skuret rundt dem – litt lavere enn gulvet der (GROUND_Y), så de ikke flimrer. Ren logikk – MeshData.
import { MeshData, faceQuad } from './mesher.js';
import { isOutdoor } from '../core/terrain.js';

export const GROUND_FAR = 450; // m ut fra kartet: tåken har tatt alt før det
export const GROUND_Y = -0.05;

/** { groundFar } – tom for temaer med tak. */
export function buildOutdoorGround(level, field) {
  const mesh = new MeshData(field);
  if (!isOutdoor(level)) return { groundFar: mesh };
  const e = Math.max(1, level.edge ?? 0);
  const [x0, z0, x1, z1] = [e, 1, level.w - e, level.h - 1];
  // Rutenettet ut fra kartet: tett inntil (så lyset følger), glissent langt ute.
  const ring = [0, 4, 12, 40, 120, GROUND_FAR];
  const xs = [...ring.slice(1).reverse().map((d) => x0 - d), x0, x1, ...ring.slice(1).map((d) => x1 + d)];
  const zs = [...ring.slice(1).reverse().map((d) => z0 - d), z0, z1, ...ring.slice(1).map((d) => z1 + d)];
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      if (a >= x0 && b <= x1 && c >= z0 && d <= z1) continue; // selve kartet har terrenget
      const y = GROUND_Y;
      faceQuad(mesh, [[a, y, c], [a, y, d], [b, y, d], [b, y, c]], [0, 1, 0], [[a, c], [a, d], [b, d], [b, c]]);
    }
  }
  return { groundFar: mesh };
}
