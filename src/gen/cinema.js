// Kinosalen (et sjeldent nivå, gen/rare-levels.js; temaet `cinema` i core/themes-new.js): mørk foajé med kiosk og
// køstolper i vest, to rødt opplyste sideganger inn i en stor, trappeformet kinosal med rader av seter vendt mot
// et digert, lyst, tomt lerret i øst – og en svak dur fra maskinrommet bak deg. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { rectIndices } from '../core/ops.js';
import { fillZone } from '../core/zones.js';
import { paintLeds } from '../core/leds.js';
import { placeStairs } from '../core/stairs.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { fillInterior, fillRect } from './util.js';
import { exitCandidate } from './exits.js';
import { scaled } from './sizes.js';

export const CINEMA_THEME = 'cinema';
const SCREEN_LIGHT_W = 3; // lyspaneler i taket rett foran lerretet for sterkt hvitt kinolys

/** Bygger kinosalen med inngang i vest og lerret + utgang i øst. margin: ruter i hver ende til Noclip-gangene. */
export function cinemaLevel(rand, name, scale = 1, { margin = 0 } = {}) {
  const w = scaled(46, scale, 38) + 2 * margin;
  const h = scaled(28, scale, 24);
  const level = createLevel({ theme: CINEMA_THEME, w, h, name });
  fillInterior(level);
  const x0 = 1 + margin;
  const x1 = w - 2 - margin;
  const midZ = Math.floor(h / 2);
  // Foajé i vest (7 ruter dyp), skillevegg med brede åpninger langs sidegangene.
  const wallX = x0 + 7;
  const foyer = { x0, z0: 1, x1: wallX - 1, z1: h - 2 };
  fillZone(level, 'ceiling', rectIndices(level, foyer), 3.4);
  fillRect(level, wallX, 1, wallX, h - 2, TILE.WALL);
  for (const [zA, zB] of [[2, 4], [h - 5, h - 3]]) fillRect(level, wallX, zA, wallX, zB, TILE.FLOOR);
  // Lerretsvegg et stykke innenfor østveggen, med åpninger rundt begge sider ut mot utgangen/Noclip-gangen.
  const screenX = x1 - 4;
  const screenZ0 = 5;
  const screenZ1 = h - 6;
  fillRect(level, screenX, screenZ0, screenX, screenZ1, TILE.WALL);
  // Lav scene/podie rett foran lerretet (0,4 m – under GUARD_DROP, ingen rekkverk).
  const stage = { x0: screenX - 2, z0: screenZ0, x1: screenX - 1, z1: screenZ1 };
  fillZone(level, 'floor', rectIndices(level, stage), 0.4);
  // Trappeformet amfi fra bak i salen (1,2 m) ned mot scenen (0 m), med frie sideganger langs nord- og sørveggen.
  const tiers = [
    { x0: wallX + 2, x1: wallX + 5, h: 1.2 },
    { x0: wallX + 6, x1: wallX + 9, h: 0.8 },
    { x0: wallX + 10, x1: wallX + 13, h: 0.4 },
  ];
  const bowlZ0 = 5;
  const bowlZ1 = h - 6;
  for (const t of tiers) {
    if (t.x1 >= screenX - 4) continue;
    fillZone(level, 'floor', rectIndices(level, { x0: t.x0, z0: bowlZ0, x1: t.x1, z1: bowlZ1 }), t.h);
  }
  // Trapper fra sidegangene opp på hvert trinn, så hele amfiet er lett tilgjengelig til fots.
  for (const t of tiers) {
    if (t.x1 >= screenX - 4) continue;
    const tx = Math.floor((t.x0 + t.x1) / 2);
    placeStairs(level, [tx, bowlZ0 - 2], [tx, bowlZ0 - 1], 2);
    placeStairs(level, [tx, bowlZ1 + 2], [tx, bowlZ1 + 1], 2);
  }
  lightHall(level, { x0, x1, wallX, screenX, screenZ0, screenZ1, h, midZ });
  dressCinema(level, rand, { x0, x1, wallX, screenX, bowlZ0, bowlZ1, midZ, h, tiers });
  level.spawn = { x: x0 + 2.5, z: midZ + 0.5, a: yawFromDir(1, 0) };
  for (const [x, z] of [[w - 1, midZ], [w - 1, 3], [0, h - 4], [w - 1, h - 4]]) {
    if (!exitCandidate(level, x, z)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}

/** Belysning: varm foajé, dempet sal med røde nød-LED langs veggene og et skarpt opplyst, tomt hvitt lerret. */
function lightHall(level, { x0, x1, wallX, screenX, screenZ0, screenZ1, h, midZ }) {
  const { w } = level;
  // Foajé-lamper.
  for (let z = 3; z <= h - 4; z += 5) for (let x = x0 + 2; x < wallX - 1; x += 4) level.lights[z * w + x] = LIGHT.ON;
  // Sidegangslys og varme taklys over amfiet så seteradene og teppet er tydelig synlige i kinosalen.
  for (let x = wallX + 3; x < screenX - 2; x += 5) {
    level.lights[2 * w + x] = LIGHT.ON;
    level.lights[(h - 3) * w + x] = LIGHT.ON;
    for (let z = screenZ0 + 3; z <= screenZ1 - 3; z += 6) level.lights[z * w + x] = LIGHT.ON;
  }
  for (let z = 4; z <= h - 5; z += 5) level.lights[z * w + x1 - 1] = LIGHT.ON;
  // Lyspaneler i smal stripe over lerretskanten og varmt projektorlys ved bakveggen.
  for (let z = screenZ0 + 2; z <= screenZ1 - 2; z++) level.panels[z * w + screenX - 1] = 1;
  level.lights[midZ * w + wallX + 1] = LIGHT.FLICKER;
  // Røde nød-LED-striper (8) langs nord- og sørveggen i salen.
  const leds = [];
  for (let x = wallX + 1; x <= screenX; x += 2) leds.push(x, (h - 1) * w + x);
  paintLeds(level, leds, 8);
}

/** Møblering: kiosk, filmplakater og køstolper i foajeen; gigantisk lerret, maskinrom-vindu og røde fløyels-kinostoler i salen. */
function dressCinema(level, rand, { x0, wallX, screenX, bowlZ0, bowlZ1, midZ, h, tiers }) {
  // Foajé: kioskdisk med kasseapparat, popcornmaskin, brusautomater, opplyste filmplakater og køstolper.
  if (put(level, { id: 'counter', x: wallX - 1, z: midZ, rot: 1 })) put(level, { id: 'register', x: wallX - 1, z: midZ, rot: 1 });
  put(level, { id: 'counter', x: wallX - 1, z: midZ - 2, rot: 1 });
  put(level, { id: 'popcorn', x: wallX - 1, z: midZ + 2, rot: 1 });
  put(level, { id: 'soda', x: wallX - 1, z: midZ + 4, rot: 1 });
  put(level, { id: 'soda', x: wallX - 1, z: midZ - 4, rot: 1 });
  put(level, { id: 'trashcan', x: wallX - 1, z: midZ + 5, rot: 1 });
  put(level, { id: 'stanchion', x: x0 + 3, z: midZ - 2, rot: 1 });
  put(level, { id: 'stanchion', x: x0 + 3, z: midZ + 2, rot: 1 });
  put(level, { id: 'exitsign', x: wallX - 1, z: 3, rot: 1 });
  put(level, { id: 'exitsign', x: wallX - 1, z: h - 4, rot: 1 });
  for (const [k, z] of [midZ - 6, midZ - 3, midZ + 3, midZ + 6].entries()) {
    if (z > 2 && z < h - 3) put(level, { id: 'movieposter', x: wallX - 1, z, rot: 1, v: k });
  }
  // Gigantisk glødende kinolerret med røde scenetepper på lerretsveggen (vender vestover, rot: 1), og maskinrom-vindu bak (rot: 3).
  put(level, { id: 'cinemascreen', x: screenX - 1, z: midZ, rot: 1 });
  put(level, { id: 'projectorbooth', x: wallX + 1, z: midZ, rot: 3 });
  // Røde fløyels-kinostoler i tette rader vendt østover (rot: 3) mot lerretet, med klar midtgang.
  const rows = [...tiers.map((t) => t.x0 + 1), ...tiers.map((t) => t.x0 + 3)];
  for (let x = (tiers.at(-1)?.x1 ?? wallX + 10) + 2; x <= screenX - 5 && rows.length < 9; x += 2) rows.push(x);
  const taken = new Set(level.objects.map((o) => o.z * level.w + o.x));
  const zMin = Math.max(bowlZ0 + 1, midZ - 10), zMax = Math.min(bowlZ1 - 1, midZ + 10);
  for (const x of rows) {
    if (x >= screenX - 4) continue;
    for (let z = zMin; z <= zMax; z++) {
      if (Math.abs(z - midZ) <= 1) continue; // midtgang helt ned til scenen
      const cell = z * level.w + x;
      if (taken.has(cell) || level.tiles[cell] !== TILE.FLOOR) continue;
      const seat = { id: 'cinemaseat', x, z, rot: 3 };
      if (objectFits({ ...level, objects: [] }, seat, [seat])) {
        level.objects.push(seat);
        taken.add(cell);
      }
    }
  }
}

function put(level, o) {
  if (level.tiles[o.z * level.w + o.x] !== TILE.FLOOR) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
