// Nivå 4 i Noclip, bilvasken (brev 4: krittpilen og S 41 – «I'm going the way the arrow points»): et parkeringshus i halvplan der
// pilene i gulvet er malt for biler og viser samme vei som krittet. Den nordre kjørebanen går opp en rampe til dekket i halv høyde,
// ned igjen og inn i en automatisk bilvask: børstene står stille, portalen henger over, det drypper, og veggene lyser blått. Ved siden
// av vasken er venterommet med stoler vendt mot glasset, og ute på plassen står betalingsautomaten (sperretingen) foran innkjøringen.
// Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { RAMP } from '../core/ramps.js';
import { hall, put, fit, slab, door, lamp } from './scene-kit.js';

export const CARWASH = {
  SIZE: [80, 30], HEIGHT: 3.0,
  DECK: 15, // dm: dekket i halv høyde
  A: [8, 29], R1: [30, 35], B: [36, 51], R2: [52, 57], C: [58, 71], // x: dekk A, rampene, dekk B, rampen ned, plassen ved vasken
  NORTH: [6, 11], SOUTH: [23, 28], SPINE: 17, // z: kjørebanene og søyleraden mellom feltene
  WASH: { x0: 62, x1: 71, z0: 6, z1: 11, CEIL: 36 },
  LED: 4, // blå (core/leds.js)
};

/** En rampe (core/ramps.js): trappeløp med glatt flate, dir = retningen oppover, fra `from` til `to` dm. */
function ramp(level, x0, z0, x1, z1, dir, from, to, ceil) {
  const n = dir === 1 || dir === 3 ? x1 - x0 + 1 : z1 - z0 + 1;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const k = dir === 1 ? x - x0 : dir === 3 ? x1 - x : dir === 2 ? z - z0 : z1 - z;
      const i = z * level.w + x;
      level.tiles[i] = TILE.STAIRS;
      level.meta[i] = dir | RAMP;
      level.floors[i] = Math.round(from + ((to - from) * (k + 1)) / n);
      level.ceilings[i] = ceil;
    }
  }
}

/** 4: parkeringshuset i halvplan, bilvasken, venterommet og betalingsautomaten. */
export function carwashLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, DECK, A, R1, B, R2, C, NORTH, SOUTH, SPINE, WASH, LED } = CARWASH;
  const { level, z0, z1 } = hall('garage', SIZE, HEIGHT, name, margin);
  const top = DECK + HEIGHT * 10;
  level.seamBand = [NORTH[0], NORTH[1] + 1]; // gangene inn og ut på den nordre kjørebanen: inn på dekk A, ut gjennom vasken
  // Dekk B i halv høyde, og over rampene et høyere tak.
  slab(level, B[0], z0, R2[1], z1, TILE.FLOOR, DECK, top);
  // Betongkjernen mellom rampene, og veggene langs dem.
  slab(level, R1[0], z0, R1[1], NORTH[0] - 1, TILE.WALL);
  slab(level, R1[0], NORTH[1] + 1, R1[1], SOUTH[0] - 1, TILE.WALL);
  slab(level, R2[0], z0, R2[1], NORTH[0] - 1, TILE.WALL);
  slab(level, R2[0], NORTH[1] + 1, R2[1], NORTH[1] + 1, TILE.WALL);
  ramp(level, R1[0], NORTH[0], R1[1], NORTH[1], 1, 0, DECK, top); // opp mot øst
  ramp(level, R1[0], SOUTH[0], R1[1], SOUTH[1], 1, 0, DECK, top); // samme helning, kjøres ned mot vest
  ramp(level, R2[0], NORTH[0], R2[1], NORTH[1], 3, 0, DECK, top); // ned mot øst
  // Søylene midt mellom feltene, på begge dekkene.
  for (let x = A[0] + 2; x <= B[1]; x += 5) if (level.tiles[SPINE * level.w + x] === TILE.FLOOR) level.tiles[SPINE * level.w + x] = TILE.PILLAR;
  washHall(level);
  plaza(level);
  bays(level);
  arrows(level);
  // Lysrørene: over kjørebanene og feltene, noen døde (fast mønster), og i vasken og rundt den.
  const k = (x, z) => ((x * 7 + z * 13) % 11 === 3 ? LIGHT.BROKEN : (x * 5 + z) % 17 === 4 ? LIGHT.FLICKER : LIGHT.ON);
  for (let x = A[0] + 2; x <= R2[1]; x += 4) {
    for (const z of [3, 9, 14, 20, 26]) if ([TILE.FLOOR, TILE.STAIRS].includes(level.tiles[z * level.w + x])) lamp(level, x, z, k(x, z));
  }
  for (let x = WASH.x0 + 1; x <= WASH.x1; x += 3) lamp(level, x, 8);
  for (let z = 15; z <= 27; z += 4) lamp(level, C[0] + 1, z);
  level.soundSpots = [{ kind: 'poolwater', x: (WASH.x0 + WASH.x1) / 2, y: 0.4, z: (WASH.z0 + WASH.z1 + 1) / 2, level: 0.7 }]; // det drypper og renner
  level.spawn = { ...level.spawn, z: (NORTH[0] + NORTH[1] + 1) / 2 };
  return level;
}

