// Utgangene i de åpne nivåene under himmelen (dynene, snøfeltet, parkeringsplassen): dører i den usynlige kanten av feltet
// (core/houses.js ghostWalls), spredt rundt, der kanten er flat og åpen. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { exitCandidate } from './exits.js';

/** `count` dører i kanten, minst 12 ruter fra hverandre. Returnerer rutene ([[x, z]]), f.eks. til startretningen. */
export function edgeExits(level, rand, count) {
  const { w, h } = level;
  const spots = [];
  const along = (n) => 4 + Math.floor(rand() * (n - 8));
  for (let k = 0; k < 40 && spots.length < count; k++) {
    const side = (spots.length + k) % 4;
    const [x, z] = side === 0 ? [0, along(h)] : side === 1 ? [w - 1, along(h)] : side === 2 ? [along(w), 0] : [along(w), h - 1];
    if (!exitCandidate(level, x, z) || spots.some(([a, b]) => Math.abs(a - x) + Math.abs(b - z) < 12)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
    spots.push([x, z]);
  }
  return spots;
}
