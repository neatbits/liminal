// Møbelbutikken «Home & Home» (startnivået i Noclip): et vanlig enetasjes butikkbygg (34 × 26 m) midt på en gåbar
// forstadstomt (62 × 58 m) med parkeringsplass foran, gressplen rundt hele bygget og mulighet til å gå hele runden rundt
// før man går inn – og gjennom firkanten på lagerveggen inn i de 100 nivåene. Ren logikk.
import { TILE, LIGHT, createLevel } from '../core/level.js';
import { autoLights, rectIndices } from '../core/ops.js';
import { fillZone, FINISH } from '../core/zones.js';
import { DOOR, setDoor } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { OPEN } from '../core/sky-cells.js';
import { paintWindows } from '../core/windows.js';
import { fillRect } from './util.js';
import { SHOWROOM, CARPETS } from './store-showroom.js';

export const STORE_ORIGIN = Object.freeze({ x: 14, z: 20 });
export const STORE_SIZE = Object.freeze({ w: 34, h: 26, back: 16, staff: 7, frontDoor: 16 });
const [W, H] = [62, 58]; // hele tomta rundt bygget

const LOT_CARS = [
  ['sedan', 9, 13, 0], ['smallcar', 15, 13, 0], ['sedan', 21, 13, 2],
  ['smallcar', 39, 13, 0], ['sedan', 45, 13, 0],
  ['smallcar', 12, 4, 0], ['sedan', 42, 4, 2],
];

const STAFFROOM = [['toilet', 2, 24, 2], ['sink', 4, 24, 2], ['mirror', 4, 24, 2]];
/**
 * Lageret (x 8–32, z 17–24): møbler som venter på å komme ut i butikken, langs veggene og i en rekke på midten. Ganger
 * fri fra døren (x 25–27) ned til gangen bak (z 21–22) og bort til firkanten (x 19–21 innerst), og ved døren til toalettet.
 */
const STOREROOM = [
  ['double_bed', 9, 23, 2], ['sofa', 12, 24, 2], ['classicsofa', 15, 24, 2], ['pottedtree', 17, 24, 2],
  ['double_bed', 23, 23, 2], ['sofa', 28, 24, 2], ['classicsofa', 31, 24, 2],
  ['bookshelf', 10, 17, 0], ['bookshelf', 12, 17, 0], ['tvbench', 15, 17, 0], ['desk2', 18, 17, 0], ['moderndesk', 21, 17, 0],
  ['yucca', 24, 17, 0], ['bookshelf', 29, 17, 0], ['bookshelf', 31, 17, 0],
  ['table', 11, 20, 0], ['desklamp', 11, 20, 0], ['woodenchair', 10, 19, 0], ['woodenchair', 12, 19, 0],
  ['woodenchair', 14, 19, 0], ['woodenchair', 15, 19, 0], ['woodenchair', 14, 20, 0], ['woodenchair', 15, 20, 0],
  ['classicarmchair', 17, 20, 1], ['classicarmchair', 18, 20, 3], ['classictable', 20, 20, 0], ['classicarmchair', 22, 20, 1],
  ['nightstand', 23, 19, 0], ['nightstand', 24, 19, 0], ['nightstand', 23, 20, 0],
  ['classictable', 29, 20, 0], ['tubchair', 28, 19, 2], ['tubchair', 30, 19, 2], ['officechair', 31, 20, 3], ['palmplant', 32, 22, 3],
];

