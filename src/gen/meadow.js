// Landskapet (core/themes-outdoor.js): et stort felt med åser, en grussti som bukter seg fra den ene enden til den andre, noen
// få hvite hus langs stien – hvert med hage og stakittgjerde, møblert inne (gen/meadow-houses.js) – og gjerde langs kanten.
// Åsene er gulvhøyde (terrenget går jevnt mellom rutene, core/terrain.js), aldri brattere enn man går opp, og flate under
// husene og hagene. Eget løp i generateLevel (gen/index.js): ingen spesialrom, motiver eller krypeganger her ute. Ren logikk.
import { createLevel, TILE } from '../core/level.js';
import { FINISH } from '../core/zones.js';
import { getTheme } from '../core/themes.js';
import { autoSpawn, yawFromDir } from '../core/spawn.js';
import { TERRAIN_STEP } from '../core/terrain.js';
import { mulberry32 } from '../core/rng.js';
import { fillInterior } from './util.js';
import { untangleDoors, clearDoorways } from './door-space.js';
import { placeHouses, buildHouse, yardFence, yardThings, tryPlace, PATH_W } from './meadow-houses.js';

const STEP = TERRAIN_STEP - 0.05; // margin: høydene rundes til desimeter etterpå
const FADE = [3, 12]; // ruter fra kanten: flatt ved kanten (bakken utenfor ligger på 0), åsene innenfor
const HILL_MAX = 4.5; // m

/** Hele landskapet. Samme frø gir samme landskap. */
export function generateMeadow({ theme = 'meadow', w, h, seed = 1, name } = {}) {
  const level = createLevel({ theme, w, h, name: name ?? getTheme(theme).label });
  level.seed = seed;
  level.sky = 'day';
  meadow(level, mulberry32(seed));
  level.spawn = autoSpawn(level, level.start);
  if (level.startYaw !== undefined) level.spawn.a = level.startYaw;
  delete level.start;
  delete level.startYaw;
  untangleDoors(level);
  clearDoorways(level);
  return level;
}

/** Feltet, stien, husene, terrenget og gjerdene. */
export function meadow(level, rand) {
  fillInterior(level);
  const path = layPath(level, rand);
  const houses = placeHouses(level, rand, path);
  terrain(level, rand, houses);
  for (const house of houses) buildHouse(level, rand, house, houses);
  for (const house of houses) yardFence(level, house);
  for (const house of houses) yardThings(level, rand, house);
  benches(level, rand, path);
  const [a, b] = [path[6], path[10]];
  level.start = [a[0], a[1]];
  level.startYaw = yawFromDir(b[0] - a[0], b[1] - a[1]);
}

