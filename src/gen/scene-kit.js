// Felles hjelp for scenene i Noclip (gen/noclip-scenes.js): en sal med gulv, lys i et rutenett, vinduer i ytterveggen og
// gjenstander. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { yawFromDir } from '../core/spawn.js';
import { fillRect } from './util.js';

/**
 * En sal: gulv innenfor rammen (margin ruter fra hver ende i x, én rute vegg i z), takhøyde `height` m. Returnerer
 * { level, x0, x1, z0, z1 } (gulvet, inklusive).
 */
export function hall(theme, [w, h], height, name, margin) {
  const level = createLevel({ theme, w, h, height, name });
  const [x0, x1, z0, z1] = [margin, w - margin - 1, 1, h - 2];
  fillRect(level, x0, z0, x1, z1, TILE.FLOOR);
  level.spawn = { x: x0 + 1.5, z: h / 2, a: yawFromDir(1, 0) };
  return { level, x0, x1, z0, z1 };
}

/** Lys i taket der (x − x0) % dx === ox og (z − z0) % dz === oz, på gulvruter innenfor [x0, z0, x1, z1]. */
export function lightGrid(level, [x0, z0, x1, z1], [dx, dz], [ox, oz], kind = LIGHT.ON) {
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      if ((x - x0) % dx === ox && (z - z0) % dz === oz && level.tiles[i] === TILE.FLOOR) level.lights[i] = kind;
    }
  }
}

/** Vinduer i ytterveggen (rad z) fra x0 til x1, med vegg (en sprosse) for hver `every` rute. */
export function windowRow(level, z, x0, x1, every = 4) {
  for (let x = x0; x <= x1; x++) if ((x - x0) % every !== 0 && level.tiles[z * level.w + x] === TILE.WALL) level.meta[z * level.w + x] |= 1;
}

/** Legger til en gjenstand og returnerer den. */
export function put(level, id, x, z, rot = 0, more = {}) {
  const o = { id, x, z, rot, ...more };
  level.objects = [...level.objects, o];
  return o;
}
