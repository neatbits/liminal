// Dynene (et sjeldent nivå, gen/rare-levels.js; temaet `dunes` i core/themes-rare.js): blek sand i lange, myke dyner under åpen
// himmel, som landskapet (core/terrain.js) uten hus, sti eller gress. Noen dører står for seg selv i kanten av feltet (den
// usynlige ytterveggen, core/houses.js ghostWalls): det er utgangene. To dører til står midt i sanden med en vegg på hver side
// og fører ingen steder. Høydene formes som i landskapet (gen/terrain-shape.js): aldri brattere enn man går opp. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { autoSpawn, yawFromDir } from '../core/spawn.js';
import { fillInterior } from './util.js';
import { edgeExits } from './edge-exits.js';
import { scaled } from './sizes.js';
import { capSlope, smooth, limitSlope, writeHeights, edgeFade } from './terrain-shape.js';

export const DUNES_THEME = 'dunes';
const FADE = [3, 20]; // flatt ved kanten (bakken utenfor ligger på 0), så stiger dynene
const ROUND = 0.21; // m per rute: brattest
const EXITS = 3;

/**
 * Dynene, med startpunkt midt i feltet. scale: gen/sizes.js. edge: ruter i hver ende (x) som er kant (Noclip: gangene står der,
 * som i landskapet, gen/zone-own.js) – da er det ingen utganger her; gangene er veien videre.
 */
export function dunesLevel(rand, name, scale = 1, { edge = 0 } = {}) {
  const w = scaled(72 + Math.floor(rand() * 3) * 8, scale, 48);
  const h = scaled(56 + Math.floor(rand() * 3) * 8, scale, 40);
  const level = createLevel({ theme: DUNES_THEME, w, h, name });
  fillInterior(level);
  level.sky = 'day';
  if (edge) level.edge = edge;
  const H = shape(level, rand);
  writeHeights(level, H);
  lonelyDoors(level, rand, H);
  const start = [Math.floor(w / 2), Math.floor(h / 2)];
  level.spawn = autoSpawn(level, start);
  if (!edge) level.exits = edgeExits(level, rand, EXITS); // dører i den usynlige kanten
  const target = level.exits?.[0] ?? [w, start[1]];
  level.spawn.a = yawFromDir(target[0] - level.spawn.x, target[1] - level.spawn.z);
  delete level.exits;
  return level;
}

/**
 * Høydene: lange dynerygger på tvers av vinden, med en buktende kam og en slak side mot vinden (sinus som spisses mot toppen),
 * og et mindre sett dyner på skrå over dem. Flatt mot kanten og senket til den bratteste skråningen er ROUND.
 */
function shape(level, rand) {
  const { w, h } = level;
  const wind = rand() * Math.PI;
  const [ux, uz] = [Math.cos(wind), Math.sin(wind)];
  const L = 38 + rand() * 10; // m mellom kammene: langt, så dynene kan bli høye uten å bli for bratte
  const p = Array.from({ length: 4 }, () => rand() * 6.3);
  const H = new Float32Array(w * h);
  const fixed = new Uint8Array(w * h);
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const { d, f } = edgeFade(level, x, z, FADE, level.edge ?? 0);
      const [a, b] = [x * ux + z * uz, -x * uz + z * ux]; // langs vinden, langs kammen
      const s = a / L + 0.35 * Math.sin(b / (L * 1.6) + p[0]) + 0.12 * Math.sin(b / (L * 0.55) + p[1]);
      const ridge = (0.5 + 0.5 * Math.sin(s * 2 * Math.PI)) ** 1.4;
      const cross = (0.5 + 0.5 * Math.sin((a * 0.6 + b * 0.8) / (L * 0.45) + p[2])) ** 2;
      const swell = 0.7 + 0.3 * Math.sin(b / (L * 2.3) + p[3]); // kammene er høyere noen steder
      H[z * w + x] = (4.5 * ridge * swell + 0.6 * cross) * f;
      if (d <= FADE[0]) fixed[z * w + x] = 1;
    }
  }
  capSlope(level, H, ROUND);
  limitSlope(level, H, fixed);
  smooth(level, H, fixed, 2);
  limitSlope(level, H, fixed);
  return H;
}

/** To dører med en vegg på hver side midt i sanden, der bakken er flat nok: de står bare der. */
function lonelyDoors(level, rand, H) {
  const { w, h } = level;
  let placed = 0;
  for (let k = 0; k < 200 && placed < 2; k++) {
    const e = level.edge ?? 0;
    const [x, z] = [e + 8 + Math.floor(rand() * (w - 16 - 2 * e)), 8 + Math.floor(rand() * (h - 16))];
    const alongX = rand() < 0.5;
    const cells = alongX ? [[x - 1, z], [x, z], [x + 1, z]] : [[x, z - 1], [x, z], [x, z + 1]];
    const near = [];
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) near.push((z + dz) * w + x + dx);
    if (near.some((i) => level.tiles[i] !== TILE.FLOOR)) continue;
    const y = H[z * w + x];
    if (near.some((i) => Math.abs(H[i] - y) > 0.25)) continue; // flatt nok til at døren ikke henger
    cells.forEach(([cx, cz], j) => {
      const i = cz * w + cx;
      level.tiles[i] = j === 1 ? TILE.DOOR : TILE.WALL;
      level.lights[i] = LIGHT.NONE;
      level.floors[i] = j === 1 ? Math.round(y * 10) : 0;
      if (j === 1) level.meta[i] = DOOR.CLOSED;
    });
    placed++;
  }
}
