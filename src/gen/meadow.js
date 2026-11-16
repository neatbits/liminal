// Landskapet (core/themes-outdoor.js): et stort felt med åser, en grussti som bukter seg fra den ene enden til den andre, noen
// få hvite hus langs stien – hvert med hage og stakittgjerde, møblert inne (gen/meadow-houses.js) – og gjerde langs kanten.
// Åsene er gulvhøyde (terrenget går jevnt mellom rutene, core/terrain.js), aldri brattere enn man går opp, og flate under
// husene og hagene. Eget løp i generateLevel (gen/index.js): ingen spesialrom, motiver eller krypeganger her ute. Ren logikk.
import { createLevel, TILE } from '../core/level.js';
import { FINISH } from '../core/zones.js';
import { footprintCells, objectBox, objectPose } from '../core/object-pose.js';
import { terrainSpan } from '../core/terrain.js';
import { getTheme } from '../core/themes.js';
import { autoSpawn, yawFromDir } from '../core/spawn.js';
import { mulberry32 } from '../core/rng.js';
import { fillInterior } from './util.js';
import { untangleDoors, clearDoorways } from './door-space.js';
import { STEP, capSlope, smooth, limitSlope, writeHeights, edgeFade } from './terrain-shape.js';
import { placeHouses, buildHouse, yardFence, yardThings, tryPlace, PATH_W } from './meadow-houses.js';

