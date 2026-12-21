// Nivå 77 i Noclip, gårdsrommet (brev 77: «I'll mark the good rooms»): en lekeplass nede på bakken inne i et kvartal i betongbyen,
// med tårnveggene rett opp på alle fire sider og bare en firkant av himmel langt der oppe. Lekestativet, trampolinene,
// benker, lykter og plantekasser langs kanten. Man kommer inn gjennom en port under blokka i vest og går ut i øst.
// Byen rundt: world/flight-city.js (level.flight uten fly, med gatene i bakkehøyde). Ren logikk.
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, put, each } from './city-kit.js';

export const YARD = Object.freeze({
  W: 96, H: 60,
  GROUND: 1.65, // m: gatene (og kvartalets bakke) rett under gårdsplassen
  FLOOR: 20, // dm: gårdsplassen og portene, i høyde med gangene (gen/city-levels.js)
  ROOF: 56, // dm: taket i portene
  WEST: [7, 22, 18, 37], // porten under blokka i vest
  EAST: [77, 22, 88, 37],
  YARD: [19, 10, 76, 49],
  BAND: [26, 33],
});

const m = (dm) => dm / 10;

/** Blokkene rundt gården (fasadene står i kanten av den) og over portene. */
function city(blocks) {
  const { GROUND: g, YARD: [x0, z0, x1, z1], WEST, EAST } = YARD;
  const top = m(YARD.ROOF) + 0.6;
  blocks.push(
    [-6, g, -30, 102, 76, z0, 0], // nord
    [-6, g, z1 + 1, 102, 82, 92, 0], // sør
    [-6, g, z0, x0, 68, WEST[1], 0], [-6, g, WEST[3] + 1, x0, 68, z1 + 1, 0], [-6, top, WEST[1], x0, 68, WEST[3] + 1, 0], // vest
    [x1 + 1, g, z0, 102, 72, EAST[1], 0], [x1 + 1, g, EAST[3] + 1, 102, 72, z1 + 1, 0], [x1 + 1, top, EAST[1], 102, 72, EAST[3] + 1, 0], // øst
  );
  return [[x0, z0, x1 + 1, z1 + 1]];
}

/** 77: gårdsrommet i kvartalet, om kvelden. */
export function courtyardLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, YARD: yard } = YARD;
  const level = airLevel('playroom', [W, H], m(ROOF), name); // lekerommet (gen/noclip-plan.js)
  level.variant = 'bounce';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 5 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 5 });
  deck(level, yard, FLOOR);
  for (const x of [WEST[2], EAST[0]]) opening(level, [x, 27, x, 32], FLOOR, ROOF);
  const [x0, z0, x1, z1] = yard;
  // Plantekasser langs fasadene (vernet står ytterst på dem), gress midt i og fliser rundt.
  each(level, yard, (x, z, i) => {
    const rim = x === x0 || x === x1 || z === z0 || z === z1;
    const middle = x > x0 + 12 && x < x1 - 12 && z > z0 + 8 && z < z1 - 8;
    level.floors[i] = rim ? FLOOR + 4 : FLOOR;
    level.finish[i] = rim || middle ? FINISH.LAWN : FINISH.TILES;
  });
  for (const x of [x0, x1]) for (let z = 27; z <= 32; z++) [level.floors[z * W + x], level.finish[z * W + x]] = [FLOOR, FINISH.TILES]; // portene inn
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.1;
  level.bright = 1.1;
  level.scene = 'city-courtyard'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = YARD.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: YARD.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (YARD.BAND[0] + YARD.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Lekestativet, trampolinene, benkene og lyktene rundt, klessnora, søppeldunker og en ball. */
function furnish(level) {
  const { YARD: [x0, z0, x1, z1], WEST, EAST } = YARD;
  const [cx, cz] = [(x0 + x1) >> 1, (z0 + z1) >> 1];
  put(level, 'playground', cx - 6, cz - 2, 0);
  put(level, 'trampoline', cx + 6, cz - 3, 0);
  put(level, 'trampoline', cx + 9, cz + 1, 0);
  for (const [dx, rot] of [[-8, 0], [8, 0]]) put(level, 'gardenbench', cx + dx, cz + 9, rot);
  for (const [dx, rot] of [[-8, 2], [8, 2]]) put(level, 'gardenbench', cx + dx, cz - 9, rot);
  for (const [x, z] of [[x0 + 6, z0 + 5], [x1 - 6, z0 + 5], [x0 + 6, z1 - 5], [x1 - 6, z1 - 5], [cx, z0 + 3], [cx, z1 - 3]]) put(level, 'gardenlamp', x, z, 0);
  for (let x = x0 + 4; x < x1 - 3; x += 8) put(level, 'pottedtree', x, z0 + 1, 0);
  put(level, 'clothesline', x1 - 8, z1 - 3, 0);
  for (const x of [x0 + 3, x1 - 3]) put(level, 'trashcan', x, z1 - 1, 0);
  put(level, 'playball', cx - 2, cz + 2, 0);
  put(level, 'softcube', cx - 10, cz + 3, 0);
  for (const [hx0, hz0, , hz1] of [WEST, EAST]) {
    put(level, 'mallbench', hx0 + 3, hz0 + 1, 0);
    put(level, 'pottedplant', hx0 + 1, hz1 - 1, 0);
  }
}
