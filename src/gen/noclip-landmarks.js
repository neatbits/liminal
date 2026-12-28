// Tre unike, håndbygde engangs-landemerker i Noclip (kalles fra zoneLevel i gen/zones.js uten å røre SCENE_LAYOUTS):
//   68  The Sunken Atrium       — 6,4 m høyt mørkt neon-atrium med stort opplyst basseng og smal tørr gangbro over vannet
//   69  The Infinite Waiting Room — symmetrisk natt-venterom med rader av tomme stoler vendt mot én enslig nummertavle og klokke
//   87  The Corridor of Doors   — monumental rett hall («Down the Middle») flankert av 22 dører og små absurde kott
// Ren logikk.
import { TILE, LIGHT, getTile } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { FINISH } from '../core/finishes.js';
import { objectFits } from '../core/objects.js';
import { hall, lightGrid, put } from './scene-kit.js';
import { fillRect } from './util.js';

export const LANDMARK_LEVELS = Object.freeze({
  68: 'landmark-sunken-atrium',
  69: 'landmark-waiting-room',
  87: 'landmark-corridor-doors',
});

function safePut(level, id, x, z, rot = 0, more = {}) {
  const o = { id, x, z, rot, ...more };
  if (!objectFits(level, o, [...level.objects, o])) return null;
  return put(level, id, x, z, rot, more);
}

/** Nivå 68: The Sunken Atrium — mørkt, to-etasjes høyt neon-atrium med opplyst basseng og tørr gangbro midt over. */
function sunkenAtriumLevel(name, margin) {
  const { level, x0, x1, z0, z1 } = hall('mall', [58, 32], 6.4, name, margin);
  level.variant = 'neon';
  level.poolGlow = '#22d4c8';
  const midZ = Math.floor(level.h / 2);
  // Stort basseng i midten, omgitt av en bred tørr gallerigang langs alle yttervegger.
  const [px0, px1, pz0, pz1] = [x0 + 5, x1 - 5, z0 + 4, z1 - 4];
  fillRect(level, px0, pz0, px1, pz1, TILE.WATER);
  for (let z = pz0; z <= pz1; z++) {
    for (let x = px0; x <= px1; x++) level.depths[z * level.w + x] = 14;
  }
  // Tørr flislagt gangbro rett over vannet (3 ruter bred, midZ−1 .. midZ+1) + tverrbro i midten.
  fillRect(level, px0, midZ - 1, px1, midZ + 1, TILE.FLOOR);
  const midX = Math.floor((x0 + x1) / 2);
  fillRect(level, midX - 1, pz0, midX + 1, pz1, TILE.FLOOR);
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * level.w + x;
      if (level.tiles[i] === TILE.FLOOR) level.finish[i] = FINISH.TILES;
    }
  }
  // Søylepar langs brokanten og gallerikanten.
  for (let x = px0 + 2; x <= px1 - 2; x += 6) {
    for (const z of [z0 + 3, z1 - 3]) level.tiles[z * level.w + x] = TILE.PILLAR;
  }
  // Høy neon-LED langs ytterveggene (turkis i nord, rosa i sør) + få dempede taklys over broen.
  for (let x = x0; x <= x1; x++) {
    level.leds[(z0 - 1) * level.w + x] = 2; // teal
    level.leds[(z1 + 1) * level.w + x] = 1; // rosa
  }
  for (let x = x0 + 2; x <= x1 - 2; x += 6) {
    level.lights[midZ * level.w + x] = LIGHT.ON;
    level.panels[midZ * level.w + x] = 1;
  }
  // Benker, palmer og 1985-inventar langs galleriet.
  for (let x = px0 + 4; x <= px1 - 4; x += 8) {
    safePut(level, 'pottedpalm', x, z0 + 1, 0);
    safePut(level, 'mallbench', x + 2, z1 - 1, 2);
  }
  safePut(level, 'malldirectory', px0 + 2, z0 + 1, 0);
  safePut(level, 'payphone', px1 - 2, z1 - 1, 2);
  safePut(level, 'mallclock', px0 - 2, midZ - 2, 0);
  safePut(level, 'fountain', midX, midZ, 0);
  level.seamBand = [midZ - 1, midZ + 2];
  level.landmark = 'sunken-atrium';
  return level;
}

