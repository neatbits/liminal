// Nivå 79 i Noclip, gateplan i betongbyen: man går ut av lobbyen i bunnen av et tårn i skumringen og står
// helt nede på bakkenivå mellom 80–115 m høye, vindusløse betongsokler. En bred, tom aveny med fortau,
// slukkede brutalistiske betonglykter, pullerter, busskur, betongkasser med planter, et nedsunket torg med
// et mørkt speilbasseng og en monumental betongskulptur – og høyt over deg krysser en gangbro og tre
// himmelbroer mellom tårnene. Byen rundt (world/flight-city.js, ground = 0) reiser seg rett fra gata. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { OPEN } from '../core/sky-cells.js';
import { airLevel, room, opening, deck, each, put } from './city-kit.js';

export const STREET_LVL = Object.freeze({
  W: 112, H: 64,
  GROUND: 1.65, // m: gateplanet i byen rundt (rett under kjørebanen 1,7 m)
  FLOOR: 20, // dm (2,0 m): lobbyene og de øvre fortauene, i høyde med gangene (gen/city-levels.js)
  ROAD: 17, // dm (1,7 m): kjørebanen i avenyen (0,3 m fortauskant, gangbar begge veier)
  PLAZA: 18, // dm (1,8 m): det nedsunkne torget i midten
  ROOF: 74, // dm (7,4 m): høy brutalistisk lobby
  WEST: [7, 20, 18, 44], // lobbyen i tårn vest
  EAST: [93, 20, 104, 44], // lobbyen i tårn øst
  ARCADE_W: [19, 20, 23, 44], // overbygd betong-kolonnade foran tårn vest
  ARCADE_E: [88, 20, 92, 44], // overbygd betong-kolonnade foran tårn øst
  WALK_W: [24, 14, 34, 50], // bredt vestre fortau
  WALK_E: [77, 14, 87, 50], // bredt østre fortau
  PLAZA_RECT: [35, 16, 76, 48], // hovedtorg og aveny
  BASIN: [49, 27, 62, 37], // mørkt brutalistisk speilbasseng i midten av torget
  BAND: [28, 36],
});

const m = (dm) => dm / 10;

/** Overbygd brutalistisk kolonnade med tunge søyler og åpen front mot torget. */
function arcade(level, r, floor, ceil, frontX) {
  const [x0, z0, x1, z1] = r;
  each(level, r, (x, z, i) => {
    const endWall = z === z0 || z === z1;
    const col = x === frontX && !endWall && (z - z0) % 4 === 2;
    level.tiles[i] = endWall ? TILE.WALL : col ? TILE.PILLAR : TILE.FLOOR;
    level.floors[i] = floor;
    level.ceilings[i] = ceil;
    level.below[i] = 0;
    level.lights[i] = !endWall && !col && x === ((x0 + x1) >> 1) && (z - z0) % 6 === 3 ? LIGHT.ON : 0;
  });
}

/** Malte flater i torget: fortau, mørk asfaltstripe, speilbasseng og slitte gressfelt i betongkasser. */
function pavePlaza(level) {
  const { WALK_W, WALK_E, PLAZA_RECT, BASIN, FLOOR, PLAZA, ROAD } = STREET_LVL;
  deck(level, WALK_W, FLOOR);
  deck(level, WALK_E, FLOOR);
  deck(level, PLAZA_RECT, PLAZA);
  // Nedsunket kjørebane langs vest- og østsiden av midttorget (med lave fortauskanter man går rett over).
  for (const [x0, x1] of [[35, 42], [69, 76]]) {
    each(level, [x0, PLAZA_RECT[1], x1, PLAZA_RECT[3]], (x, z, i) => {
      level.floors[i] = ROAD;
      level.finish[i] = FINISH.COURT; // mørkere asfalt-/skifertone
    });
  }
  // Brede betongtrinn mellom fortau og torg langs nord- og sørsiden av torget (gangbar rute i midten).
  each(level, [43, 21, 68, 43], (x, z, i) => {
    level.finish[i] = FINISH.TILES; // store betongheller rundt speilbassenget
  });
  // Speilbassenget i midten av torget: grunt, mørkt, stille vann med lav betongkant rundt.
  const [bx0, bz0, bx1, bz1] = BASIN;
  each(level, [bx0, bz0, bx1, bz1], (x, z, i) => {
    const rim = x === bx0 || x === bx1 || z === bz0 || z === bz1;
    level.tiles[i] = rim ? TILE.FLOOR : TILE.WATER;
    level.floors[i] = rim ? PLAZA + 2 : PLAZA - 3;
    level.ceilings[i] = OPEN;
    level.below[i] = 0;
  });
  // To store betongkasser med slitt gress langs nord- og sørkanten av torget.
  for (const r of [[45, 17, 53, 19], [58, 17, 66, 19], [45, 45, 53, 47], [58, 45, 66, 47]]) {
    each(level, r, (x, z, i) => {
      level.floors[i] = PLAZA + 3;
      level.finish[i] = FINISH.LAWN;
    });
  }
}

