// Utendørs temaer (landskapet, core/themes-outdoor.js): gulvrutene er terreng. Gulvhøyden (`floors`, desimeter) er høyden midt
// i ruten som før, men bakken går jevnt mellom rutene i stedet for i trinn: hvert rutehjørne får snittet av gulvrutene rundt det,
// og høyden i et punkt er bilineær mellom rutens fire hjørner. Åser tegnes altså med gulvhøyde-penselen. Ren logikk.
import { TILE } from './level.js';
import { THEMES } from './themes.js';

/** Om rommet er under åpen himmel (ingen tak utendørs, terreng, dagslys): temaer med `outdoor` (core/themes-outdoor.js). */
export const isOutdoor = (level) => THEMES[level.theme]?.outdoor === true;

/** Høyst så mye (m) skal terrenget stige fra rute til rute: brattere går man ikke opp (world/collision.js STEP_UP). */
export const TERRAIN_STEP = 0.3;

function floorCell(level, x, z) {
  if (x < 0 || z < 0 || x >= level.w || z >= level.h) return null;
  const i = z * level.w + x;
  return level.tiles[i] === TILE.FLOOR && !level.decks[i] ? level.floors[i] / 10 : null;
}

/** Høyden i rutehjørnet (x, z): snittet av gulvrutene som møtes der, eller null uten noen. */
export function terrainCorner(level, x, z) {
  let sum = 0;
  let n = 0;
  for (const [cx, cz] of [[x - 1, z - 1], [x, z - 1], [x - 1, z], [x, z]]) {
    const f = floorCell(level, cx, cz);
    if (f === null) continue;
    sum += f;
    n++;
  }
  return n ? sum / n : null;
}

/** Bakkehøyden i punktet (x, z) i en gulvrute: bilineær mellom hjørnene. */
export function terrainAt(level, x, z) {
  const cx = Math.floor(x);
  const cz = Math.floor(z);
  const own = level.floors[cz * level.w + cx] / 10;
  const h = (dx, dz) => terrainCorner(level, cx + dx, cz + dz) ?? own;
  const fx = x - cx;
  const fz = z - cz;
  const top = h(0, 0) + (h(1, 0) - h(0, 0)) * fx;
  const bottom = h(0, 1) + (h(1, 1) - h(0, 1)) * fx;
  return top + (bottom - top) * fz;
}

/** Om punktet ligger på terreng: en gulvrute (uten dekke) i et utendørs tema. */
export function onTerrain(level, cx, cz) {
  return isOutdoor(level) && floorCell(level, cx, cz) !== null;
}

const passable = (t) => t !== TILE.WALL && t !== TILE.DOOR;

/**
 * 1 = under åpen himmel, 0 = inne i et hus (eller vegg); null for temaer med tak. Ute er det som henger sammen med kanten av
 * kartet uten å gå gjennom vegger og dører – eller, med `level.open` (Noclip, gen/zones.js), med det punktet i feltet.
 */
export function outdoorMask(level) {
  if (!isOutdoor(level)) return null;
  const { w, h, tiles } = level;
  const mask = new Uint8Array(w * h);
  const queue = [];
  const add = (x, z) => {
    if (x < 0 || z < 0 || x >= w || z >= h) return;
    const i = z * w + x;
    if (mask[i] || !passable(tiles[i])) return;
    mask[i] = 1;
    queue.push(i);
  };
  if (level.open) {
    add(...level.open); // Noclip: gangene går helt ut til kanten av kartet, så det som er ute, begynner i feltet
  } else {
    // Fra alt langs kanten og raden innenfor ytterveggen.
    for (let x = 0; x < w; x++) for (const z of [0, 1, h - 2, h - 1]) add(x, z);
    for (let z = 0; z < h; z++) for (const x of [0, 1, w - 2, w - 1]) add(x, z);
  }
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    const x = i % w;
    const z = (i - x) / w;
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) add(x + dx, z + dz);
  }
  return mask;
}

/** Så høyt over bakken «taket» er under åpen himmel (headAt): ingenting å slå hodet i, men et tall lyden og skikkelsen kan regne med. */
export const OPEN_SKY = 50;

// Masken per rutelag, for oppslag i gåingen (headAt kalles mange ganger per bilde). Gåmodus jobber på en kopi av rommet med egne
// lag (cloneLevel), og det som endrer rutene underveis, lager en ny kopi – så laget er det samme så lenge masken gjelder.
const masks = new WeakMap();

/** Under åpen himmel i ruten (ikke inne i et hus)? */
export function openSky(level, cx, cz) {
  if (!isOutdoor(level)) return false;
  let mask = masks.get(level.tiles);
  if (!mask) masks.set(level.tiles, (mask = outdoorMask(level)));
  return cx >= 0 && cz >= 0 && cx < level.w && cz < level.h && mask[cz * level.w + cx] === 1;
}
