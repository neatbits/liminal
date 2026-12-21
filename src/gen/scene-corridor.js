// Nivå 7 i Noclip, den samme gangen (brev 7: «a corridor that is always exactly the same. Three wide, eight long, two lights … each
// time there's somewhere new on the other side»): fem rom i et kontorbygg, og mellom hvert av dem nøyaktig den samme gangen – tre ruter
// bred, åtte lang, to lysrør, klokka på samme sted, brannskapet, oppslagstavla og planten. Rommene er ulike: kontorlandskap i dagslys,
// pauserom, arkiv, serverrom og en etasje under oppussing med lakener over møblene. I den siste gangen står det en kontorstol midt på
// gulvet, og klokka der er sperretingen. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { hall, put, fit, slab, door, lamp, windowRow, lightGrid } from './scene-kit.js';

export const SAME = {
  SIZE: [108, 32], HEIGHT: 2.8, MID: 16,
  ROOMS: [12, 9, 10, 9, 12], // bredden på rommene fra vest: landskapet, pauserommet, arkivet, serverrommet, oppussingen
  LONG: 8, WIDE: 3, CEIL: 26, // gangen
};

/** 7: rommene og gangene mellom dem. */
export function corridorLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, MID, ROOMS, LONG, WIDE, CEIL } = SAME;
  const { level, x0, z0, z1 } = hall('office', SIZE, HEIGHT, name, margin);
  slab(level, x0, z0, level.w - margin - 1, z1, TILE.WALL);
  const half = Math.floor(WIDE / 2);
  let x = x0;
  const rooms = [];
  ROOMS.forEach((w, k) => {
    slab(level, x, z0, x + w - 1, z1, TILE.FLOOR);
    rooms.push([x, x + w - 1]);
    x += w;
    if (k === ROOMS.length - 1) return;
    // Veggen, gangen og veggen: dør i hver ende, og gangen helt lik hver gang.
    door(level, x, MID);
    slab(level, x + 1, MID - half, x + LONG, MID + half, TILE.FLOOR, 0, CEIL);
    sameCorridor(level, x + 1, k === ROOMS.length - 2);
    door(level, x + LONG + 1, MID);
    x += LONG + 2;
  });
  const [open, breakRoom, archive, servers, renovation] = rooms;
  openPlan(level, open);
  kitchen(level, breakRoom);
  files(level, archive);
  serverRoom(level, servers);
  sheets(level, renovation);
  level.seamBand = [MID - 12, MID + 12];
  level.spawn = { ...level.spawn, z: MID + 0.5 };
  return level;
}

/** Gangen fra cx (første rute innenfor døren): det samme på de samme stedene, hver gang. last: stolen, og klokka er sperretingen. */
function sameCorridor(level, cx, last) {
  const { MID } = SAME;
  const [n, s] = [MID - 1, MID + 1];
  put(level, 'clock', cx + 3, n, 0, last ? { gateSpot: true } : {});
  put(level, 'corkboard', cx + 1, s, 2);
  put(level, 'extinguisher', cx + 5, s, 2);
  put(level, 'slimplant', cx + 7, n, 0);
  lamp(level, cx + 2, MID);
  lamp(level, cx + 5, MID);
  if (last) put(level, 'officechair', cx + 4, MID, 1); // midt på gulvet, vendt mot den som kommer
}

/** Kontorlandskapet: arbeidsplasser parvis med skillevegger, vinduer i begge ytterveggene og en kopimaskin ved døren. */
function openPlan(level, [ax, bx]) {
  const { MID } = SAME;
  windowRow(level, 0, ax, bx, 3);
  windowRow(level, level.h - 1, ax, bx, 3);
  for (const z of [4, 9, 23, 28]) {
    const back = z < MID ? -1 : 1;
    for (const x of [ax + 2, ax + 6, ax + 10]) {
      if (x + 1 > bx) continue;
      fit(level, 'halfwall', x, z + back, 0);
      fit(level, 'desk2', x, z, z < MID ? 0 : 2);
      fit(level, 'laptop', x, z, z < MID ? 0 : 2);
      fit(level, 'officechair', x, z - back, z < MID ? 2 : 0);
    }
  }
  fit(level, 'copier', bx - 1, MID - 3, 1);
  fit(level, 'watercooler', bx, MID + 3, 1);
  fit(level, 'slimplant', ax, MID - 4, 0);
  lightGrid(level, [ax, 1, bx, level.h - 2], [4, 4], [1, 2]);
}

