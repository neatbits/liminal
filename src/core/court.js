// Baneoppmerkingen i gymsalen (gjenstanden courtlines, world/props-court.js): målene på gulvet den tegnes på. Oppmerkingen
// måler idrettsgulvet (belegget COURT, core/finishes.js) rundt ruten den står i, så den passer salen uten å lagre målene. Ren logikk.
import { TILE, getTile } from './level.js';
import { FINISH } from './finishes.js';

/**
 * Sammenhengende gulv langs raden og kolonnen gjennom ruten: idrettsgulvet om ruten har det, ellers vanlig gulv.
 * @returns {{ x0, x1, z0, z1 }} ruter, inklusive
 */
export function courtRect(level, x, z) {
  const court = level.finish[z * level.w + x] === FINISH.COURT;
  const open = (cx, cz) => getTile(level, cx, cz) === TILE.FLOOR && (!court || level.finish[cz * level.w + cx] === FINISH.COURT);
  let [x0, x1, z0, z1] = [x, x, z, z];
  while (open(x0 - 1, z)) x0--;
  while (open(x1 + 1, z)) x1++;
  while (open(x, z0 - 1)) z0--;
  while (open(x, z1 + 1)) z1++;
  return { x0, x1, z0, z1 };
}

/**
 * Banen i gjenstandens egne akser (dreid med rot som i world/objects.js): lengden L langs lokal x og bredden W langs lokal z
 * (meter), og midten av gulvet (dx, dz) fra midten av ruten gjenstanden står i.
 */
export function courtFrame(level, o) {
  const r = courtRect(level, o.x, o.z);
  const wx = (r.x0 + r.x1 + 1) / 2 - (o.x + 0.5);
  const wz = (r.z0 + r.z1 + 1) / 2 - (o.z + 0.5);
  const a = (-(o.rot & 3) * Math.PI) / 2; // verden = R(a) · lokal, så lokal = R(-a) · verden
  const [c, s] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const [nx, nz] = [r.x1 - r.x0 + 1, r.z1 - r.z0 + 1];
  const odd = o.rot & 1;
  return { L: odd ? nz : nx, W: odd ? nx : nz, dx: c * wx - s * wz + 0, dz: s * wx + c * wz + 0 };
}

export const RIM_IN = 1.575; // m: midten av kurven fra baselinjen (full størrelse)

/**
 * Banen innenfor et gulv på L × W meter: halve lengden og bredden (full størrelse 28 × 15 m når det er plass, med fri sone rundt),
 * skalaen for feltene og kurvene, og om banen er stor nok til felt og kurver (`keys`).
 */
export function courtSize(L, W) {
  const margin = Math.min(L, W) >= 10 ? 1 : 0.5; // fri sone mellom linjene og veggen
  const hl = Math.min(14, Math.max(1, L / 2 - margin));
  const hw = Math.min(7.5, Math.max(1, W / 2 - margin));
  return { hl, hw, s: Math.min(1, (2 * hw) / 15, (2 * hl) / 28), keys: 2 * hl >= 8 && 2 * hw >= 5 };
}

/**
 * Kurvene på banen som oppmerkingen `o` tegner: midten av hver kurv i verden ({ x, z }) og retningen den vender (`face`, mot midten
 * av banen). Tom når banen er for liten til felt.
 */
export function basketSpots(level, o) {
  const { L, W, dx, dz } = courtFrame(level, o);
  const { hl, s, keys } = courtSize(L, W);
  if (!keys) return [];
  const a = (-(o.rot & 3) * Math.PI) / 2;
  const [c, sn] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  const u = [c, -sn]; // lokal +x i verden
  const [cx, cz] = [o.x + 0.5 + dx * c + dz * sn, o.z + 0.5 - dx * sn + dz * c];
  const reach = hl - RIM_IN * s;
  return [-1, 1].map((side) => ({ x: cx + side * reach * u[0] + 0, z: cz + side * reach * u[1] + 0, face: [-side * u[0] + 0, -side * u[1] + 0] }));
}
