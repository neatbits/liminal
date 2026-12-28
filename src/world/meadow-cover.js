// Gresset og blomstene i landskapet (world/meadow-grass.js) slår opp i to små kart over feltet, laget her: høyden og hvor det er
// gress (hvert halve meter), og lyset (hver meter, midt i rutene – der bakken også bakes, så lysfeltets buffer gjenbrukes). Gress
// er det i terrengruter under åpen himmel, unntatt på stien: kanten går der stiverdien er ½ (world/terrain-floor.js pathValue),
// så strået slutter der gruset begynner. Ren logikk.
import { TILE } from '../core/level.js';
import { floorAt } from '../core/heights.js';
import { outdoorMask, terrainAt, terrainNormal } from '../core/terrain.js';
import { FINISH } from '../core/zones.js';
import { getTheme } from '../core/themes.js';
import { pathValue } from './terrain-floor.js';

export const COVER_RES = 2; // punkter per meter i høyde-/gresskartet

/** Gresskart for innendørs gressflater (FINISH.LAWN i Atrium 24, klostergården 57, Vinterhagen 61, 41, 84 m.fl.). */
function indoorLawnCover(level, field) {
  const { w, h } = level;
  const at = (x, z) => z * w + x;
  const lawn = (x, z) => x >= 0 && z >= 0 && x < w && z < h && level.tiles[at(x, z)] === TILE.FLOOR && level.finish[at(x, z)] === FINISH.LAWN && !level.decks[at(x, z)];
  const [W, H] = [w * COVER_RES, h * COVER_RES];
  const ground = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const [x, z] = [(i + 0.5) / COVER_RES, (j + 0.5) / COVER_RES];
      const [cx, cz] = [Math.floor(x), Math.floor(z)];
      const k = (j * W + i) * 4;
      ground[k + 3] = 1;
      if (!lawn(cx, cz)) continue;
      ground[k] = floorAt(level, cx, cz);
      // Trekk gresset litt inn fra kanter mot vegg/flis så strå aldri stikker ut av plantebed eller gjennom vegger.
      const fx = x - cx, fz = z - cz;
      const edge = (!lawn(cx - 1, cz) && fx < 0.22) || (!lawn(cx + 1, cz) && fx > 0.78)
        || (!lawn(cx, cz - 1) && fz < 0.22) || (!lawn(cx, cz + 1) && fz > 0.78);
      ground[k + 1] = edge ? 0.35 : 0.92;
    }
  }
  const light = new Float32Array(w * h * 4);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const k = at(x, z) * 4;
      light[k + 3] = 1;
      if (!lawn(x, z)) continue;
      const s = field ? field.sample(x + 0.5, floorAt(level, x, z), z + 0.5, 0, 1, 0) : [1, 1, 1];
      light.set([s[0], s[1], s[2]], k);
    }
  }
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      if (lawn(x, z)) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dz]) => lawn(x + dx, z + dz));
      if (near) light.copyWithin(at(x, z) * 4, at(x + near[0], z + near[1]) * 4, at(x + near[0], z + near[1]) * 4 + 3);
    }
  }
  return { w, h, ground, light, indoor: true };
}

/**
 * { w, h, ground, light, indoor? } eller null. Gir ekte 3D-gresstrå både i landskapet (meadow) og på innendørs gressflater (FINISH.LAWN).
 */
export function meadowCover(level, field) {
  const mask = outdoorMask(level);
  if (!mask || !getTheme(level.theme).surfaces.floor?.meadow) {
    return level.finish?.includes(FINISH.LAWN) ? indoorLawnCover(level, field) : null;
  }
  const { w, h } = level;
  const at = (x, z) => z * w + x;
  const terrain = (x, z) => x >= 0 && z >= 0 && x < w && z < h && mask[at(x, z)] === 1 && level.tiles[at(x, z)] === TILE.FLOOR && !level.decks[at(x, z)];
  const path = (x, z) => x >= 0 && z >= 0 && x < w && z < h && ((terrain(x, z) && level.finish[at(x, z)] === FINISH.TILES) || level.tiles[at(x, z)] === TILE.DOOR);
  // Stiverdien midt i hver rute; det som ikke er terreng (vegger, hus, vann), regnes som sti: ikke noe gress.
  const pv = new Float32Array(w * h);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) pv[at(x, z)] = terrain(x, z) ? pathValue((a, b) => (path(a, b) ? 1 : 0), x, z) : 1;
  const pvAt = (x, z) => pv[at(Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, z)))];
  const [W, H] = [w * COVER_RES, h * COVER_RES];
  const ground = new Float32Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const [x, z] = [(i + 0.5) / COVER_RES, (j + 0.5) / COVER_RES];
      const [cx, cz] = [Math.floor(x), Math.floor(z)];
      const k = (j * W + i) * 4;
      ground[k + 3] = 1;
      if (!terrain(cx, cz)) continue;
      ground[k] = terrainAt(level, x, z);
      // Bilineært mellom rutemidtene, som marching squares i terrain-floor.js.
      const [gx, gz] = [x - 0.5, z - 0.5];
      const [x0, z0] = [Math.floor(gx), Math.floor(gz)];
      const [fx, fz] = [gx - x0, gz - z0];
      const top = pvAt(x0, z0) + (pvAt(x0 + 1, z0) - pvAt(x0, z0)) * fx;
      const bottom = pvAt(x0, z0 + 1) + (pvAt(x0 + 1, z0 + 1) - pvAt(x0, z0 + 1)) * fx;
      ground[k + 1] = 1 - (top + (bottom - top) * fz);
    }
  }
  const light = new Float32Array(w * h * 4);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const k = at(x, z) * 4;
      light[k + 3] = 1;
      if (!terrain(x, z)) continue;
      const [px, pz] = [x + 0.5, z + 0.5];
      const n = terrainNormal(level, px, pz);
      const s = field ? field.sample(px, terrainAt(level, px, pz), pz, n[0], n[1], n[2]) : [1, 1, 1];
      light.set([s[0], s[1], s[2]], k);
    }
  }
  // Rutene uten gress får lyset fra en nabo med gress, så lyset ikke blir mørkt der kartet filtreres mot kanten av stien.
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      if (terrain(x, z)) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dz]) => terrain(x + dx, z + dz));
      if (near) light.copyWithin(at(x, z) * 4, at(x + near[0], z + near[1]) * 4, at(x + near[0], z + near[1]) * 4 + 3);
    }
  }
  return { w, h, ground, light };
}
