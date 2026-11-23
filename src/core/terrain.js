// Utendørs temaer (landskapet, core/themes-outdoor.js): gulvrutene er terreng. Gulvhøyden (`floors`, desimeter) er høyden midt
// i ruten som før, men bakken går jevnt mellom rutene i stedet for i trinn: hvert rutehjørne får snittet av gulvrutene rundt det,
// og høyden i et punkt går glatt gjennom hjørnene (terrainAt). Åser tegnes altså med gulvhøyde-penselen. Ren logikk.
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

/** Catmull-Rom mellom p1 (t = 0) og p2 (t = 1): går gjennom hjørnene, og helningen i et hjørne er den samme fra begge sider. */
function catmullRom(p0, p1, p2, p3, t) {
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}

/**
 * Bakkehøyden i punktet (x, z) i en gulvrute: glatt (Catmull-Rom) gjennom de 4 × 4 hjørnene rundt ruten, så åsene blir runde
 * i stedet for kantete mellom rutene. I hjørnene er høyden fortsatt terrainCorner. Mangler et hjørne (vegg rundt), brukes rutens
 * egen høyde innerst og nærmeste indre hjørne ytterst.
 */
export function terrainAt(level, x, z) {
  const cx = Math.floor(x);
  const cz = Math.floor(z);
  const own = level.floors[cz * level.w + cx] / 10;
  const H = [[], [], [], []]; // H[j][i]: hjørnet (cx - 1 + i, cz - 1 + j)
  for (let j = 1; j <= 2; j++) for (let i = 1; i <= 2; i++) H[j][i] = terrainCorner(level, cx - 1 + i, cz - 1 + j) ?? own;
  for (let j = 0; j < 4; j++) {
    for (let i = 0; i < 4; i++) {
      if (j >= 1 && j <= 2 && i >= 1 && i <= 2) continue;
      H[j][i] = terrainCorner(level, cx - 1 + i, cz - 1 + j) ?? H[Math.min(2, Math.max(1, j))][Math.min(2, Math.max(1, i))];
    }
  }
  const fx = x - cx;
  const rows = H.map((r) => catmullRom(r[0], r[1], r[2], r[3], fx));
  return catmullRom(rows[0], rows[1], rows[2], rows[3], z - cz);
}

/**
 * Er alle gulvrutene under fotavtrykket og to ruter rundt (det terrainAt ser) like høye, er bakken flat der, og svaret er det
 * samme som å prøve den (konstant gjennom Catmull-Rom): [h, h], null uten gulvruter, ellers undefined. Store gjenstander på flat
 * bakke ble ellers prøvd hver halve meter for hver positur (en 70 m lang gjenstand tok sekunder).
 */
function flatUnder(level, x0, z0, x1, z1) {
  let h = null;
  for (let z = Math.floor(z0) - 2; z <= Math.floor(z1 - 1e-3) + 2; z++) {
    for (let x = Math.floor(x0) - 2; x <= Math.floor(x1 - 1e-3) + 2; x++) {
      const f = floorCell(level, x, z);
      if (f === null) continue;
      if (h === null) h = f;
      else if (f !== h) return undefined;
    }
  }
  if (h === null) return null;
  // Rutene under fotavtrykket må finnes som gulv (ellers ville prøvingen hoppet over dem og kanskje ikke funnet noe).
  for (let z = Math.floor(z0); z <= Math.floor(z1 - 1e-3); z++) for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-3); x++) if (floorCell(level, x, z) !== null) return [h, h];
  return null;
}

/**
 * Laveste bakke under fotavtrykket [x0, z0, x1, z1] (prøvd hver halve meter, kantene med), bare på terrengruter: der står en
 * gjenstand, så ingen del av den svever over en skråning (den høye siden går litt ned i bakken). [min, max].
 */
export function terrainSpan(level, x0, z0, x1, z1, step = 0.5) {
  const flat = flatUnder(level, x0, z0, x1, z1);
  if (flat !== undefined) return flat;
  let lo = Infinity, hi = -Infinity;
  const nx = Math.max(1, Math.ceil((x1 - x0) / step)), nz = Math.max(1, Math.ceil((z1 - z0) / step));
  for (let j = 0; j <= nz; j++) {
    for (let i = 0; i <= nx; i++) {
      const x = Math.min(x0 + ((x1 - x0) * i) / nx, x1 - 1e-3), z = Math.min(z0 + ((z1 - z0) * j) / nz, z1 - 1e-3);
      if (floorCell(level, Math.floor(x), Math.floor(z)) === null) continue;
      const h = terrainAt(level, x, z);
      [lo, hi] = [Math.min(lo, h), Math.max(hi, h)];
    }
  }
  return lo === Infinity ? null : [lo, hi];
}

/** Normalen (oppover) på terrenget i punktet, fra helningen rundt det: til lyset på runde åser. */
export function terrainNormal(level, x, z, e = 0.05) {
  // Inntil en vegg tas helningen bare fra den siden som er terreng.
  const on = (px, pz) => floorCell(level, Math.floor(px), Math.floor(pz)) !== null;
  const slope = (ax, az, bx, bz) => {
    const [a, b] = [on(ax, az) ? [ax, az] : [x, z], on(bx, bz) ? [bx, bz] : [x, z]];
    const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return run ? (terrainAt(level, b[0], b[1]) - terrainAt(level, a[0], a[1])) / run : 0;
  };
  const dx = slope(x - e, z, x + e, z);
  const dz = slope(x, z - e, x, z + e);
  const len = Math.hypot(dx, 1, dz);
  return [-dx / len, 1 / len, -dz / len];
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