/** Den vanlige butikken «Home & Home» med gåbar parkeringsplass og plen rundt hele bygget. */
export function storeLevel(markId = 'noclipmark') {
  const { x: ox, z: oz } = STORE_ORIGIN;
  const { w: SW, h: SH, back: BACK, staff: STAFF, frontDoor: FRONT_DOOR } = STORE_SIZE;
  const level = createLevel({ theme: 'store', w: W, h: H, height: 3.2, name: 'Home & Home' });
  fillRect(level, 1, 1, W - 2, H - 2, TILE.FLOOR);
  for (let z = 1; z <= H - 2; z++) {
    for (let x = 1; x <= W - 2; x++) {
      const i = z * W + x;
      level.ceilings[i] = OPEN;
      level.finish[i] = FINISH.LAWN;
    }
  }
  for (const rect of [
    { x0: 6, z0: 2, x1: 55, z1: oz - 1 },
    { x0: ox + FRONT_DOOR - 6, z0: 1, x1: ox + FRONT_DOOR + 6, z1: 1 },
    { x0: ox - 3, z0: oz, x1: ox - 1, z1: oz + SH },
    { x0: ox + SW, z0: oz, x1: ox + SW + 2, z1: oz + SH },
    { x0: ox + 22, z0: oz + SH, x1: ox + 29, z1: oz + SH + 2 },
  ]) fillZone(level, 'finish', rectIndices(level, rect), FINISH.ASPHALT);

  fillRect(level, ox, oz, ox + SW - 1, oz + SH - 1, TILE.WALL);
  fillRect(level, ox + 1, oz + 1, ox + SW - 2, oz + BACK - 1, TILE.FLOOR);
  fillRect(level, ox + 1, oz + BACK + 1, ox + SW - 2, oz + SH - 2, TILE.FLOOR);
  fillRect(level, ox + STAFF, oz + BACK + 1, ox + STAFF, oz + SH - 2, TILE.WALL);
  for (let z = oz; z <= oz + SH - 1; z++) {
    for (let x = ox; x <= ox + SW - 1; x++) {
      const i = z * W + x;
      level.ceilings[i] = 0;
      level.finish[i] = FINISH.THEME;
    }
  }
  for (const [x, z] of [[ox + FRONT_DOOR, oz], [ox + 26, oz + BACK], [ox + STAFF, oz + 21]]) {
    fillRect(level, x, z, x, z, TILE.DOOR);
    setDoor(level, x, z, DOOR.CLOSED);
  }
  for (const rect of CARPETS) {
    fillZone(level, 'finish', rectIndices(level, { x0: ox + rect.x0, z0: oz + rect.z0, x1: ox + rect.x1, z1: oz + rect.z1 }), FINISH.TILES);
  }
  const winXs = [];
  for (let x = 2; x <= SW - 3; x++) if (Math.abs(x - FRONT_DOOR) >= 2) winXs.push([ox + x, oz]);
  paintWindows(level, winXs, true);
  level.sky = 'day';
  autoLights(level, { spacing: 3, state: LIGHT.ON });
  for (let i = 0; i < level.lights.length; i++) if (level.ceilings[i] >= OPEN) level.lights[i] = LIGHT.NONE;
  level.objects = [
    ...[...SHOWROOM, ...STAFFROOM, ...STOREROOM].map(([id, x, z, rot]) => ({ id, x: ox + x, z: oz + z, rot })),
    ...LOT_CARS.map(([id, x, z, rot]) => ({ id, x, z, rot })),
    { id: 'pottedtree', x: ox + FRONT_DOOR - 2, z: oz - 2, rot: 0 },
    { id: 'pottedtree', x: ox + FRONT_DOOR + 2, z: oz - 2, rot: 0 },
    { id: 'fusebox', x: ox + 23, z: oz + SH, rot: 0 },
    { id: 'cardboxbig', x: ox + 24, z: oz + SH, rot: 0 },
    { id: 'cardbox', x: ox + 25, z: oz + SH, rot: 2 },
    { id: 'trashcan', x: ox + 27, z: oz + SH, rot: 0 },
    { id: 'garbagebag', x: ox + 28, z: oz + SH, rot: 1 },
  ];
  const mark = { x: ox + 20, z: oz + SH - 2, dx: 0, dz: 1 };
  level.objects.push({ id: markId, x: mark.x, z: mark.z, rot: 2 });
  level.objects.push({ id: 'uvmark', x: mark.x - 2, z: mark.z, rot: 2, uvDepth: 0 });
  level.objects.push({ id: 'chalkstick', x: mark.x + 1, z: mark.z, rot: 0, off: [-0.25, 0.15] });
  level.objects.push({ id: 'campkit', x: mark.x, z: mark.z, rot: 2, off: [0, 0.2], yaw: 0.2 });
  level.noclip = mark;
  level.storeExterior = { x0: ox, z0: oz, x1: ox + SW - 1, z1: oz + SH - 1, doorX: ox + FRONT_DOOR };
  level.spawn = { x: ox + FRONT_DOOR + 0.5, z: 9.5, a: yawFromDir(0, 1) };
  return level;
}
