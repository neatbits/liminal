// Det man har sett (kartet i Noclip, view3d/minimap.js): åpne ruter innenfor en radius som man har fri sikt til fra
// øyehøyde. Vegger tegnes der de grenser til noe man har sett. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { lineOfSight } from './sightline.js';
import { floorAt } from '../core/heights.js';

export const SIGHT = 9; // m man ser (og husker) rundt seg
const EYE = 1.5;

/**
 * Merker rutene man ser fra (x, z) i seen (Uint8Array, w × h). heights: cellHeights(level) fra world/lighting.js, laget
 * én gang per rom (den gjør siktlinjene mye raskere). floor: gulvet man står på (m) – øyet er EYE over det, så man ser også fra
 * hevet gulv (oppe på bakken i Level 0, et galleri). Returnerer antall nye ruter.
 */
export function reveal(level, seen, x, z, heights = null, radius = SIGHT, floor = 0) {
  const eye = floor + EYE;
  let fresh = 0;
  const [cx, cz] = [Math.floor(x), Math.floor(z)];
  const r = Math.ceil(radius);
  for (let gz = Math.max(0, cz - r); gz <= Math.min(level.h - 1, cz + r); gz++) {
    for (let gx = Math.max(0, cx - r); gx <= Math.min(level.w - 1, cx + r); gx++) {
      const i = gz * level.w + gx;
      if (seen[i] || getTile(level, gx, gz) === TILE.WALL) continue;
      const [tx, tz] = [gx + 0.5, gz + 0.5];
      if (Math.hypot(tx - x, tz - z) > radius) continue;
      if (!lineOfSight(level, x, z, tx, tz, heights, eye, floorAt(level, gx, gz) + EYE)) continue; // i øyehøyde der også
      seen[i] = 1;
      fresh++;
    }
  }
  return fresh;
}

/**
 * Det man har sett, som kort tekst til lagringen (turen i Noclip, gen/noclip.js): lengden på hver rekke av like ruter, vekselvis
 * usett og sett (først usett), i base 36 skilt med punktum. Null når ingenting er sett.
 */
export function packSeen(seen) {
  if (!seen?.some((s) => s)) return null;
  const runs = [];
  let value = 0;
  let n = 0;
  for (const s of seen) {
    if ((s ? 1 : 0) === value) n++;
    else (runs.push(n), (value ^= 1), (n = 1));
  }
  runs.push(n);
  return runs.map((r) => r.toString(36)).join('.');
}

/** Tilbake fra packSeen til size ruter; null når teksten ikke passer (et annet nivå, ødelagt). */
export function unpackSeen(text, size) {
  if (typeof text !== 'string' || !/^[0-9a-z]+(\.[0-9a-z]+)*$/.test(text)) return null;
  const seen = new Uint8Array(size);
  let at = 0;
  let value = 0;
  for (const part of text.split('.')) {
    const n = parseInt(part, 36);
    if (at + n > size) return null;
    if (value) seen.fill(1, at, at + n);
    at += n;
    value ^= 1;
  }
  return at === size ? seen : null;
}

/** Skal ruten tegnes som vegg på kartet? En vegg ved siden av noe man har sett. */
export function seenWall(level, seen, x, z) {
  if (getTile(level, x, z) !== TILE.WALL) return false;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const [nx, nz] = [x + dx, z + dz];
    if (nx >= 0 && nz >= 0 && nx < level.w && nz < level.h && seen[nz * level.w + nx]) return true;
  }
  return false;
}
