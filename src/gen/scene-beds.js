// Nivå 8 i Noclip, sengebutikken (brev 8: «I slept, I think. When I woke up, the light had moved … Someone had straightened my shoes»):
// en stengt etasje i et kjøpesenter, med rullegitteret nede foran nesten alle butikkene, en gårdsplass under glasskuppelen med en
// fontene, og én butikk som står åpen: en sengebutikk med rader av oppredde senger under lampene. Sola faller inn fra vinduene bak på
// én av dem. Den er sovet i, skoene står pent ved siden av, og vekkerklokka på nattbordet er sperretingen. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { SHOPFRONT } from '../core/shopfronts.js';
import { FINISH } from '../core/zones.js';
import { hall, put, fit, slab, lamp, windowRow } from './scene-kit.js';

// Små stengte glassbutikker langs gangen på nivå 8: [x0, x1, north, style] (bak speilende glassvindu og låst glassdør).
const GLASS_SHOPS = [
  [12, 16, true, 0], [24, 28, true, 3], [55, 59, true, 1], [67, 71, true, 2],
  [18, 22, false, 0],
];

export const BEDS = {
  SIZE: [84, 34], HEIGHT: 4.2,
  HALL: [12, 21], // z: gangen
  COURT: { x0: 36, x1: 47, z0: 8, z1: 25, ceil: 70, pool: [40, 15, 43, 18] }, // gårdsplassen med kuppelen og fontenen
  STORE: { x0: 52, x1: 73, z0: 23, z1: 32, door: [58, 65], ceil: 34 },
  SLEPT: [70, 30], // sengen som er sovet i
};

/** 8: gangen med rullegitrene, gårdsplassen og sengebutikken. */
export function bedsLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, HALL, COURT, STORE } = BEDS;
  const { level, x0, x1, z0, z1 } = hall('mall', SIZE, HEIGHT, name, margin);
  slab(level, x0, z0, x1, z1, TILE.WALL);
  slab(level, x0, HALL[0], x1, HALL[1], TILE.FLOOR);
  slab(level, COURT.x0, COURT.z0, COURT.x1, COURT.z1, TILE.FLOOR, 0, COURT.ceil);
  const [px0, pz0, px1, pz1] = COURT.pool;
  slab(level, px0, pz0, px1, pz1, TILE.WATER, 0, COURT.ceil);
  for (let z = pz0; z <= pz1; z++) for (let x = px0; x <= px1; x++) level.depths[z * level.w + x] = 5;
  // Små stengte butikker bak speilende glassvinduer og låst glassdør, vekslende med tette rullegitre.
  for (const [sx0, sx1, north, style] of GLASS_SHOPS) glassShop(level, sx0, sx1, north, style);
  let shop = 0;
  for (let x = x0 + 2; x + 1 <= x1 - 1; x += 4) {
    for (const [z, rot] of [[HALL[0], 0], [HALL[1], 2]]) {
      if (x + 1 >= COURT.x0 - 1 && x - 1 <= COURT.x1 + 1) continue;
      if (rot === 2 && x + 1 >= STORE.door[0] - 1 && x - 1 <= STORE.door[1] + 1) continue;
      if (GLASS_SHOPS.some(([sx0, sx1, north]) => north === (rot === 0) && x + 1 >= sx0 - 1 && x - 1 <= sx1 + 1)) continue;
      const state = shop % 5 === 3 ? 1 : shop % 7 === 5 ? 2 : 0;
      fit(level, 'shutter', x, z, rot, { v: shop % 8, state });
      shop++;
    }
  }
  store(level);
  court(level);
  // Lysene i gangen, og en svak heismusikk fra høyttalerne.
  for (let x = x0 + 2; x <= x1; x += 4) if (x < COURT.x0 || x > COURT.x1) lamp(level, x, Math.floor((HALL[0] + HALL[1]) / 2), x % 12 === 2 ? LIGHT.FLICKER : LIGHT.ON);
  level.soundSpots = [{ kind: 'mallmuzak', x: (COURT.x0 + COURT.x1) / 2, y: 3.5, z: HALL[0] + 1, level: 0.6 }];
  level.seamBand = [HALL[0] + 1, HALL[1]];
  level.spawn = { ...level.spawn, z: (HALL[0] + HALL[1] + 1) / 2 };
  return level;
}