/** Tårnene rett rundt gata, himmelbroene høyt oppe, fotgjengerbroen og slukkede betonglykter + pullerter. */
function architecture(blocks) {
  const { W, WEST, EAST, ARCADE_W, ARCADE_E, WALK_W, WALK_E, PLAZA_RECT, GROUND } = STREET_LVL;
  const roof = m(STREET_LVL.ROOF) + 0.4;
  // Tårnene rett over vestre og østre lobby (90–102 m rett til værs over deg!).
  blocks.push(
    [0, roof, WEST[1] - 0.2, ARCADE_W[2] + 1.2, 94, WEST[3] + 1.2, 0],
    [ARCADE_E[0] - 0.2, roof, EAST[1] - 0.2, W, 104, EAST[3] + 1.2, 0],
  );
  // Tunge betongskiver som rammer inn avenyen i nord og sør (80–115 m høye, med trinnvise tak).
  blocks.push(
    [12, GROUND, -24, 34, 88, 12, 0], [38, GROUND, -28, 62, 114, 13, 0], [66, GROUND, -22, 96, 96, 12, 0],
    [14, GROUND, 52, 36, 100, 86, 0], [40, GROUND, 51, 68, 118, 88, 0], [72, GROUND, 52, 98, 86, 84, 0],
  );
  // Monumental fotgjengerbro tvers over avenyen på 9,5 m høyde, på kraftige betongpilarer.
  blocks.push(
    [53, 9.5, 11, 58, 11.1, 53, 2],
    [53, 11.1, 11, 53.35, 12.2, 53, 2], [57.65, 11.1, 11, 58, 12.2, 53, 2], // brystninger
    [54.2, GROUND, 15, 56.8, 9.5, 16.4, 2], [54.2, GROUND, 47.6, 56.8, 9.5, 49, 2], // bropilarer
  );
  // Tre himmelbroer høyt oppe mellom tårnene i disen (25 m, 43 m og 61 m over deg).
  blocks.push(
    [22, 25, 11, 25.5, 27.8, 53, 2],
    [74, 43, 11, 78, 46.0, 53, 2],
    [45, 61, 11, 49.5, 64.2, 53, 2],
  );
  // Monumental brutalistisk betong-obelisk / skulptur ved østenden av speilbassenget.
  blocks.push(
    [64.4, 1.8, 30.8, 66.8, 2.6, 33.2, 2],
    [65.0, 2.6, 31.4, 66.2, 7.9, 32.6, 2],
    [64.6, 5.5, 31.7, 66.6, 6.2, 32.3, 2],
  );
  // Slukkede brutalistiske betonglykter langs begge fortauene (firkantet stolpe + flatt utkraget hode oppå).
  for (const [lx, dir] of [[33.4, 1], [77.6, -1]]) {
    for (let z = 18; z <= 46; z += 9) {
      blocks.push([lx - 0.14, 2.0, z - 0.14, lx + 0.14, 8.2, z + 0.14, 2]);
      const [hx0, hx1] = dir > 0 ? [lx - 0.14, lx + 1.8] : [lx - 1.8, lx + 0.14];
      blocks.push([hx0, 8.2, z - 0.2, hx1, 8.5, z + 0.2, 2]);
    }
  }
  // Lave betongpullerter langs fortauskanten ved avenyen (med god plass mellom).
  for (const bx of [34.2, 76.8]) {
    for (let z = 17; z <= 47; z += 5) {
      if (z >= 29 && z <= 35) continue; // bred gangpassasje i midten
      blocks.push([bx - 0.16, 2.0, z - 0.16, bx + 0.16, 2.85, z + 0.16, 2]);
    }
  }
  // Sokkelplate rett under hele plassen så det aldri blir glipper ned mot gateplanet.
  blocks.push([WALK_W[0] - 1, GROUND - 0.4, PLAZA_RECT[1] - 3, WALK_E[2] + 2, GROUND + 0.04, PLAZA_RECT[3] + 4, 2]);
}