/** Vaskehallen: vegger med blå lysstriper, børstene, portalen, en bil halvveis inne, og skiltene over innkjøringen. */
function washHall(level) {
  const { WASH, LED } = CARWASH;
  const { x0, x1, z0, z1, CEIL } = WASH;
  slab(level, x0 - 1, 1, x1, z0 - 1, TILE.WALL); // nord for vasken: massivt
  slab(level, x0 - 1, z0 - 1, x1, z0 - 1, TILE.WALL);
  slab(level, x0 - 1, z1 + 1, x0 - 1, z1 + 6, TILE.WALL);
  slab(level, x0, z0, x1, z1, TILE.FLOOR, 0, CEIL);
  // Innkjøringen er fire ruter bred: veggstubber på hver side bærer skiltene.
  slab(level, x0 - 1, z0, x0 - 1, z0, TILE.WALL);
  slab(level, x0 - 1, z1, x0 - 1, z1, TILE.WALL);
  for (let x = x0 - 1; x <= x1; x++) level.leds[(z0 - 1) * level.w + x] = LED;
  put(level, 'washsign', x0 - 2, z0 - 2, 1, { v: 0 }); // på muren nord for innkjøringen og ved døren til venterommet
  put(level, 'washsign', x0 - 2, z1 + 2, 1, { v: 2 });
  put(level, 'washsign', x1 - 1, z0, 0, { v: 1 }); // inne ved utkjøringen, på nordveggen: STOP
  // Børstene parvis langs veggene, portalen mellom dem, og bilen som står og venter med nesa mot børstene.
  for (const [x, v] of [[x0 + 3, 0], [x0 + 6, 1]]) {
    put(level, 'washbrush', x, z0, 0, { v });
    put(level, 'washbrush', x, z1, 0, { v });
  }
  put(level, 'washarch', x0 + 5, Math.floor((z0 + z1) / 2), 1, { v: z1 - z0 + 1 });
  put(level, 'sedan', x0, z0 + 2, 3);
  put(level, 'boomgate', x1 - 1, z1, 0);
  put(level, 'mopbucket', x1, z0, 3);
  // Venterommet sør for vasken, med glassvegg mot den: stolene vender inn mot børstene.
  const [lz0, lz1] = [z1 + 1, z1 + 6];
  slab(level, x0, lz0, x1, lz0, TILE.FLOOR, 0, 21); // en bjelke over glasset
  slab(level, x0, lz1 + 1, x1, lz1 + 1, TILE.WALL);
  for (let x = x0 + 1; x <= x1; x += 3) put(level, 'glasswall', x, lz0, 0);
  door(level, x0 - 1, lz0 + 3, DOOR.OPEN);
  for (let x = x0 + 1; x <= x1 - 3; x += 1) if ((x - x0) % 4 !== 0) fit(level, 'foldingchair', x, lz0 + 2, 2);
  fit(level, 'soda', x1 - 1, lz1, 2);
  fit(level, 'counter', x1 - 3, lz1, 2);
  fit(level, 'coffeebrewer', x1 - 3, lz1, 2);
  fit(level, 'mug', x1 - 2, lz1, 2);
  fit(level, 'slimplant', x0, lz1, 0);
  fit(level, 'tvbench', x0 + 2, lz1, 2);
  fit(level, 'tv', x0 + 2, lz1, 2);
  fit(level, 'papers', x0 + 4, lz0 + 2, 0);
  lamp(level, x0 + 3, lz0 + 3);
  lamp(level, x0 + 7, lz0 + 3, LIGHT.FLICKER);
  lamp(level, x1 - 1, lz0 + 3);
}

