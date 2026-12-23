// Veggtopper for oversiktsvisningen («dukkehuset»). En vegg som grenser mot rom er like
// høy som det høyeste taket rundt seg; massiv vegg ligger på rommets takhøyde. Der en
// veggtopp er høyere enn naboen (lavere tak eller lavere veggtopp), lukkes spranget med
// en loddrett flate, så ingen hull vises ovenfra. Over krypeganger er det massiv vegg. Ren logikk – ingen three.js.
import { TILE, getTile, inBounds } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { cornerShape } from '../core/corners.js';
import { cornerCap } from './corners.js';
import { isOutdoor } from '../core/terrain.js';
import { ghostWalls, outdoorMask } from '../core/houses.js';
import { skyCell, skyBorder, skyTop } from '../core/sky-cells.js';

// Sidene til en rute, sett innenfra. Normalen peker inn i ruten, (ux, uz) er «høyre».
export const SIDES = [
  { dx: 0, dz: -1, n: [0, 0, 1], L: [0, 0], R: [1, 0], ux: 1, uz: 0 },
  { dx: 0, dz: 1, n: [0, 0, -1], L: [1, 1], R: [0, 1], ux: -1, uz: 0 },
  { dx: -1, dz: 0, n: [1, 0, 0], L: [0, 1], R: [0, 0], ux: 0, uz: -1 },
  { dx: 1, dz: 0, n: [-1, 0, 0], L: [1, 0], R: [1, 1], ux: 0, uz: 1 },
];
const UP = [0, 1, 0];
const SKY_MARGIN = 8; // ruter: gangene i endene av flyturen (gen/zones.js SEAM.S)
const solid = (t) => t === TILE.WALL || t === TILE.CRAWL; // en krypegang går inne i veggen

/**
 * Høyeste tak blant åpne naboer (8 retninger), eller -1 når veggen er massiv. Med en etasje over
 * (`level.capMax`, core/stairwells.js) aldri over undersiden av etasjeskillet: et trapperom eller en stige
 * ved siden av har tak oppe i etasjen over, men veggen der oppe hører til den etasjen.
 */
export function capHeight(level, x, z) {
  let y = -1;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!(dx || dz) || solid(getTile(level, x + dx, z + dz))) continue;
      // Lufta i flyturen og terrassene (core/sky-cells.js) har ikke noe tak: veggene ved siden av står opp til takene på salene.
      const sky = inBounds(level, x + dx, z + dz) && skyCell(level, (z + dz) * level.w + x + dx);
      y = Math.max(y, sky ? skyTop(level, x, z) : ceilingAt(level, x + dx, z + dz));
    }
  }
  return y < 0 ? y : Math.min(y, level.capMax ?? Infinity);
}

/**
 * Høyeste tak i en krypegang i ruten eller rundt den (8 retninger), ellers -1. Toppen over og rundt en krypegang ligger aldri
 * lavere: på hevet gulv (salen med bakke ned i Level 0) lå den ellers inne i gangen, spranget opp til toppen ved åpningene sto
 * som en grå vegg på tvers av den, og toppen i veggen ved siden av skinte gjennom fugen langs gulvet.
 */
function crawlTop(level, x, z) {
  let y = -1;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) if (getTile(level, x + dx, z + dz) === TILE.CRAWL) y = Math.max(y, ceilingAt(level, x + dx, z + dz));
  }
  return y;
}

/** Som capHeight, men bare fra naboer inne i et hus (open: core/houses.js outdoorMask); uten noen: som capHeight. */
function insideCap(level, open, x, z) {
  let y = -1;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!(dx || dz) || !inBounds(level, x + dx, z + dz) || open[(z + dz) * level.w + x + dx]) continue;
      if (!solid(getTile(level, x + dx, z + dz))) y = Math.max(y, ceilingAt(level, x + dx, z + dz));
    }
  }
  return y < 0 ? capHeight(level, x, z) : y;
}

