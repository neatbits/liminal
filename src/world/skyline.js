// Betongbyen i horisonten (core/window-views.js `skyline`, level.skyline): den samme byen som i flyturen (Noclip 39,
// world/flight-city.js), sett langt borte gjennom vinduene – bak rullebanen på flyplassen, bak husene og kontorene ellers.
// Byen ligger i en fast retning i verden (ikke i hvert vindu), så man ser den bare fra vinduene som vender dit.
//
// Omrisset regnes ut én gang per utsikt: for hver retning (bin) en stabel av synlige skiver, nærmeste først – skive k er det
// bygget som ses mellom toppen av skive k − 1 og sin egen topp (vinkel over horisonten), med avstand og et tall til fasaden.
// Shaderen (world/skyline-glsl.js) slår opp retningen og finner skiva. Byen får forandre seg litt mellom nivåene (seed): hver
// tomt kan bli litt høyere eller lavere eller mangle, og man ser den fra en annen side (side). Muren (flight.ridge) står alltid,
// og de røde varsellysene på takene følger byggene sine. Ren logikk.
import { flightLevel } from '../gen/flight.js';
import { cityLayout, CITY } from './flight-city.js';
import { windows } from '../core/windows.js';
import { windowViewFor } from '../core/window-views.js';

export const SKYLINE = Object.freeze({
  BINS: 1024, // retninger i omrisset
  SLICES: 4, // skiver per retning
  LIGHTS: 32, // røde varsellys (de høyeste som ses)
  EYE: 9, // m over gatene i byen
  VARY: 0.14, // ± andel av høyden per tomt (seed)
  GONE: 0.06, // andelen tomter som mangler (seed)
  TURN: 0.5, // rad: byen kan ligge så langt til siden for vinduene (seed)
});

let model = null; // byen fra flyturen, regnet ut første gang
function cityModel() {
  if (!model) {
    const level = flightLevel(null, 'skyline');
    // Byen i sin vanlige størrelse: flyturen har en større by å fly over (flight.reach), og flyplassen ser byen fra 1,1 km
    // (core/window-views.js) – med den ville man stått inne i byen.
    model = { city: cityLayout({ ...level.flight, reach: CITY.REACH }, [level.w, level.h]), ridge: level.flight.ridge };
  }
  return model;
}

/** Regner ut byen på forhånd (20 ms, én gang): mens lasteskjermen vises, ikke ved det første nivået med byen i horisonten. */
export const warmSkyline = () => void cityModel();

/** Et tall i [0, 1) fra to heltall (samme hver gang). */
function hash(a, b) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Tomta (x, z) ligger på: høydefaktoren (0 = borte) og et tall til fasaden. Muren er alltid lik. */
function lotOf(x, z, seed, ridge) {
  const [ix, iz] = [Math.floor(x / CITY.PITCH[0]), Math.floor(z / CITY.PITCH[1])];
  const id = hash(ix * 31 + 7, iz * 17 + 3);
  if (!seed || (ridge && x > ridge[0] - 6 && x < ridge[1] + 6)) return { scale: 1, id };
  const k = hash(ix * 101 + seed, iz * 53 - seed * 7);
  if (k < SKYLINE.GONE) return { scale: 0, id };
  return { scale: 1 + SKYLINE.VARY * (2 * hash(ix + seed * 13, iz * 7 + seed) - 1), id };
}

/**
 * Omrisset sett fra dist m unna (fra siden side: 0 = fra sør, π/2 = fra øst), med øyet eye m over gatene.
 * @returns {{ slices: Float32Array, az: [number, number], lights: number[][] }} slices: BINS × SLICES × [topp (rad), avstand (m),
 *   fasade (0–1), trommel (0/1)], tom skive = topp −1; az: retningene første og siste bin dekker (rad, positiv mot høyre);
 *   lights: [[retning, vinkel, avstand, fase]].
 */
