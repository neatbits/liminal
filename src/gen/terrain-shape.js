// Formingen av terreng under åpen himmel (landskapet, gen/meadow.js, og dynene, gen/dunes.js): høydene H (m, én per rute) gjøres
// gåbare – aldri brattere enn man går opp – uten å bli kantete. Ren logikk.
import { TILE } from '../core/level.js';
import { TERRAIN_STEP } from '../core/terrain.js';

export const STEP = TERRAIN_STEP - 0.05; // margin: høydene rundes til desimeter etterpå

/** Senker alt like mye til den bratteste skråningen er høyst `round` m per rute: da kapper ikke limitSlope noe. */
export function capSlope(level, H, round) {
  const { w } = level;
  let steep = 0;
  for (let i = w; i < H.length; i++) steep = Math.max(steep, Math.abs(H[i] - H[i - 1]), Math.abs(H[i] - H[i - w]));
  if (steep > round) for (let i = 0; i < H.length; i++) H[i] *= round / steep;
}

/** Snittet av 3 × 3 ruter, `passes` ganger, for alle som ikke er faste: runder toppene og knekkene. */
export function smooth(level, H, fixed, passes) {
  const { w, h } = level;
  for (let p = 0; p < passes; p++) {
    const src = H.slice();
    for (let z = 1; z < h - 1; z++) {
      for (let x = 1; x < w - 1; x++) {
        const i = z * w + x;
        if (fixed[i]) continue;
        let sum = 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) sum += src[i + dz * w + dx];
        H[i] = sum / 9;
      }
    }
  }
}

/**
 * Ingen rute stiger mer enn STEP over en nabo: de som ikke er faste, senkes (frem og tilbake over feltet til ingenting endres).
 * Bare senking, så det alltid går opp: de faste rutene (kanten, hagene) er de laveste der de ligger.
 */
export function limitSlope(level, H, fixed, passes = 1000) {
  const { w, h } = level;
  for (let p = 0; p < passes; p++) {
    let changed = false;
    for (let z = 1; z < h - 1; z++) {
      for (let x = 1; x < w - 1; x++) {
        const i = p % 2 ? (h - 1 - z) * w + (w - 1 - x) : z * w + x;
        if (fixed[i]) continue;
        const v = Math.min(H[i], Math.min(H[i - 1], H[i + 1], H[i - w], H[i + w]) + STEP);
        if (Math.abs(v - H[i]) < 1e-4) continue;
        H[i] = v;
        changed = true;
      }
    }
    if (!changed) break;
  }
}

/** Høydene inn i rommet (desimeter, bare gulvruter). */
export function writeHeights(level, H) {
  for (let i = 0; i < H.length; i++) level.floors[i] = level.tiles[i] === TILE.FLOOR ? Math.max(0, Math.round(H[i] * 10)) : 0;
}

/** 0 ved kanten (ut til fade[0] ruter inn), så en myk stigning til 1 ved fade[1]. edge: ruter som er kant på hver side i x. */
export function edgeFade(level, x, z, fade, edge = 0) {
  const d = Math.min(x - edge, z, level.w - 1 - edge - x, level.h - 1 - z);
  const t = Math.max(0, Math.min(1, (d - fade[0]) / (fade[1] - fade[0])));
  return { d, f: t * t * (3 - 2 * t) };
}
