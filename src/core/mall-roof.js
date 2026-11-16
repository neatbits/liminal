// Glasskuppelen i kjøpesenteret: et vanlig tak over atriet, med en rund kuppel i midten (world/mall-roof.js). Atriet finnes fra
// rommets gulv, vann og trapper under høyt tak (minst 6 m, uten dekke), så også eldre rom får den. Kuppelen er så stor som
// atriet gir plass til: alle rutene den dekker må ha samme flate tak. Ren logikk.
import { TILE } from './level.js';
import { ceilingAt, deckAt } from './heights.js';
import { hasAtrium } from './themes.js';

export const DOME = {
  MIN: 1.5, // m: minste radius, ellers ingen kuppel
  MAX: 7, // m: største radius
  MARGIN: 1, // m med vanlig tak mellom kuppelen og atriets kant
  RISE: 0.5, // høyden over taket i forhold til radien (en flat kuppel)
};

/**
 * Kuppelen over atriet, eller null: { cx, cz, r, rise, base, x0, z0, x1, z1, mask } – midten, radien, høyden over taket, takhøyden,
 * rutene den dekker (x1/z1 eksklusive) og mask (1 per rute som kuppelen er over: der bygges taket rundt hullet av world/mall-roof.js).
 */
export function mallRoof(level) {
  // covered: en etasje ligger over (core/stairwells.js) – kuppelen hører til toppen av bygget.
  if (!hasAtrium(level) || level.covered) return null;
  let x0 = level.w, z0 = level.h, x1 = -1, z1 = -1, base = Infinity;
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      const i = z * level.w + x, t = level.tiles[i];
      if (![TILE.FLOOR, TILE.WATER, TILE.STAIRS].includes(t) || level.finish[i] || deckAt(level, x, z) || ceilingAt(level, x, z) < 6) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      base = Math.min(base, ceilingAt(level, x, z));
    }
  }
  if (x1 < 0) return null;
  const flat = (x, z) => {
    const i = z * level.w + x;
    return x >= 0 && z >= 0 && x < level.w && z < level.h && level.tiles[i] !== TILE.WALL && !level.finish[i] && Math.abs(ceilingAt(level, x, z) - base) < 0.05;
  };
  const cx = (x0 + x1 + 1) / 2, cz = (z0 + z1 + 1) / 2;
  const fit = Math.min(DOME.MAX, Math.min(x1 - x0 + 1, z1 - z0 + 1) / 2 - DOME.MARGIN);
  for (let r = Math.floor(fit * 2) / 2; r >= DOME.MIN; r -= 0.5) {
    const cells = domeCells(cx, cz, r);
    if (!cells.every(([x, z]) => flat(x, z))) continue;
    const mask = new Uint8Array(level.w * level.h);
    for (const [x, z] of cells) mask[z * level.w + x] = 1;
    const [lo, hi] = [(c) => Math.floor(c - r), (c) => Math.ceil(c + r)];
    return { cx, cz, r, rise: r * DOME.RISE, base, x0: lo(cx), z0: lo(cz), x1: hi(cx), z1: hi(cz), mask };
  }
  return null;
}

/** Rutene som sirkelen (midten cx/cz, radius r) går inn i. */
function domeCells(cx, cz, r) {
  const out = [];
  for (let z = Math.floor(cz - r); z < Math.ceil(cz + r); z++) {
    for (let x = Math.floor(cx - r); x < Math.ceil(cx + r); x++) {
      // Nærmeste punkt i ruten til midten.
      const dx = Math.max(x - cx, 0, cx - x - 1), dz = Math.max(z - cz, 0, cz - z - 1);
      if (Math.hypot(dx, dz) < r) out.push([x, z]);
    }
  }
  return out;
}

/** Høyden på glasset i punktet (x, z): taket ved kanten, toppen midt over (en kulekalott). Null utenfor kuppelen. */
export function roofHeight(roof, x, z) {
  const d = Math.hypot(x - roof.cx, z - roof.cz);
  return d > roof.r + 1e-9 ? null : domeHeight(roof, d);
}

/** Høyden på glasset i avstand d fra midten (d ≤ r). */
export function domeHeight(roof, d) {
  const R = (roof.r * roof.r + roof.rise * roof.rise) / (2 * roof.rise); // kulens radius
  return roof.base + roof.rise - R + Math.sqrt(Math.max(0, R * R - d * d));
}
