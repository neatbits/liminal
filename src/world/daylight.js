// Dagslyset i utendørs temaer (core/terrain.js): himmellys på alt under åpen himmel og sol fra samme retning som solen i
// himmelbildet (world/sky-dome.js, SKY), med skygger fra husene og takene (core/houses.js) og fra åsene. Legges til det bakte
// lyset i world/lighting.js; inne i husene kommer lyset bare fra lampene og vinduene. Ren logikk.
import { TILE } from '../core/level.js';
import { getTheme } from '../core/themes.js';
import { outdoorMask, houses, houseMap, roofTop, ghostWalls } from '../core/houses.js';
import { ceilingAt, groundAt } from '../core/heights.js';
import { skyCell, openRoof } from '../core/sky-cells.js';
import { skyOf } from '../core/windows.js';
import { cityDaylight } from './flight-city.js';

/**
 * Himmelbildet (src/assets/sky/meadow-sky.webp, øvre del av et ekvirektangulært panorama): solens plass i bildet (u, v), hvor mye
 * av bildet som er med (crop, i v), hvor mye bildet er senket (shift, så trærne og åsene i horisonten står over vår bakke) og
 * dreiningen om loddaksen (yaw). cut: der himmelen glir over i disen (v i bildet) – under det står en by og trær i bildet.
 */
export const SKY = { sunU: 0.599, sunV: 0.232, crop: 0.5625, shift: 0.018, yaw: 0, cut: [0.46, 0.479] };

/** Retningen mot solen (enhetsvektor) slik himmelkuppelen tegner den. */
export function sunDirection(sky = SKY) {
  const elevation = (0.5 - (sky.sunV - sky.shift)) * Math.PI;
  const azimuth = (sky.sunU - 0.5) * 2 * Math.PI + sky.yaw;
  return [Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimuth) * Math.cos(elevation)];
}

const hex = (s) => [1, 3, 5].map((k) => (parseInt(s.slice(k, k + 2), 16) / 255) ** 2.2);
const MARCH = { STEP: 0.35, START: 0.3, FAR: 40 };

/**
 * (x, y, z, nx, ny, nz) → [r, g, b] dagslys i punktet (lineært), eller null for temaer med tak. Punktet er allerede flyttet litt
 * ut fra flaten (som i lighting.js), så det ligger på den siden av veggen eller taket som lyset faller på.
 */
export function createDaylight(level) {
  const mask = outdoorMask(level);
  if (!mask) return null;
  const day = getTheme(level.theme).daylight;
  const sun = hex(day.sun).map((c) => c * day.sunPower);
  const sky = hex(day.sky).map((c) => c * day.skyPower);
  const dir = sunDirection();
  const list = houses(level, mask);
  const owner = houseMap(level, list);
  const ghost = ghostWalls(level, mask);
  const { w, h } = level;
  // Det som står i veien i hver rute (uten hus): terrenget utendørs, og frittstående vegger opp til taket ved siden av.
  const block = new Float32Array(w * h);
  let top = 0;
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const i = z * w + x;
      const t = level.tiles[i];
      if (owner[i]) block[i] = -Infinity; // husene: taket regnes nøyaktig (roofTop)
      else if (t === TILE.WALL) block[i] = ghost[i] ? -Infinity : ceilingAt(level, x, z);
      else block[i] = level.floors[i] / 10;
      top = Math.max(top, block[i]);
    }
  }
  for (const house of list) top = Math.max(top, house.eave + house.rise);
  const heightAt = (x, z) => {
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= w || cz >= h) return -Infinity;
    const k = owner[cz * w + cx];
    if (k) return roofTop(list[k - 1], x, z) ?? -Infinity;
    return block[cz * w + cx];
  };
  // Under åpen himmel: en rute utendørs (over bakken), eller oppå et tak eller en vegg.
  const outside = (x, y, z) => {
    const cx = Math.floor(x);
    const cz = Math.floor(z);
    if (cx < 0 || cz < 0 || cx >= w || cz >= h) return true;
    const i = cz * w + cx;
    if (owner[i]) return y >= heightAt(x, z) - 0.03;
    return mask[i] === 1 || (level.tiles[i] === TILE.WALL && y >= block[i] - 0.03);
  };
  const lit = (x, y, z) => {
    for (let t = MARCH.START; t < MARCH.FAR; t += MARCH.STEP) {
      const py = y + dir[1] * t;
      if (py > top) return true;
      const px = x + dir[0] * t;
      const pz = z + dir[2] * t;
      if (px < 0 || pz < 0 || px >= w || pz >= h) return true;
      const cx = Math.floor(px);
      const cz = Math.floor(pz);
      const ground = mask[cz * w + cx] && level.tiles[cz * w + cx] === TILE.FLOOR ? groundAt(level, px, pz) : heightAt(px, pz);
      if (py < ground) return false;
    }
    return true;
  };
  return (x, y, z, nx, ny, nz) => {
    if (!outside(x, y, z)) return null;
    const open = 0.6 + 0.4 * ny; // himmelen er over: flater som vender opp får mest
    const cos = nx * dir[0] + ny * dir[1] + nz * dir[2];
    const s = cos > 0 && lit(x, y, z) ? cos : 0;
    return [sky[0] * open + sun[0] * s, sky[1] * open + sun[1] * s, sky[2] * open + sun[2] * s];
  };
}