/** Pauserommet: kjøkkenbenk med kaffetrakter og vannkoker, kjøleskapet, langbordet med stoler og en brusautomat som summer. */
function kitchen(level, [ax, bx]) {
  windowRow(level, 0, ax, bx, 4);
  fit(level, 'counter', ax + 1, 1, 0);
  fit(level, 'coffeebrewer', ax + 1, 1, 0);
  fit(level, 'kettle', ax, 1, 0);
  fit(level, 'fridge', ax + 4, 1, 0);
  fit(level, 'minifridge', ax + 6, 1, 0);
  fit(level, 'cafeteriatable', ax + 4, 22, 0);
  for (const x of [ax + 3, ax + 4, ax + 5]) {
    fit(level, 'plasticchair', x, 21, 0);
    fit(level, 'plasticchair', x, 23, 2);
  }
  fit(level, 'soda', bx, level.h - 3, 1);
  fit(level, 'watercooler', ax, level.h - 2, 3);
  fit(level, 'trashcan', bx, 3, 1);
  lightGrid(level, [ax, 1, bx, level.h - 2], [4, 5], [2, 2]);
}

/** Arkivet: reoler i rader nord og sør for gangen gjennom, arkivskap langs veggene og en pult med en lampe som står på. */
function files(level, [ax, bx]) {
  const { MID } = SAME;
  for (const z of [3, 7, 11, 21, 25, 29]) for (let x = ax + 1; x + 1 <= bx; x += 2) fit(level, 'archiveshelf', x, z, z < MID ? 0 : 2);
  fit(level, 'desk', bx - 2, MID - 3, 0);
  fit(level, 'desklamp', bx - 2, MID - 3, 0);
  fit(level, 'papers', bx - 1, MID - 3, 0);
  fit(level, 'officechair', bx - 2, MID - 2, 2);
  fit(level, 'filecabinet', ax, MID + 3, 3);
  fit(level, 'filecabinet', ax, MID + 4, 3);
  for (const z of [5, 9, MID, 23, 27]) lamp(level, ax + 4, z, z === 9 ? LIGHT.FLICKER : LIGHT.ON);
}

/** Serverrommet: to rader skap på hver side med en kald gang mellom, blå striper langs veggene og en vogn med en skjerm. */
function serverRoom(level, [ax, bx]) {
  for (const [z, rot] of [[5, 0], [8, 2], [24, 0], [27, 2]]) for (let x = ax + 1; x <= bx - 1; x++) fit(level, 'serverrack', x, z, rot, { v: x + z });
  for (let x = ax - 1; x <= bx + 1; x++) {
    level.leds[x] = 4;
    level.leds[(level.h - 1) * level.w + x] = 4;
  }
  fit(level, 'computercart', bx, SAME.MID - 3, 1);
  fit(level, 'officechair', bx - 1, SAME.MID - 3, 3);
  for (const z of [3, 10, SAME.MID, 22, 29]) lamp(level, ax + 4, z);
}

/** Oppussingen: lakener over møblene, esker, en bøtte og en rullbar tavle; ingen lys i taket, bare dagslyset fra vinduene. */
function sheets(level, [ax, bx]) {
  windowRow(level, 0, ax, bx, 2);
  windowRow(level, level.h - 1, ax, bx, 2);
  const things = [['sheetsofa', 3, 5, 0], ['sheetarmchair', 6, 4, 1], ['sheetarmchair', 6, 7, 1], ['sheetwardrobe', 10, 1, 0], ['sheetchair', 2, 24, 0],
    ['sheetchair', 4, 24, 0], ['sheetchair', 6, 25, 3], ['sheetlamp', 9, 27, 0], ['cardboxbig', 1, 28, 0], ['cardbox', 2, 28, 0], ['cardboxbig', 1, 27, 1],
    ['mopbucket', 8, 20, 2], ['whiteboard', 9, 11, 3], ['foldingchair', 4, 11, 1]];
  for (const [id, dx, z, rot] of things) fit(level, id, ax + dx, z, rot);
  lamp(level, ax + 6, SAME.MID, LIGHT.BROKEN);
}
