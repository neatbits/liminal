// Nivå 6 i Noclip, rommene som teller ned (brev 6: S-38, S-35 – «The numbers go down the further in I go … I don't like that the
// answer is a number»): Level 0 som en rekke rom på rad, hvert med Surveyorens tall i kritt ved døren ut, og hvert litt mindre og
// lavere enn det før. Den første salen er stor og høy; S-35 er knapt to ganger tre meter under et tak på 2,1 m, og der står telefonen
// (sperretingen) på gulvet. Døren ut av den står på gløtt – og bak den er den største salen på nivået. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { TIP } from '../core/object-tip.js';
import { hall, put, fit, slab, door, lamp } from './scene-kit.js';

/** Rommene fra vest: [bredde, dybde, tak (dm), krittet (gen/story.js CHALK), lys hver n. rute (0: ett midt i)]. */
export const COUNTDOWN = {
  SIZE: [114, 36], HEIGHT: 7.0, MID: 17,
  ROOMS: [[18, 30, 45, 24, 5], [14, 22, 38, 25, 4], [11, 16, 32, 1, 4], [8, 11, 27, 26, 0], [5, 7, 23, 27, 0], [2, 3, 21, 2, 0]],
  FINAL: { ceil: 70, pillars: 6, fog: 0.55 },
};

/** 6: rommene som krymper, og salen bak den siste døren. */
export function countdownLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, MID, ROOMS, FINAL } = COUNTDOWN;
  const { level, x0, x1, z0, z1 } = hall('backrooms', SIZE, HEIGHT, name, margin);
  slab(level, x0, z0, x1, z1, TILE.WALL);
  let x = x0;
  ROOMS.forEach(([w, d, ceil, chalk, every], k) => {
    const [rz0, rz1] = [MID - Math.floor((d - 1) / 2), MID + Math.ceil((d - 1) / 2)];
    slab(level, x, rz0, x + w - 1, rz1, TILE.FLOOR, 0, ceil);
    const wall = x + w;
    // Døren ut midt i østveggen (i det minste rommet i nederste rad, så krittet får plass ved siden av), med rommets tak.
    const dz = k === ROOMS.length - 1 ? rz1 : MID;
    if (k === ROOMS.length - 1) door(level, wall, dz, DOOR.AJAR);
    else slab(level, wall, dz, wall, dz, TILE.FLOOR, 0, Math.min(ceil, ROOMS[k + 1][2]));
    put(level, 'chalk', wall - 1, dz - 2, 1, { v: chalk }); // tallet ved døren ut, vendt mot den som kommer
    if (every) lightRoom(level, x, rz0, wall - 1, rz1, every);
    else lamp(level, x + Math.floor((w - 1) / 2), MID - (k === ROOMS.length - 1 ? 1 : 0), k === ROOMS.length - 1 ? LIGHT.FLICKER : LIGHT.ON);
    furnish(level, k, x, rz0, wall - 1, rz1);
    x = wall + 1;
  });
  finalHall(level, x, z0, x1, z1, FINAL);
  level.seamBand = [MID - 12, MID + 13]; // inn midt i den første salen, ut av den siste
  level.spawn = { ...level.spawn, z: MID + 0.5 };
  return level;
}

function lightRoom(level, ax, az, bx, bz, every) {
  for (let z = az + 2; z <= bz - 1; z += every) for (let x = ax + 2; x <= bx - 1; x += every) lamp(level, x, z, (x * 3 + z) % 13 === 0 ? LIGHT.FLICKER : LIGHT.ON);
}

/** Nesten ingenting: noe ingen har ryddet bort, og det blir mindre av det for hvert rom. Telefonen står på gulvet i S-35. */
function furnish(level, k, ax, az, bx, bz) {
  if (k === 0) {
    fit(level, 'plasticchair', ax + 6, az + 8, 2, { tip: TIP.SIDE });
    fit(level, 'floorvent', ax + 3, bz - 3, 0);
    fit(level, 'cardbox', bx - 2, az + 2, 1);
  }
  if (k === 1) fit(level, 'woodenchair', ax + 1, az + 4, 1); // vendt mot veggen
  if (k === 2) fit(level, 'cardboxbig', bx - 1, bz, 0);
  if (k === 4) fit(level, 'mug', ax + 1, bz - 1, 0);
  if (k === 5) put(level, 'deskphone', ax, az, 0, { gateSpot: true });
}

/** Den største salen: høyt tak, søyler i et rutenett, lysene langt fra hverandre, tåke langt inne og én stol midt i. */
function finalHall(level, ax, az, bx, bz, { ceil, pillars, fog }) {
  slab(level, ax, az, bx, bz, TILE.FLOOR, 0, ceil);
  for (let z = az + 3; z <= bz - 2; z += pillars) for (let x = ax + 3; x <= bx - 2; x += pillars) level.tiles[z * level.w + x] = TILE.PILLAR;
  for (let z = az + 6; z <= bz - 2; z += pillars) {
    for (let x = ax + 6; x <= bx - 2; x += pillars) lamp(level, x, z, (x + 2 * z) % 3 === 0 ? LIGHT.NONE : (x + z) % 7 === 0 ? LIGHT.FLICKER : LIGHT.ON);
  }
  fit(level, 'woodenchair', ax + 16, COUNTDOWN.MID, 1);
  level.fog = fog;
}