// Flyturen (gen/flight.js): disig dagslys over byen – samme sol som byen (world/flight-city-mesh.js), ingen skygger (alt ute er luft).
const FLIGHT_DAY = { sky: '#d8c6bc', skyPower: 1.3, sun: '#fff0e2', sunPower: 0.55, side: 0.35, elev: 0.6 };

/** Nivåene man går i byen (gen/city-levels.js): dagslyset følger døgnet i Noclip, som byen (world/flight-city.js cityDaylight). */
function cityDay(sky) {
  const d = cityDaylight(sky);
  const sun = sky.sun;
  return {
    sky: sky.light, skyPower: FLIGHT_DAY.skyPower * d.light, sun: sun?.color ?? '#000000', sunPower: FLIGHT_DAY.sunPower * d.sunW * d.light,
    side: sun?.side ?? 0, elev: sun?.elev ?? 1,
  };
}

// Dagslyset ute på butikktomta («Home & Home»): frisk lørdagssol om dagen, varm gyllen ettermiddag på slutten.
const STORE_DAY = { sky: '#cde0f0', skyPower: 1.05, sun: '#fff4df', sunPower: 0.72, side: 0.42, elev: 0.72 };
const STORE_GOLDEN = { sky: '#e8c494', skyPower: 0.9, sun: '#ffb864', sunPower: 0.92, side: -0.45, elev: 0.34 };

/**
 * Dagslyset i flyturen, på terrasser og ute på butikktomta: på alt som vender ut i lufta eller står under åpen himmel
 * (core/sky-cells.js), og på takene; inne i salene og butikken bare lampene. Null utenfor åpne rom.
 */
export function flightDaylight(level) {
  const roof = openRoof(level); // også terrassene ut mot byen (gen/terraces.js) og butikktomta (gen/store-level.js)
  if (roof === null) return null;
  const f = level.flight ?? { roof };
  const D = level.storeExterior ? (level.sky === 'golden' ? STORE_GOLDEN : STORE_DAY) : f.plane ? FLIGHT_DAY : cityDay(skyOf(level));
  const sky = hex(D.sky).map((c) => c * D.skyPower);
  const sun = hex(D.sun).map((c) => c * D.sunPower);
  const dir = [Math.sin(D.side) * Math.cos(D.elev), Math.sin(D.elev), -Math.cos(D.side) * Math.cos(D.elev)];
  const { w, h } = level;
  return (x, y, z, nx, ny, nz) => {
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    const out = cx < 0 || cz < 0 || cx >= w || cz >= h || y > f.roof + 0.01 || skyCell(level, cz * w + cx);
    if (!out) return null;
    const open = 0.6 + 0.4 * ny;
    const s = Math.max(0, nx * dir[0] + ny * dir[1] + nz * dir[2]);
    return [sky[0] * open + sun[0] * s, sky[1] * open + sun[1] * s, sky[2] * open + sun[2] * s];
  };
}