// Museet (Noclip 83): betongsalen (gen/concrete-halls.js) der alt er tatt bort. Sokler med støvringer, vegger med bleke merker etter
// bildene, et hvalskjelett ingen fikk ned, og én montere med lyset på: et brev. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { put } from './craft-kit.js';

export const MUSEUM_LEVEL = 83;

export function museum(level) {
  const { w, h } = level, cz = h >> 1, x0 = 14, x1 = w - 15;
  const whale = x0 + Math.round((x1 - x0) * 0.72);
  // Søylene midt i salen viker for skjelettet og monteren; de andre står.
  for (let x = whale - 7; x <= x1; x++) if (level.tiles[cz * w + x] === TILE.PILLAR) level.tiles[cz * w + x] = TILE.FLOOR;
  // Lampene over gulvet er hele her, så soklene synes; galleriene har fortsatt sine døde.
  for (let z = 6; z <= h - 7; z++) for (let x = 1; x < w - 1; x++) if (level.lights[z * w + x] === LIGHT.BROKEN) level.lights[z * w + x] = LIGHT.ON;
  for (let x = x0; x <= x1; x += 6) for (const s of [-1, 1]) if (level.tiles[(cz + s * 4) * w + x] === TILE.FLOOR) level.lights[(cz + s * 4) * w + x] = LIGHT.ON;
  level.bright = (level.bright ?? 1) * 1.6;
  put(level, { id: 'whalebones', x: whale, z: cz, rot: 0 });
  put(level, { id: 'lettercase', x: x1 - 1, z: cz, rot: 1 }); // forsiden mot den som kommer
  for (const s of [-1, 1]) put(level, { id: 'stanchion', x: x1 - 3, z: cz + s * 2, rot: 1 });
  let v = 0;
  for (const s of [-1, 1]) {
    for (let x = x0; x <= x1; x += 5) put(level, { id: 'museumplinth', x, z: cz + s * 6, rot: s < 0 ? 0 : 2, v: v++ });
    for (const [k, x] of [x0 + 5, x0 + 13, x0 + 28].entries()) put(level, { id: 'museumpanel', x, z: cz + s * 3, rot: s < 0 ? 0 : 2, v: k + (s < 0 ? 0 : 2) });
    put(level, { id: 'indoorbench', x: whale, z: cz + s * 3, rot: s < 0 ? 0 : 2 });
  }
  return level;
}
