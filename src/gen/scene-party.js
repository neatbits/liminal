// Nivå 5 i Noclip, bursdagen i morgen (brev 5: kvitteringen der datoen er i morgen): et innendørs lekeland etter stengetid. Langs
// nordveggen ligger seks selskapsrom på rad, alle dekket på for et selskap som ikke har vært ennå – papptallerkener, hatter, ballonger
// oppunder taket og et skilt ved døren: reservert i morgen. En glassvegg skiller gangen fra lekehallen med ballbingen, lekeapparatet og
// trampolinene. I resepsjonen står én leselampe tent ved en kvittering. I det siste rommet står kakeesken (sperretingen). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { hall, put, fit, slab, door, lamp } from './scene-kit.js';

export const PARTY = {
  SIZE: [70, 36], HEIGHT: 5.0,
  ROOMS: 6, ROOM: 7, DEEP: 8, LOW: 28, // seks rom, 7 ruter brede innvendig og 8 dype; taket i rommene og gangen (dm)
  HALL: 14, // z: der lekehallen begynner (glassveggen står i raden før)
  PIT: { x0: 14, z0: 23, x1: 23, z1: 31, depth: 9 },
  DARK: [1, 4], // rommene uten lys (de andre har én lampe over bordet)
};

/** 5: selskapsrommene, gangen, glassveggen, lekehallen og resepsjonen. */
export function partyLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, ROOMS, ROOM, DEEP, LOW, HALL, PIT, DARK } = PARTY;
  const { level, x0, x1, z0, z1 } = hall('playroom', SIZE, HEIGHT, name, margin);
  level.seamBand = [HALL + 2, z1 - 1]; // gangene inn og ut kommer i lekehallen
  // Selskapsrommene og gangen under et lavere tak; veggene mellom rommene.
  slab(level, x0, z0, x1, HALL - 1, TILE.FLOOR, 0, LOW);
  const rx0 = x0 + 2;
  const wall = z0 + DEEP;
  slab(level, x0, z0, x1, wall, TILE.WALL);
  for (let k = 0; k < ROOMS; k++) {
    const ax = rx0 + k * (ROOM + 1) + 1;
    slab(level, ax, z0, ax + ROOM - 1, wall - 1, TILE.FLOOR, 0, LOW);
    const dx = ax + Math.floor(ROOM / 2);
    door(level, dx, wall, k === ROOMS - 1 ? DOOR.AJAR : DOOR.OPEN);
    partyRoom(level, ax, z0, k, !DARK.includes(k));
    put(level, 'partysign', dx - 2, wall + 1, 0, { v: k }); // ved døren, på gangsiden
  }
  // Gangen: lys hver fjerde rute, og glassveggen mot hallen med to åpninger.
  for (let x = x0 + 2; x <= x1; x += 4) lamp(level, x, wall + 2);
  const glass = HALL - 1;
  slab(level, x0, glass, x1, glass, TILE.FLOOR, 0, 21);
  const gaps = [x0 + 9, x0 + 33];
  for (let x = x0 + 1; x + 1 <= x1; x += 3) {
    if (gaps.some((g) => x + 1 >= g && x - 1 <= g + 2)) continue;
    fit(level, 'glasswall', x, glass, 0);
  }
  playHall(level, x0, x1, HALL, z1, PIT);
  reception(level, x1, HALL);
  level.spawn = { ...level.spawn, z: (HALL + z1) / 2 };
  return level;
}

/** Et selskapsrom (ax: vestveggen innvendig, k: nummeret): bordet dekket for seks, ballonger i hjørnene og vimpler på bakveggen. */
function partyRoom(level, ax, z0, k, lit) {
  const { ROOM, DEEP, ROOMS } = PARTY;
  const cx = ax + Math.floor(ROOM / 2);
  const tz = z0 + 3;
  put(level, 'table', cx, tz, 0);
  if (k === ROOMS - 1) put(level, 'cakebox', cx, tz, 0, { gateSpot: true });
  else put(level, 'partyset', cx, tz, 0, { v: k });
  for (const [dx, dz, rot] of [[-1, -1, 0], [0, -1, 0], [1, -1, 0], [-1, 1, 2], [0, 1, 2], [1, 1, 2]]) {
    const pulled = k === 2 && dx === 1 && dz === 1; // i ett rom er én stol dratt ut og snudd, som om noen ventet
    fit(level, 'plasticchair', cx + dx, tz + dz, pulled ? 1 : rot, pulled ? { off: [0.2, 0.3] } : {});
  }
  put(level, 'bunting', cx, z0, 0, { v: k });
  fit(level, 'balloons', ax, z0, 0, { v: k });
  fit(level, 'balloons', ax + ROOM - 1, z0 + 1, 0, { v: k + 1 });
  if (k % 2 === 0) fit(level, 'balloons', ax + ROOM - 1, z0 + DEEP - 2, 0, { v: k + 2 });
  // En stabel gaver på et sidebord, og i hvert annet rom en kasse til ting som skal hjem.
  fit(level, 'sidetable', ax, z0 + DEEP - 2, 1);
  if (k !== 1) fit(level, 'cardbox', ax, z0 + DEEP - 2, 1);
  if (k % 2 === 1) fit(level, 'cardboxbig', ax + ROOM - 1, z0 + DEEP - 1, 0);
  if (lit) lamp(level, cx, tz);
}