/** Gårdsplassen: benker rundt fontenen under kuppelen, trær i krukker og en søppelkasse. */
function court(level) {
  const { x0, x1, z0, z1, pool } = BEDS.COURT;
  const [px0, pz0, px1, pz1] = pool;
  const mx = Math.floor((px0 + px1) / 2);
  fit(level, 'mallbench', mx, pz0 - 2, 0);
  fit(level, 'mallbench', mx + 1, pz1 + 2, 2);
  fit(level, 'mallbench', px0 - 2, pz0 + 2, 3);
  fit(level, 'mallbench', px1 + 2, pz0 + 1, 1);
  for (const [x, z] of [[x0 + 1, z0 + 2], [x1 - 1, z0 + 2], [x0 + 1, z1 - 2], [x1 - 1, z1 - 2]]) fit(level, 'pottedtree', x, z, 0);
  fit(level, 'trashcan', px1 + 3, pz1 + 3, 0);
  for (const [x, z] of [[x0 + 3, z0 + 4], [x1 - 3, z0 + 4], [x0 + 3, z1 - 4], [x1 - 3, z1 - 4]]) lamp(level, x, z);
}

/** Sengebutikken: sengene i to rader med nattbord og lamper, prisskilt ved fotenden, tepper, og sengen som er sovet i. */
function store(level) {
  const { STORE, SLEPT } = BEDS;
  const { x0, x1, z0, z1, door, ceil } = STORE;
  slab(level, x0, z0, x1, z1, TILE.FLOOR, 0, ceil);
  slab(level, x0, z0 - 1, x1, z0 - 1, TILE.WALL);
  slab(level, door[0], z0 - 1, door[1], z0 - 1, TILE.FLOOR, 0, ceil); // inngangen, uten gitter
  windowRow(level, level.h - 1, x0, x1, 3); // vinduene bak: ettermiddagssola på sengene
  for (const z of [z0 + 3, z1 - 2]) {
    for (let x = x0 + 2; x <= x1 - 2; x += 4) {
      const slept = x === SLEPT[0] && z === SLEPT[1];
      put(level, 'double_bed', x, z, 0);
      fit(level, 'nightstand', x - 1, z - 1, 0);
      fit(level, 'nightstand', x + 1, z - 1, 0);
      fit(level, slept || (x + z) % 3 === 0 ? 'tablelamplit' : 'tablelamp', x - 1, z - 1, 0);
      if (slept) {
        put(level, 'alarmclock', x + 1, z - 1, 0, { gateSpot: true });
        put(level, 'shoes', x + 1, z + 1, 2);
      } else {
        fit(level, 'bedsign', x, z + 2, 2, { v: x + z });
      }
    }
  }
  // Disken ved inngangen og en plante.
  fit(level, 'counter', x1, z0 + 1, 1);
  fit(level, 'register', x1, z0 + 1, 1);
  fit(level, 'pottedplant', door[1] + 1, z0, 0);
  for (let x = x0 + 4; x <= x1; x += 5) lamp(level, x, z0 + 5, x === SLEPT[0] ? LIGHT.NONE : LIGHT.ON);
}

/** En liten stengt butikk bak glassvindu og låst glassdør: svakt opplyst interiør med hyller, disk og utstilling. */
function glassShop(level, sx0, sx1, north, style) {
  const { HALL } = BEDS;
  const frontZ = north ? HALL[0] - 1 : HALL[1] + 1;
  const [rz0, rz1] = north ? [frontZ - 5, frontZ - 1] : [frontZ + 1, frontZ + 5];
  const backZ = north ? rz0 : rz1;
  const d = north ? -1 : 1; // innover i lokalet fra glassfronten
  const toHall = north ? 0 : 2;
  slab(level, sx0, rz0, sx1, rz1, TILE.FLOOR, 0, 34);
  for (let z = rz0; z <= rz1; z++) for (let x = sx0; x <= sx1; x++) level.finish[z * level.w + x] = FINISH.TILES;
  for (let x = sx0; x <= sx1; x++) level.meta[frontZ * level.w + x] = SHOPFRONT | (style << 2);
  // Veggreoler langs bakveggen, kassedisk på siden og utstillingsbord/esker innenfor glasset.
  for (let x = sx0 + 1; x <= sx1 - 1; x += 2) fit(level, x === sx0 + 1 ? 'pharmacyshelf' : 'wallshelf', x, backZ, toHall);
  if (fit(level, 'counter', sx1 - 1, frontZ + d * 2, 1)) fit(level, 'register', sx1 - 1, frontZ + d * 2, 1);
  fit(level, 'displaytable', sx0 + 1, frontZ + d * 2, toHall);
  fit(level, 'box', sx0 + 2, frontZ + d * 3, 0);
  if (style % 2 === 0) lamp(level, Math.floor((sx0 + sx1) / 2), backZ - d, LIGHT.ON);
}