/** Plassen foran vasken: betalingsautomaten ved innkjøringen og vaktbua i sørøst, med lampe, kasse og en kopp. */
function plaza(level) {
  const { C, WASH } = CARWASH;
  put(level, 'cardmachine', C[0] + 1, WASH.z0, 1, { gateSpot: true }); // E: betal for vasken, vendt mot den som kommer ned rampen
  put(level, 'floorarrow', C[0] + 1, WASH.z0 + 2, 3, { v: 1 });
  const [bx0, bz0, bx1, bz1] = [C[0] + 6, 20, C[0] + 10, 24];
  slab(level, bx0 - 1, bz0 - 1, bx1 + 1, bz1 + 1, TILE.WALL);
  slab(level, bx0, bz0, bx1, bz1, TILE.FLOOR);
  door(level, bx0 - 1, bz0 + 2, DOOR.AJAR);
  put(level, 'desk', bx0 + 2, bz0, 0);
  put(level, 'register', bx0 + 2, bz0, 0);
  put(level, 'desklamp', bx0 + 3, bz0, 0);
  fit(level, 'officechair', bx0 + 2, bz0 + 1, 2);
  fit(level, 'filecabinet', bx1, bz1, 2);
  fit(level, 'mug', bx0 + 1, bz0, 0);
  lamp(level, bx0 + 2, bz0 + 2);
  // Et par biler parkert på plassen, og en søppelkasse ved bua.
  fit(level, 'smallcar', C[0] + 3, 26, 3);
  fit(level, 'trashcan', bx0 - 2, bz1 + 2, 0);
}

/** Feltene: malte linjer (stallrow) langs veggene og søyleraden, og noen få biler; de fleste feltene er tomme. */
function bays(level) {
  const { A, B, SPINE } = CARWASH;
  for (const [x0, x1] of [A, B]) {
    const n = Math.floor((x1 - x0 - 1) / 2.5);
    const cx = Math.floor((x0 + x1) / 2);
    put(level, 'stallrow', cx, 3, 0, { v: n });
    put(level, 'stallrow', cx, SPINE - 3, 2, { v: n });
    put(level, 'stallrow', cx, SPINE + 3, 0, { v: n });
  }
  const cars = [['sedan', 12, 3, 2], ['coveredcar', 22, 14, 0], ['smallcar', 40, 3, 2], ['sedan', 47, 20, 2], ['coveredcar', 17, 20, 2]];
  for (const [id, x, z, rot] of cars) fit(level, id, x, z, rot);
}

/** Pilene i gulvet: østover på den nordre banen, vestover på den søndre, og ned mot vasken. */
function arrows(level) {
  const { A, R2, NORTH, SOUTH } = CARWASH;
  const [nz, sz] = [NORTH[0] + 2, SOUTH[0] + 2];
  for (let x = A[0] + 4; x <= R2[1] + 4; x += 7) {
    if (level.tiles[nz * level.w + x] !== TILE.STAIRS) put(level, 'floorarrow', x, nz, 3, { v: 0 });
  }
  for (let x = A[0] + 6; x <= CARWASH.B[1]; x += 7) if (level.tiles[sz * level.w + x] !== TILE.STAIRS) put(level, 'floorarrow', x, sz, 1, { v: 0 });
}