/** Nivå 69: The Infinite Waiting Room — symmetrisk natt-venterom med rader av tomme stoler vendt mot én nummertavle. */
function waitingRoomLevel(name, margin) {
  const { level, x0, x1, z0, z1 } = hall('school', [54, 30], 4.8, name, margin);
  level.variant = 'night';
  const midZ = Math.floor(level.h / 2);
  // Flislagt midtgang rett gjennom hallen.
  for (let x = x0; x <= x1; x++) {
    for (let z = midZ - 2; z <= midZ + 2; z++) level.finish[z * level.w + x] = FINISH.TILES;
  }
  // Symmetriske søylerader langs yttergangene.
  for (let x = x0 + 4; x <= x1 - 4; x += 6) {
    for (const z of [z0 + 2, z1 - 2]) level.tiles[z * level.w + x] = TILE.PILLAR;
  }
  // Dempet takbelysning i rutenett + sterkt lyspanel over selve podiet i øst.
  lightGrid(level, [x0 + 2, z0 + 2, x1 - 2, z1 - 2], [6, 6], [0, 0], LIGHT.ON);
  for (let z = midZ - 2; z <= midZ + 2; z++) {
    for (let x = x1 - 4; x <= x1 - 1; x++) level.panels[z * level.w + x] = 2;
  }
  // Ordenlige rader av tomme venteromsstoler vendt østover (rot = 3) på begge sider av midtgangen.
  for (let x = x0 + 4; x <= x1 - 8; x += 3) {
    for (const z of [z0 + 4, z0 + 6, z0 + 8, z1 - 8, z1 - 6, z1 - 4]) {
      safePut(level, 'foldingchair', x, z, 3);
    }
  }
  // Enslig nummertavle, resepsjonsbord, klokke og ringeklokke ved østveggen.
  safePut(level, 'scoreboard', x1 - 1, midZ - 3, 1);
  safePut(level, 'clock', x1 - 1, midZ + 3, 1);
  safePut(level, 'desk', x1 - 4, midZ - 3, 1);
  safePut(level, 'deskbell', x1 - 4, midZ - 3, 1);
  safePut(level, 'watercooler', x0 + 3, z0 + 1, 0);
  safePut(level, 'watercooler', x0 + 3, z1 - 1, 2);
  level.seamBand = [midZ - 2, midZ + 3];
  level.landmark = 'waiting-room';
  return level;
}

const ALCOVE_PROPS = ['woodenchair', 'tablelamplit', 'dryduck', 'tv', 'pottedpalm', 'suitcase', 'typewriter', 'foldingchair', 'alarmclock', 'mug', 'blanket'];

/** Nivå 87: The Corridor of Doors — lang monumental hall flankert av 22 nummererte dører og små absurde rom. */
function corridorOfDoorsLevel(name, margin) {
  const { level, x0, x1, z0, z1 } = hall('mall', [64, 24], 4.4, name, margin);
  level.variant = 'opening';
  const midZ = Math.floor(level.h / 2);
  const [hallZ0, hallZ1] = [midZ - 3, midZ + 3]; // 7 ruter bred sentral hovedhall

  // Bygg nord- og sørvegger langs hovedhallen og del sidene inn i 11 små rom per side (22 dører totalt!).
  for (let x = x0; x <= x1; x++) {
    level.tiles[(hallZ0 - 1) * level.w + x] = TILE.WALL;
    level.tiles[(hallZ1 + 1) * level.w + x] = TILE.WALL;
  }
  let roomIdx = 0;
  for (let rx = x0 + 2; rx + 3 <= x1 - 2; rx += 4) {
    // Skillevegger mellom sidekottene.
    for (let z = z0; z < hallZ0 - 1; z++) level.tiles[z * level.w + rx] = TILE.WALL;
    for (let z = hallZ1 + 2; z <= z1; z++) level.tiles[z * level.w + rx] = TILE.WALL;
    const dx = rx + 2;
    // Nord- og sørdør inn til hvert sidekott (annen hver lukket / på gløtt, med liten overraskelse bak).
    for (const [dz, roomZ, rot] of [[hallZ0 - 1, z0 + 2, 0], [hallZ1 + 1, z1 - 2, 2]]) {
      const state = roomIdx % 3 === 0 ? DOOR.AJAR : DOOR.CLOSED;
      setDoor(level, dx, dz, state);
      level.lights[roomZ * level.w + dx] = roomIdx % 2 === 0 ? LIGHT.ON : LIGHT.FLICKER;
      safePut(level, ALCOVE_PROPS[roomIdx % ALCOVE_PROPS.length], dx, roomZ, rot);
      roomIdx++;
    }
  }

  // Lyspaneler og varm-hvite LED-striper rett nedover midten av hovedhallen («Down the Middle»).
  for (let x = x0 + 1; x <= x1 - 1; x++) {
    level.finish[midZ * level.w + x] = FINISH.TILES;
    if ((x - x0) % 4 === 1) {
      level.lights[midZ * level.w + x] = LIGHT.ON;
      level.panels[midZ * level.w + x] = 2;
    }
    if (getTile(level, x, hallZ0 - 1) === TILE.WALL) level.leds[(hallZ0 - 1) * level.w + x] = 7;
    if (getTile(level, x, hallZ1 + 1) === TILE.WALL) level.leds[(hallZ1 + 1) * level.w + x] = 7;
  }
  level.seamBand = [hallZ0 + 1, hallZ1];
  level.landmark = 'corridor-doors';
  return level;
}

/** Bygger engangs-landemerket for nivå `depth`, eller returnerer null hvis nivået ikke er et av de tre. */
export function landmarkLevel(depth, name, { margin = 8 } = {}) {
  if (depth === 68) return sunkenAtriumLevel(name, margin);
  if (depth === 69) return waitingRoomLevel(name, margin);
  if (depth === 87) return corridorOfDoorsLevel(name, margin);
  return null;
}