/** Gatedetaljer: tomt busskur, benker, søppelkasser, planter, billettautomat under kolonnaden og lobbyer. */
function furnish(level) {
  const { WEST, EAST, WALK_W, WALK_E } = STREET_LVL;
  // Tomt busskur ved vestre fortau (ingen biler, ingen buss).
  put(level, 'busshelter', WALK_W[0] + 6, 22, 1);
  put(level, 'busshelter', WALK_E[0] + 4, 42, 3);
  // Benker, søppelkasser og planter rundt torget og langs fortauene.
  for (const [x, z, rot] of [
    [45, 24, 0], [65, 24, 0], [45, 40, 2], [65, 40, 2],
    [WALK_W[0] + 4, 38, 1], [WALK_E[0] + 6, 26, 3],
  ]) put(level, 'gardenbench', x, z, rot);
  for (const [x, z] of [[31, 25], [31, 39], [80, 25], [80, 39], [47, 25], [63, 39]]) {
    put(level, 'trashcan', x, z, 0);
  }
  // Planter i betongkassene og langs kolonnadene.
  for (const [x, z] of [
    [46, 18], [51, 18], [60, 18], [64, 18],
    [46, 46], [51, 46], [60, 46], [64, 46],
    [25, 22], [25, 42], [86, 22], [86, 42],
  ]) put(level, 'pottedplant', x, z, 0);
  // Stille billett-/kortautomat under vestre kolonnade.
  put(level, 'cardmachine', 20, 24, 1);
  put(level, 'indoorbench', 20, 40, 1);
  put(level, 'indoorbench', 91, 24, 3);
  // Lobbyene i tårn vest og øst: heiser, resepsjonspult, klokke, skilt (etasje 0 / G) og benker.
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    put(level, 'elevator', ((hx0 + hx1) >> 1) - 2, hz0 + 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) + 2, hz0 + 1, 0);
    put(level, 'desk', (hx0 + hx1) >> 1, hz1 - 3, 2);
    put(level, 'officechair', (hx0 + hx1) >> 1, hz1 - 2, 2);
    put(level, 'pottedplant', hx0 + 2, hz0 + 2, 0);
    put(level, 'pottedplant', hx1 - 2, hz1 - 2, 0);
  }
  put(level, 'floorsign', WEST[2] - 1, WEST[1] + 5, 3, { off: [0.47, 0], lift: 1.8, v: 0 });
  put(level, 'floorsign', EAST[0] + 1, EAST[1] + 5, 1, { off: [-0.47, 0], lift: 1.8, v: 0 });
}

/** 79: gateplan i betongbyen i skumringen. */
export function streetLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, ARCADE_W, ARCADE_E, WALK_W, WALK_E } = STREET_LVL;
  const level = airLevel('garage', [W, H], m(ROOF), name); // parkeringshus-temaet (gen/noclip-plan.js): betonggulv, natriumlys i lobbyene
  level.variant = 'sublevel';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  arcade(level, ARCADE_W, FLOOR, ROOF, ARCADE_W[2]);
  arcade(level, ARCADE_E, FLOOR, ROOF, ARCADE_E[0]);
  // Brede glassløse inngangsåpninger fra lobbyene ut i kolonnadene.
  opening(level, [WEST[2], 27, WEST[2], 37], FLOOR, ROOF - 10);
  opening(level, [EAST[0], 27, EAST[0], 37], FLOOR, ROOF - 10);
  pavePlaza(level);
  const blocks = [];
  architecture(blocks);
  furnish(level);
  level.fog = 0.16; // parkeringshusets tåke er tett (0,045): omtrent som betongsalene ute
  level.bright = 1.15;
  level.scene = 'city-street'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = STREET_LVL.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: STREET_LVL.GROUND,
    halls: [WEST, EAST],
    keep: [
      ARCADE_W, ARCADE_E, WALK_W, WALK_E, STREET_LVL.PLAZA_RECT,
      [10, -28, 98, 13], [12, 51, 98, 88],
    ],
    blocks,
  };
  level.spawn = { x: WEST[0] + 1.5, z: (STREET_LVL.BAND[0] + STREET_LVL.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}