/** Lekehallen: ballbingen, lekeapparatene, trampolinene og de myke klossene, og bord der de voksne venter. */
function playHall(level, x0, x1, hz, z1, PIT) {
  slab(level, PIT.x0, PIT.z0, PIT.x1, PIT.z1, TILE.WATER);
  for (let z = PIT.z0; z <= PIT.z1; z++) for (let x = PIT.x0; x <= PIT.x1; x++) level.depths[z * level.w + x] = PIT.depth;
  fit(level, 'playground', PIT.x1 + 5, PIT.z0 + 1, 0);
  fit(level, 'playground', PIT.x0 - 3, hz + 3, 1);
  fit(level, 'softsteps', PIT.x0 - 1, PIT.z1, 1, { v: 2 });
  fit(level, 'softramp', PIT.x1 + 1, PIT.z0 + 4, 3, { v: 1 });
  for (const [x, z, v] of [[x0 + 30, hz + 8, 0], [x0 + 33, hz + 8, 1], [x0 + 30, hz + 11, 2]]) fit(level, 'trampolinebig', x, z, 0, { v });
  fit(level, 'trampolinelong', x0 + 37, hz + 9, 0, { v: 3 });
  for (const [id, x, z, v] of [['softcube', 36, 30, 0], ['softcube', 37, 30, 2], ['softcylinder', 38, 31, 1], ['softblock', 35, 31, 3], ['softpillar', 40, 29, 4], ['softbeam', 33, 28, 1]]) fit(level, id, x, z, 0, { v });
  // Kaféhjørnet ved glassveggen: småbord med stoler, og kaffe ingen har drukket.
  for (const [x, z] of [[x0 + 44, hz + 2], [x0 + 47, hz + 2], [x0 + 44, hz + 5]]) {
    fit(level, 'cafetable', x, z, 0);
    fit(level, 'cafechair', x - 1, z, 1);
    fit(level, 'cafechair', x + 1, z, 3);
  }
  fit(level, 'mug', x0 + 44, hz + 2, 0);
  // Ballonger som har sluppet og ligger oppunder taket i hallen, med snorene hengende; benker langs veggen.
  for (const [x, z, v] of [[x0 + 12, hz + 6, 0], [x0 + 26, hz + 15, 3], [x0 + 27, hz + 16, 1], [x0 + 40, hz + 4, 5], [x0 + 6, hz + 18, 2]]) fit(level, 'balloons', x, z, 0, { v, lift: 2.25 });
  for (let x = x0 + 26; x <= x0 + 50; x += 6) fit(level, 'indoorbench', x, z1, 2);
  // Lysene i hallen: glissent, et par av dem døde; varmere over kaféhjørnet.
  for (let x = x0 + 3; x <= x1 - 2; x += 6) for (const z of [hz + 3, hz + 10, hz + 17]) if (level.tiles[z * level.w + x] === TILE.FLOOR) lamp(level, x, z, (x + z) % 5 === 0 ? LIGHT.BROKEN : LIGHT.ON);
  for (let x = PIT.x0 + 2; x <= PIT.x1; x += 4) lamp(level, x, PIT.z0 + 4);
}

/** Resepsjonen i østenden: disken med leselampen tent, kvitteringen, bjella og kassen. Bak den en hylle med gaveesker. */
function reception(level, x1, hz) {
  const [rx, rz] = [x1 - 3, hz + 3];
  put(level, 'counter', rx, rz - 1, 1); // disken: to butikkdisker etter hverandre
  put(level, 'counter', rx, rz + 1, 1);
  put(level, 'tablelamplit', rx, rz - 1, 1);
  put(level, 'receipt', rx, rz, 1);
  put(level, 'deskbell', rx, rz + 1, 1);
  fit(level, 'officechair', rx + 1, rz, 1);
  fit(level, 'smallbookshelf', x1, rz + 3, 1);
  fit(level, 'slimplant', x1, hz, 3);
  fit(level, 'balloons', rx - 1, rz + 3, 0, { v: 5 });
  // Ingen taklys rett over: leselampen er det som lyser her.
  for (let z = rz - 3; z <= rz + 3; z++) for (let x = rx - 3; x <= x1; x++) lamp(level, x, z, LIGHT.NONE);
}
