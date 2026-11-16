// Parkeringsplassen (et sjeldent nivå, gen/rare-levels.js; temaet `lot` i core/themes-rare-more.js): en enorm, flat og tom
// asfaltplass i skumringen. Rader med oppmalte felt (stallrow), rygg mot rygg med en gang imellom, høye lykter som allerede er tent
// (lotlamp) og en bil eller to som står igjen. I enden ligger en lav butikk med lys i vinduene og døra igjen; inne er det tomme
// reoler og en disk. Utgangene er dører i den usynlige kanten, som i dynene. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { paintWindows } from '../core/windows.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { fillInterior } from './util.js';
import { scaled } from './sizes.js';
import { edgeExits } from './edge-exits.js';

export const LOT_THEME = 'lot';
export const BAYS = 6; // felt per stallrow (15 m)
const BAY_W = 2.5; // m (world/props-lot.js STALL)
const ROW_D = 5;
const AISLE = 7; // m mellom radene
const STORE = { W: 24, D: 11, CEIL: 36 }; // ruter; takhøyden inne i desimeter
const EXITS = 3;

/**
 * Plassen, med startpunkt i sør, vendt mot butikken i nord. scale: gen/sizes.js. edge: ruter i hver ende (x) som er kant (Noclip:
 * gangene står der, gen/zone-own.js) – da er det ingen utganger her.
 */
export function lotLevel(rand, name, scale = 1, { edge = 0 } = {}) {
  const w = scaled(88 + Math.floor(rand() * 3) * 8, scale, 60);
  const h = scaled(60 + Math.floor(rand() * 3) * 4, scale, 48);
  const level = createLevel({ theme: LOT_THEME, w, h, name });
  fillInterior(level);
  level.sky = 'dusk';
  if (edge) level.edge = edge;
  const front = store(level, rand);
  rows(level, rand, front + 6);
  level.spawn = { x: w / 2, z: h - 4.5, a: yawFromDir(0, -1) };
  if (!edge) edgeExits(level, rand, EXITS);
  return level;
}

/** Butikken langs nordkanten, midt på: vegger rundt, døra midt i fronten, vinduer i resten av den. Returnerer fronten (z). */
function store(level, rand) {
  const { w } = level;
  const [x0, z0] = [Math.floor(w / 2 - STORE.W / 2), 4];
  const [x1, z1] = [x0 + STORE.W - 1, z0 + STORE.D - 1];
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      const wall = x === x0 || x === x1 || z === z0 || z === z1;
      level.tiles[i] = wall ? TILE.WALL : TILE.FLOOR;
      if (!wall) level.ceilings[i] = STORE.CEIL; // lavt tak inne (plassen har høyt «tak», så lyktene når ned)
      if (!wall && (x - x0) % 4 === 2 && (z - z0) % 3 === 2) level.lights[i] = LIGHT.ON;
    }
  }
  const door = Math.floor((x0 + x1) / 2);
  level.tiles[z1 * w + door] = TILE.DOOR;
  setDoor(level, door, z1, DOOR.CLOSED);
  const glass = [];
  for (let x = x0 + 2; x <= x1 - 2; x++) if (Math.abs(x - door) > 1) glass.push([x, z1]);
  paintWindows(level, glass, true);
  // Utenfra: et opplyst vindu som gjenstand foran hvert av dem (det ekte vinduet vender inn i huset, core/windows.js).
  for (const [x, z] of glass) if (level.meta[z * w + x] & 1) put(level, { id: 'litwindow', x, z: z + 1, rot: 0 });
  // Inne: reoler i rader på tvers, og disken ved døra.
  for (let x = x0 + 3; x <= x1 - 5; x += 4) {
    if (Math.abs(x - door) < 3) continue;
    for (const z of [z0 + 2, z0 + 5]) put(level, { id: rand() < 0.5 ? 'gondola' : 'shelf', x, z, rot: 0 });
  }
  put(level, { id: 'counter', x: door + 3, z: z1 - 2, rot: 2 });
  put(level, { id: 'register', x: door + 3, z: z1 - 2, rot: 2 });
  return z1;
}

/**
 * Radene: to og to rygg mot rygg (stallrow, BAYS felt hver), med en gang (AISLE) imellom, og en lykt på ryggen mellom hver bit. Et
 * par biler står igjen i tilfeldige felt.
 */
function rows(level, rand, top) {
  const { w, h } = level;
  const e = level.edge ?? 0;
  const span = BAYS * BAY_W;
  const count = Math.floor((w - 2 * e - 10) / span);
  const left = Math.round(w / 2 - (count * span) / 2);
  const free = [];
  for (let back = top + ROW_D; back + ROW_D + 4 <= h - 6; back += 2 * ROW_D + AISLE) {
    for (let k = 0; k < count; k++) {
      const cx = left + Math.round(k * span + span / 2) - 1; // midten av biten (rute), (cx + 0.5) i meter
      put(level, { id: 'stallrow', x: cx, z: back - 3, rot: 2, v: BAYS });
      put(level, { id: 'stallrow', x: cx, z: back + 2, rot: 0, v: BAYS });
      for (let b = 0; b < BAYS; b++) free.push([cx + 0.5 - span / 2 + BAY_W * (b + 0.5), back, b]);
      if (k) put(level, { id: 'lotlamp', x: left + Math.round(k * span) - 1, z: back, rot: 0 });
    }
  }
  // Bilene: med fronten inn i feltet, midt i det (off: forskjøvet innenfor ruten).
  for (let n = 0; n < 2 && free.length; n++) {
    const [x, back] = free.splice(Math.floor(rand() * free.length), 1)[0];
    const south = rand() < 0.5;
    const z = back + (south ? ROW_D / 2 : -ROW_D / 2);
    const [cx, cz] = [Math.floor(x), Math.floor(z)];
    const off = [Math.round((x - cx - 0.5) * 1000) / 1000, Math.round((z - cz - 0.5) * 1000) / 1000];
    put(level, { id: rand() < 0.5 ? 'sedan' : 'smallcar', x: cx, z: cz, rot: south ? 2 : 0, off });
  }
}

/** Setter gjenstanden der den passer (ellers står den ikke). */
function put(level, o) {
  if (level.tiles[o.z * level.w + o.x] !== TILE.FLOOR) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
