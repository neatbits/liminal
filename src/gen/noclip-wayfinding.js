// Diegetisk retningssans mot neste nivå i Noclip: henger opp et diskré EXIT-skilt ved åpningen til østsømmen
// (og eventuelt ett underveis i store kommersielle/transitt-rom) slik at spilleren naturlig ser veien videre uten HUD-piler.
// Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { getTheme } from '../core/themes.js';
import { reachableCells } from './tapes.js';
import { SEAM } from './zone-corridor.js';

/** Temaer som naturlig har EXIT-skilt på veggene (ikke utendørs, ikke basseng/drivhus/eng). */
export const WAYFINDING_THEMES = new Set([
  'level0', 'office', 'parking', 'hotel', 'basement', 'mall', 'school',
  'hospital', 'airport', 'library', 'subway', 'arcade', 'supermarket', 'cinema',
]);

// Skiltet henger med overkanten her (lift + høyde); taket må være litt over. Lave ganger (2,3 m, tech/narrow) holder.
const SIGN_TOP = OBJECTS.exitsign.lift + OBJECTS.exitsign.size[1] + 0.03;

/** Prøver å henge et `exitsign` på en ledig vegg ved (x, z) med retning `rot` (0=S, 1=W, 2=N, 3=E). */
function trySign(level, reach, taken, x, z, rot) {
  if (x <= 1 || x >= level.w - 1 || z <= 1 || z >= level.h - 1) return null;
  const idx = z * level.w + x;
  if (!reach[idx] || getTile(level, x, z) !== TILE.FLOOR) return null;
  if (ceilingAt(level, x, z) < SIGN_TOP || taken.has(idx)) return null;
  const sign = { id: 'exitsign', x, z, rot, wayfinding: true };
  if (!objectFits(level, sign, [...level.objects, sign])) return null;
  level.objects = [...level.objects, sign];
  taken.add(idx);
  return sign;
}

/**
 * Plasserer 1–2 EXIT-skilt som leder mot østsømmen (exitRow, rows). Returnerer listen over plasserte skilt.
 */
export function placeWayfinding(level, startCell, exitRow, rows = 3) {
  if (!WAYFINDING_THEMES.has(level.theme) || getTheme(level.theme)?.outdoor) return [];
  if (level.flight || level.mezzanine || level.scene) return []; // håndbygde rom, bynivåer og overlooks trenger ikke ekstra EXIT-skilt
  const reach = reachableCells(level, startCell[0] + 0.5, startCell[1] + 0.5);
  const taken = footprintCells(level);
  const placed = [];

  // 1. Ved munningen av utgangsgangen: først på østveggen ved siden av åpningen (rot = 1), ellers på nord-/sørveggen inn mot åpningen.
  const mouthX = level.w - SEAM.S - 1;
  const flankZ = [exitRow - 1, exitRow + rows, exitRow - 2, exitRow + rows + 1];
  for (const z of flankZ) {
    if (getTile(level, mouthX + 1, z) !== TILE.WALL) continue;
    const s = trySign(level, reach, taken, mouthX, z, 1);
    if (s) { placed.push(s); break; }
  }
  if (!placed.length) {
    for (let dx = 0; dx <= 8 && !placed.length; dx++) { // inn i rommet fra munningen
      const x = mouthX - dx;
      for (const [z, wz, rot] of [[exitRow, exitRow - 1, 0], [exitRow + rows - 1, exitRow + rows, 2]]) {
        if (getTile(level, x, wz) !== TILE.WALL) continue;
        const s = trySign(level, reach, taken, x, z, rot);
        if (s) { placed.push(s); break; }
      }
    }
  }

  // 2. På store/brede nivåer (w >= 54): ett skilt til omtrent 60 % utover i rommet mot utgangsraden.
  if (level.w >= 54) {
    const midX = Math.round(SEAM.S + (level.w - SEAM.S * 2) * 0.62);
    const targetZ = exitRow + Math.floor(rows / 2);
    let best = null;
    for (let dx = -5; dx <= 5; dx++) {
      for (let dz = -6; dz <= 6; dz++) {
        const [x, z] = [midX + dx, targetZ + dz];
        if (x <= SEAM.S + 2 || x >= mouthX - 2 || z <= 1 || z >= level.h - 2) continue;
        const idx = z * level.w + x;
        if (!reach[idx] || getTile(level, x, z) !== TILE.FLOOR || taken.has(idx)) continue;
        // Foretrekk vegg mot øst (rot 1, vendt mot spilleren som kommer vestfra), ellers nord/sør.
        const rot = getTile(level, x + 1, z) === TILE.WALL ? 1
          : getTile(level, x, z - 1) === TILE.WALL ? 0
            : getTile(level, x, z + 1) === TILE.WALL ? 2 : -1;
        if (rot < 0) continue;
        const score = Math.hypot(dx, dz) + (rot === 1 ? 0 : 2);
        if (!best || score < best.score) best = { x, z, rot, score };
      }
    }
    if (best) {
      const s = trySign(level, reach, taken, best.x, best.z, best.rot);
      if (s) placed.push(s);
    }
  }

  return placed;
}