/**
 * I landskapet: massiv vegg uten noe rom rundt seg (blokken rundt en krypegang i skuret, gen/seam-kinds.js crawl) får høyden til
 * veggene ved siden av, spredt innover fra kanten av blokken – ikke level.height: der feltet har høyt «tak» (parkeringsplassen, 9 m)
 * sto blokken som et tårn over skurtaket. Det som ikke når noen slik vegg, beholder level.height.
 */
function massInside(level, top, touches, ghost) {
  const { w, h } = level;
  const known = Uint8Array.from(touches);
  for (let pass = 0, changed = true; pass < 8 && changed; pass++) {
    changed = false;
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (known[i] || ghost[i] || !solid(level.tiles[i])) continue;
        let y = -1;
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const j = (z + dz) * w + x + dx;
            if ((dx || dz) && inBounds(level, x + dx, z + dz) && known[j] && solid(level.tiles[j])) y = Math.max(y, top[j]);
          }
        }
        if (y < 0) continue;
        top[i] = y;
        known[i] = 1;
        changed = true;
      }
    }
  }
}

/** Legger veggtopper (og sprang mellom ulike høyder) i out.caps / out.mass. */
export function addCaps(level, out) {
  const { w, h } = level;
  // Veggkilene i formede gulvruter får topp i takhøyden.
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const shape = level.tiles[z * w + x] === TILE.FLOOR ? cornerShape(level, x, z) : null;
      if (shape && !shape.water) cornerCap(out.caps, shape, shape.cy);
    }
  }
  // Den usynlige kanten i landskapet (core/houses.js ghostWalls) har ingen topp: ellers lå den som en strek langs kanten.
  const open = isOutdoor(level) ? outdoorMask(level) : null;
  const ghost = open ? ghostWalls(level, open) : null;
  const top = new Float64Array(w * h);
  const touches = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const i = z * w + x;
      if (!solid(level.tiles[i])) continue;
      // I landskapet: bare rommene inne bestemmer høyden (feltet under åpen himmel har ikke noe tak – toppen stakk opp over
      // taket på et lavt skur).
      const y = open ? insideCap(level, open, x, z) : capHeight(level, x, z);
      touches[i] = y >= 0 ? 1 : 0;
      top[i] = y >= 0 ? y : level.height;
      top[i] = Math.max(top[i], crawlTop(level, x, z));
    }
  }
  if (open) massInside(level, top, touches, ghost);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const i = z * w + x;
      if (!solid(level.tiles[i]) || ghost?.[i]) continue;
      if (level.flight && skyBorder(level, x, z, SKY_MARGIN)) continue; // kanten av kartet i flyturen: byen går videre, gangene er kledd inn
      const y = top[i];
      const mesh = touches[i] ? out.caps : out.mass;
      const shape = cornerShape(level, x, z); // åpnet hjørne: toppen bare over den massive delen
      if (shape) cornerCap(mesh, shape, y);
      else mesh.quad([x, y, z, 0, 0], [x, y, z + 1, 0, 1], [x + 1, y, z + 1, 1, 1], [x + 1, y, z, 1, 0], UP);
      for (const s of SIDES) {
        const nx = x + s.dx;
        const nz = z + s.dz;
        if (!inBounds(level, nx, nz)) continue;
        const j = nz * w + nx;
        // Mot en rute under åpen himmel (eller den usynlige kanten) går kledningen opp til takfoten: en sidekant her lå i samme plan.
        if (open?.[j] || ghost?.[j]) continue;
        const ny = solid(level.tiles[j]) ? top[j] : skyCell(level, j) ? Infinity : ceilingAt(level, nx, nz);
        if (ny >= y - 1e-6) continue;
        // Vender ut mot naboen: motsatt omløp og normal av sidene sett innenfra.
        const Lx = x + s.L[0];
        const Lz = z + s.L[1];
        const Rx = x + s.R[0];
        const Rz = z + s.R[1];
        mesh.quad([Rx, ny, Rz, 0, 0], [Lx, ny, Lz, 1, 0], [Lx, y, Lz, 1, 1], [Rx, y, Rz, 0, 1], [-s.n[0], 0, -s.n[2]]);
      }
    }
  }
}