const FADE = [3, 22]; // ruter fra kanten: flatt ved kanten (bakken utenfor ligger på 0), og en lang, slak stigning opp til åsene
const HILL_MAX = 4.5; // m
const ROUND = 0.22; // m per rute: brattest i åsene, under STEP
const SHOULDER = 10; // ruter rundt hagen der bakken glir mot hagens høyde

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
  benches(level, rand, path, houses);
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
  // Brede, runde hauger: en gaussisk kurve er brattest 0,61 · a / r, så med a ≤ 0,2 r er de slake (under halve STEP) og runde
  // på toppen, også der to av dem overlapper – ikke kjegler som limitSlope har kappet.
  const hills = Array.from({ length: 3 + Math.floor(rand() * 3) }, () => {
    const r = 12 + rand() * 12;
    return { x: (0.2 + rand() * 0.6) * w, z: (0.2 + rand() * 0.6) * h, r, a: Math.min(HILL_MAX, r * (0.16 + rand() * 0.1)) };
  });
  // Og en lang, lav bølge over hele feltet, så det ruller også mellom haugene.
  const wave = { a: 0.35 + rand() * 0.3, lx: 8 + rand() * 4, lz: 9 + rand() * 4, px: rand() * 6.3, pz: rand() * 6.3 };
  const H = new Float32Array(w * h);
  const fixed = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const { d: edge, f: fade } = edgeFade(level, x, z, FADE, level.edge ?? 0);
      let v = wave.a * (1 + Math.sin(x / wave.lx + wave.px) * Math.cos(z / wave.lz + wave.pz));
      for (const hill of hills) v += hill.a * Math.exp(-((x - hill.x) ** 2 + (z - hill.z) ** 2) / (2 * hill.r * hill.r));
      H[z * w + x] = HILL_MAX * Math.tanh(v / HILL_MAX) * fade; // myk topp, ikke et flatt platå
      if (edge <= FADE[0]) fixed[z * w + x] = 1;
    }
  }
  // Senk alt like mye til den bratteste skråningen er ROUND: da kapper ikke limitSlope noe, og åsene beholder den runde formen.
  capSlope(level, H, ROUND);
  limitSlope(level, H, fixed);
  // Hagene er flate: på den laveste høyden der de ligger, så bakken rundt bare trenger å senkes ned mot dem.
  const yards = houses.map((house) => yardCells(level, house));
  houses.forEach((house, k) => {
    house.floor = Math.floor(Math.min(...yards[k].map((i) => H[i])) * 10) / 10;
    for (const i of yards[k]) {
      H[i] = house.floor;
      fixed[i] = 1;
    }
    // Rundt hagen glir bakken mykt mot hagens høyde (en skulder), i stedet for at limitSlope skjærer en rett skråning ned.
    for (let z = 0; z < h; z++) {
      for (let x = 0; x < w; x++) {
        const i = z * w + x;
        if (fixed[i]) continue;
        const d = Math.hypot(Math.max(house.fx0 - x, 0, x - house.fx1), Math.max(house.fz0 - z, 0, z - house.fz1));
        if (d >= SHOULDER) continue;
        const t = d / SHOULDER;
        H[i] = house.floor + (H[i] - house.floor) * t * t * (3 - 2 * t);
      }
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
  // limitSlope gir rette skråninger med knekk (kjegler ned mot hagene): glatt dem ut, og hold helningen etterpå.
  smooth(level, H, fixed, 4);
  limitSlope(level, H, fixed);
  writeHeights(level, H);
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

const FLAT = 0.35; // m: høyest så stor forskjell i bakken under iskiosken

/** Noen benker langs stien, vendt mot den, gatelykter på den andre siden og en iskiosk – aldri på grusen eller i en hage. */
function benches(level, rand, path, houses) {
  const clear = (x, z) => level.tiles[z * level.w + x] === TILE.FLOOR && level.finish[z * level.w + x] !== FINISH.TILES &&
    !houses.some((h) => x >= h.fx0 - 1 && x <= h.fx1 + 1 && z >= h.fz0 - 1 && z <= h.fz1 + 1);
  // Ikke i en bratt skråning: kiosken står på det laveste punktet under seg (object-pose.js), og den høye siden går ned i bakken.
  const flat = (o) => {
    const span = terrainSpan(level, ...objectBox(objectPose({ ...level, objects: [o] }, o)));
    return !span || span[1] - span[0] <= FLAT;
  };
  const free = (o) => [...footprintCells({ ...level, objects: [o] })].every((i) => clear(i % level.w, Math.floor(i / level.w))) && tryPlace(level, o);
  const every = 40 + Math.floor(rand() * 20); // prøvepunkter (à 0,25 m)
  for (let k = every, n = 0; k < path.length - every; k += every, n++) {
    const [px, pz] = path[k];
    const [qx, qz] = path[k + 4];
    const [dx, dz] = [qx - px, qz - pz];
    const len = Math.hypot(dx, dz) || 1;
    const side = rand() < 0.5 ? 1 : -1;
    const [nx, nz] = [(-dz / len) * side, (dx / len) * side];
    const [x, z] = [Math.floor(px + nx * (PATH_W / 2 + 1.2)), Math.floor(pz + nz * (PATH_W / 2 + 1.2))];
    const rot = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 1 : 3) : nz > 0 ? 2 : 0; // forsiden mot stien
    tryPlace(level, { id: 'mallbench', x, z, rot });
    // En gatelykt på den andre siden av stien, litt lenger fram, ved annenhver benk.
    if (n % 2) continue;
    const [lx, lz] = [Math.floor(path[k + 12][0] - nx * (PATH_W / 2 + 0.8)), Math.floor(path[k + 12][1] - nz * (PATH_W / 2 + 0.8))];
    free({ id: rand() < 0.7 ? 'streetlamp' : 'streetlampsign', x: lx, z: lz, rot: (rot + 2) % 4 });
  }
  // Én iskiosk ved stien, vendt mot den – stengt, ingen i den.
  for (let k = Math.floor(path.length * (0.3 + rand() * 0.4)), tries = 0; tries < 12 && k < path.length - 4; k += 9, tries++) {
    const [px, pz] = path[k];
    const [qx, qz] = path[k + 4];
    const len = Math.hypot(qx - px, qz - pz) || 1;
    const [nx, nz] = [-(qz - pz) / len, (qx - px) / len];
    const [x, z] = [Math.floor(px + nx * (PATH_W / 2 + 3.2)), Math.floor(pz + nz * (PATH_W / 2 + 3.2))];
    const rot = Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 1 : 3) : nz > 0 ? 2 : 0; // forsiden mot stien
    if (!flat({ id: 'icecream', x, z, rot })) continue;
    if (free({ id: 'icecream', x, z, rot })) break;
  }
}