export function skylineProfile({ dist, side = 0, seed = 0, eye = SKYLINE.EYE }) {
  const { city, ridge } = cityModel();
  const [cx, cz] = city.centre;
  const [vx, vz] = [cx + dist * Math.sin(side), cz + dist * Math.cos(side)];
  const [fx, fz] = [(cx - vx) / dist, (cz - vz) / dist]; // fram: mot midten av byen
  const azOf = (x, z) => Math.atan2((x - vx) * -fz + (z - vz) * fx, (x - vx) * fx + (z - vz) * fz);
  const lift = (y, scale) => city.ground + (y - city.ground) * scale;
  const parts = [];
  for (const b of city.boxes) {
    const lot = lotOf((b[0] + b[3]) / 2, (b[2] + b[5]) / 2, seed, ridge);
    if (!lot.scale) continue;
    const corners = [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]]].map(([x, z]) => azOf(x, z));
    const near = Math.hypot(Math.min(Math.max(vx, b[0]), b[3]) - vx, Math.min(Math.max(vz, b[2]), b[5]) - vz);
    parts.push({ a0: Math.min(...corners), a1: Math.max(...corners), near, top: lift(b[4], lot.scale), id: lot.id, drum: 0 });
  }
  for (const d of city.drums) {
    const lot = lotOf(d[0], d[1], seed, ridge);
    if (!lot.scale) continue;
    const r = Math.hypot(d[0] - vx, d[1] - vz);
    const [a, w] = [azOf(d[0], d[1]), Math.asin(Math.min(1, d[2] / r))];
    parts.push({ a0: a - w, a1: a + w, near: r - d[2], top: lift(d[4], lot.scale), id: lot.id, drum: 1 });
  }
  parts.sort((p, q) => p.near - q.near);
  const margin = 0.01;
  const az = [Math.min(...parts.map((p) => p.a0)) - margin, Math.max(...parts.map((p) => p.a1)) + margin];
  const { BINS, SLICES } = SKYLINE;
  const step = (az[1] - az[0]) / BINS;
  const slices = new Float32Array(BINS * SLICES * 4);
  for (let i = 0; i < BINS * SLICES; i++) slices[i * 4] = -1;
  const count = new Uint8Array(BINS);
  const height = new Float32Array(BINS).fill(-Infinity);
  for (const p of parts) {
    const el = Math.atan2(p.top - city.ground - eye, Math.max(1, p.near));
    // Bare binnene med midten innenfor (tynne master blir borte i det fjerne, men varsellysene på dem står).
    for (let b = Math.max(0, Math.ceil((p.a0 - az[0]) / step - 0.5)); b <= Math.min(BINS - 1, Math.floor((p.a1 - az[0]) / step - 0.5)); b++) {
      if (el <= height[b]) continue;
      const k = Math.min(count[b], SLICES - 1); // full stabel: den øverste skiva strekkes
      count[b] = k + 1;
      slices.set([el, p.near, p.id, p.drum], (k * BINS + b) * 4);
      height[b] = el;
    }
  }
  return { slices, az, lights: warnLights(city, { vx, vz, azOf, seed, ridge, eye, az, step, height }) };
}

/** De høyeste røde lysene som ses over byggene foran: [[retning, vinkel, avstand, fase]]. */
function warnLights(city, { vx, vz, azOf, seed, ridge, eye, az, step, height }) {
  const out = [];
  for (const [x, y, z] of city.warn) {
    const lot = lotOf(x, z, seed, ridge);
    if (!lot.scale) continue;
    const [a, d] = [azOf(x, z), Math.hypot(x - vx, z - vz)];
    const el = Math.atan2(city.ground + (y - city.ground) * lot.scale - city.ground - eye, d);
    const b = Math.floor((a - az[0]) / step);
    if (b < 0 || b >= SKYLINE.BINS || el < height[b] - 0.004) continue; // bak et bygg nærmere
    out.push([a, el, d, hash(Math.round(x * 10), Math.round(z * 10))]);
  }
  return out.sort((p, q) => q[1] - p[1]).slice(0, SKYLINE.LIGHTS);
}

/** Et frø fra rommet selv (samme rom, samme by). */
function roomSeed(level) {
  let h = level.w * 131 + level.h;
  for (let i = 0; i < level.tiles.length; i += 7) h = (Math.imul(h, 31) + level.tiles[i]) | 0;
  return (h >>> 0) % 9973 + 1;
}

/** Retningen flest vinduer vender ut mot: [dx, dz], eller null uten vinduer. */
export function windowSide(level) {
  const counts = new Map();
  for (const w of windows(level)) {
    const key = `${-w.n[0]},${-w.n[1]}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  let best = null;
  for (const [key, n] of counts) if (!best || n > best[1]) best = [key, n];
  return best ? best[0].split(',').map(Number) : null;
}

/**
 * Byen i horisonten for utsikten viewId i rommet, eller null: utsiktens `skyline` (flyplassen) overstyrt av level.skyline
 * ({ dist, clarity, side, seed, dir: [dx, dz], turn } eller false). Uten dir ligger byen ut fra veggen med flest vinduer,
 * litt til siden (turn). @returns {{ dir: [number, number], dist, clarity, side, seed }}
 */
export function skylineFor(level, viewId) {
  if (!level || level.skyline === false) return null;
  const base = windowViewFor(viewId)?.skyline;
  if (!base && !level.skyline) return null;
  const spec = { dist: 2400, clarity: 1, ...base, ...level.skyline };
  const out = spec.dir ?? windowSide(level);
  if (!out) return null;
  const seed = spec.seed ?? roomSeed(level);
  const turn = spec.turn ?? SKYLINE.TURN * (2 * hash(seed, 17) - 1);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const dir = [out[0] * c - out[1] * s, out[0] * s + out[1] * c];
  return { dir, dist: spec.dist, clarity: spec.clarity, side: spec.side ?? hash(seed, 29) * Math.PI * 2, seed };
}