/** Catmull-Rom gjennom punktene, prøvd tett. */
function spline(points, step = 0.25) {
  const out = [];
  for (let k = 0; k + 1 < points.length; k++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, k - 1)], points[k], points[k + 1], points[Math.min(points.length - 1, k + 2)]];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const [t2, t3] = [t * t, t * t * t];
      const at = (c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3);
      out.push([at(0), at(1)]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/**
 * Stien: fra vestkanten til østkanten (innenfor level.edge, gangene i Noclip) gjennom noen tilfeldige punkter, PATH_W bred (belegget, FINISH.TILES: grus).
 * Returnerer midtlinjen, prøvd tett.
 */
function layPath(level, rand) {
  const { w, h } = level;
  const e = level.edge ?? 0; // Noclip: feltet begynner innenfor gangene (gen/zones.js)
  const z = (lo, hi) => Math.round(h * (lo + rand() * (hi - lo)));
  const points = [[e + 1.5, z(0.35, 0.65)]];
  const n = Math.max(2, Math.round((w - 2 * e) / 28));
  for (let k = 1; k <= n; k++) points.push([e + ((w - 2 * e) * k) / (n + 1), z(0.3, 0.7)]);
  points.push([w - 1.5 - e, z(0.35, 0.65)]);
  const line = spline(points);
  paintPath(level, line);
  return line;
}

/** Grus i rutene nær linjen (halve stibredden ut fra midten). */
export function paintPath(level, line, width = PATH_W) {
  const r = width / 2;
  for (const [px, pz] of line) {
    for (let z = Math.floor(pz - r); z <= Math.floor(pz + r); z++) {
      for (let x = Math.floor(px - r); x <= Math.floor(px + r); x++) {
        if (x < 1 || z < 1 || x > level.w - 2 || z > level.h - 2) continue;
        if (Math.hypot(x + 0.5 - px, z + 0.5 - pz) > r + 0.2) continue;
        const i = z * level.w + x;
        if (level.tiles[i] === TILE.FLOOR) level.finish[i] = FINISH.TILES;
      }
    }
  }
}

/**
 * Åsene: noen myke hauger, flate mot kanten og under hagene (der huset står på den høyden hagen hadde i snitt), og aldri
 * brattere enn STEP per rute (rundet til desimeter).
 */
function terrain(level, rand, houses) {
  const { w, h } = level;
  const hills = Array.from({ length: 3 + Math.floor(rand() * 4) }, () => ({
    x: rand() * w, z: rand() * h, r: 6 + rand() * 10, a: 1 + rand() * (HILL_MAX - 1),
  }));
  const H = new Float32Array(w * h);
  const fixed = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const edge = Math.min(x - (level.edge ?? 0), z, w - 1 - (level.edge ?? 0) - x, h - 1 - z);
      const fade = Math.max(0, Math.min(1, (edge - FADE[0]) / (FADE[1] - FADE[0])));
      let v = 0;
      for (const hill of hills) v += hill.a * Math.exp(-((x - hill.x) ** 2 + (z - hill.z) ** 2) / (2 * hill.r * hill.r));
      H[z * w + x] = Math.min(HILL_MAX, v) * fade * fade * (3 - 2 * fade);
      if (edge <= FADE[0]) fixed[z * w + x] = 1;
    }
  }
  limitSlope(level, H, fixed);
  // Hagene er flate: på den laveste høyden der de ligger, så bakken rundt bare trenger å senkes ned mot dem.
  const yards = houses.map((house) => yardCells(level, house));
  houses.forEach((house, k) => {
    house.floor = Math.floor(Math.min(...yards[k].map((i) => H[i])) * 10) / 10;
    for (const i of yards[k]) {
      H[i] = house.floor;
      fixed[i] = 1;
    }
  });
  // Ligger en hage likevel for høyt over bakken ved siden av (to hager nær hverandre, eller nær kanten), senkes hagen.
  for (let round = 0; round < 8; round++) {
    limitSlope(level, H, fixed);
    let lowered = false;
    houses.forEach((house, k) => {
      const ring = yardRing(level, house);
      const low = Math.min(...ring.map((i) => H[i]));
      if (house.floor <= low + STEP + 1e-4) return;
      house.floor = Math.floor((low + STEP) * 10) / 10;
      for (const i of yards[k]) H[i] = house.floor;
      lowered = true;
    });
    if (!lowered) break;
  }
  for (let i = 0; i < H.length; i++) level.floors[i] = level.tiles[i] === TILE.FLOOR ? Math.max(0, Math.round(H[i] * 10)) : 0;
}

/** Rutene rett utenfor hagen. */
function yardRing(level, house) {
  const out = [];
  for (let x = house.fx0; x <= house.fx1; x++) out.push((house.fz0 - 1) * level.w + x, (house.fz1 + 1) * level.w + x);
  for (let z = house.fz0; z <= house.fz1; z++) out.push(z * level.w + house.fx0 - 1, z * level.w + house.fx1 + 1);
  return out;
}

/** Rutene i hagen (innenfor gjerdet, med huset). */
export function yardCells(level, house) {
  const out = [];
  for (let z = house.fz0; z <= house.fz1; z++) for (let x = house.fx0; x <= house.fx1; x++) out.push(z * level.w + x);
  return out;
}

/**
 * Ingen rute stiger mer enn STEP over en nabo: de som ikke er faste, senkes (frem og tilbake over feltet til ingenting endres).
 * Bare senking, så det alltid går opp: de faste rutene (kanten, hagene) er de laveste der de ligger.
 */
function limitSlope(level, H, fixed, passes = 1000) {
  const { w, h } = level;
  for (let p = 0; p < passes; p++) {
    let changed = false;
    for (let z = 1; z < h - 1; z++) {
      for (let x = 1; x < w - 1; x++) {
        const i = p % 2 ? (h - 1 - z) * w + (w - 1 - x) : z * w + x;
        if (fixed[i]) continue;
        const v = Math.min(H[i], Math.min(H[i - 1], H[i + 1], H[i - w], H[i + w]) + STEP);
        if (Math.abs(v - H[i]) < 1e-4) continue;
        H[i] = v;
        changed = true;
      }
    }
    if (!changed) break;
  }
}

/** Noen benker langs stien, vendt mot den. */
function benches(level, rand, path) {
  const every = 40 + Math.floor(rand() * 20); // prøvepunkter (à 0,25 m)
  for (let k = every; k < path.length - every; k += every) {
    const [px, pz] = path[k];
    const [qx, qz] = path[k + 4];
    const [dx, dz] = [qx - px, qz - pz];
    const len = Math.hypot(dx, dz) || 1;
    const side = rand() < 0.5 ? 1 : -1;
    const [nx, nz] = [(-dz / len) * side, (dx / len) * side];
    const [x, z] = [Math.floor(px + nx * (PATH_W / 2 + 1.2)), Math.floor(pz + nz * (PATH_W / 2 + 1.2))];
    const rot = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 1 : 3) : nz > 0 ? 2 : 0; // forsiden mot stien
    tryPlace(level, { id: 'mallbench', x, z, rot });
  }
}
