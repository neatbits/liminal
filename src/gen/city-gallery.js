// Nivå 43 i Noclip, balkongen rundt tårnet (brev 43): man kommer ut av en sal høyt oppe i betongbyen, om dagen, og går langs en
// smal balkong utenpå et tårn – rundt hjørnet og ned langs østsiden over en dyp kløft, og bort til tårnet på den andre siden.
// Midt på østsiden står den utvendige heisen stille ved balkongen: man går gjennom kabinen (åpen ut mot kløften, skinnene og
// vaierne opp langs fasaden). Over kløften henger en fasadegondol for vindusvaskerne, forlatt. Byen: world/flight-city.js
// (level.flight uten fly). Ren logikk.
import { LIGHT } from '../core/level.js';
import { airLevel, room, opening, deck, put, slabUnder, KIT } from './city-kit.js';

export const GALLERY = Object.freeze({
  W: 128, H: 64,
  FLOOR: 20, // dm: salene og balkongen, i høyde med gangene (gen/city-levels.js)
  ROOF: 60, // dm: taket i salene
  WEST: [7, 10, 22, 40], // salen i vest (x0 = gangens ende), utgang i øst ved G1
  EAST: [105, 24, 120, 54],
  G1: [23, 15, 63, 17], // langs nordsiden av tårn A
  G2: [61, 18, 63, 41], // ned langs østsiden, over kløften
  G3: [61, 42, 104, 44], // bort til salen i øst, langs nordsiden av tårn C
  CORNER: [61, 11, 67, 17], // hjørnet: en bredere plass med benker
  CAB: [60, 27, 64, 31], // den utvendige heisen (vegger rundt, innvendig 61–63 × 28–30)
  CAB_CEIL: 46,
  BAND: [26, 38],
});

const m = (dm) => dm / 10;

/** Tårnene langs balkongen, kløften og bjelkene under balkongen (byens bokser). */
function city(blocks) {
  const { G1, G2, G3, CORNER } = GALLERY;
  // A: tårnet balkongen går rundt (1 m luft mellom balkongen og fasaden). B: over kløften i øst. C: langs G3.
  const A = [24, KIT.GROUND, 19, 60, 58, 41, 0];
  const B = [70, KIT.GROUND, -12, 98, 50, 35, 0];
  const C = [66, KIT.GROUND, 46, 104, 44, 80, 0];
  blocks.push(A, B, C);
  for (const r of [[G1[0], G1[1], CORNER[0] - 1, G1[3]], G2, G3, CORNER]) blocks.push(slabUnder(r));
  // Konsoller under balkongen, inn i fasaden.
  for (let x = G1[0] + 3; x < G1[2] - 1; x += 6) blocks.push([x, -1.1, G1[1], x + 0.3, -0.4, 19, 2]);
  for (let z = G2[1] + 2; z < G2[3]; z += 6) blocks.push([60, -1.1, z, G2[2] + 1, -0.4, z + 0.3, 2]);
  for (let x = G3[0] + 5; x < G3[2]; x += 6) blocks.push([x, -1.1, G3[1], x + 0.3, -0.4, 46, 2]);
  return [A, B, C];
}

/** Heisen utenpå tårn A: taket, maskinen, vaierne og skinnene opp langs fasaden. Gondolen henger på B. */
function machinery(blocks) {
  const [x0, z0, x1, z1] = GALLERY.CAB;
  // Kabinens yttervegger går opp til skyTop (ROOF = 6 m): legg takplaten oppå gesimsen så den ikke z-fighter med
  // kabintaket (4,6 m) eller ytterveggene.
  const top = m(GALLERY.ROOF) + 0.05;
  blocks.push([x0 - 0.12, top, z0 - 0.12, x1 + 1.12, top + 0.35, z1 + 1.12, 2], [x0 + 0.6, top + 0.35, z0 + 1, x1 + 0.4, top + 1.1, z1, 2]);
  for (const z of [z0 + 1.6, z1 - 0.6]) blocks.push([x0 + 1.3, top + 1.1, z, x0 + 1.42, 58, z + 0.12, 2]); // vaierne
  for (const z of [z0 - 0.4, z1 + 1.1]) blocks.push([59.55, KIT.GROUND, z, 59.95, 58, z + 0.3, 1]); // skinnene
  // Gondolen: en plattform med rekkverk som henger i to vaiere fra taket på B, 4 m under balkongen.
  const [gx0, gx1, gz, gy] = [78, 88, 35.15, -2];
  blocks.push([gx0, gy, gz, gx1, gy + 0.25, gz + 1.3, 2], [gx0, gy + 1.0, gz + 1.2, gx1, gy + 1.1, gz + 1.3, 2]);
  for (const x of [gx0, gx1 - 0.1]) blocks.push([x, gy + 0.25, gz + 1.2, x + 0.1, gy + 1.0, gz + 1.3, 2]);
  for (const x of [gx0 + 0.8, gx1 - 0.9]) {
    blocks.push([x, gy + 0.25, gz + 0.6, x + 0.08, 50, gz + 0.68, 2]); // vaierne helt ned til platået
    blocks.push([x - 0.12, gy + 0.25, gz + 0.46, x + 0.2, gy + 0.62, gz + 0.82, 2]); // vinsjfeste på platået
  }
  blocks.push([gx0 - 1, 50, 33, gx1 + 1, 50.6, 36.6, 2]); // armen på taket
}

/** 43: balkongen rundt tårnet om dagen. */
export function galleryLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, G1, G2, G3, CORNER, CAB, CAB_CEIL } = GALLERY;
  const level = airLevel('garage', [W, H], m(ROOF), name); // parkeringshus-temaet (gen/noclip-plan.js): betonggulv, natriumlys i salene
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  opening(level, [WEST[2], G1[1], WEST[2], G1[3]], FLOOR, ROOF);
  opening(level, [EAST[0], G3[1], EAST[0], G3[3]], FLOOR, ROOF);
  for (const r of [G1, CORNER, G2, G3]) deck(level, r, FLOOR);
  // Heiskabinen står i balkongen: man går inn i nord og ut i sør, og siden mot kløften er åpen (rekkverk, en stolpe).
  room(level, CAB, { floor: FLOOR, ceil: CAB_CEIL, step: 0, open: 'E' });
  opening(level, [CAB[0] + 1, CAB[1], CAB[2] - 1, CAB[1]], FLOOR, CAB_CEIL);
  opening(level, [CAB[0] + 1, CAB[3], CAB[2] - 1, CAB[3]], FLOOR, CAB_CEIL);
  level.lights[(CAB[1] + 2) * W + CAB[0] + 2] = LIGHT.FLICKER; // lyset i kabinen blafrer
  const blocks = [];
  const towers = city(blocks);
  machinery(blocks);
  furnish(level);
  level.fog = 0.16; // parkeringshusets tåke er tett (0,045): omtrent som betongsalene ute
  level.bright = 1.1;
  level.scene = 'city-gallery'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = GALLERY.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks,
    keep: [G1, G2, G3, CORNER, CAB, ...towers.map(([x0, , z0, x1, , z1]) => [x0, z0, x1, z1])],
  };
  level.spawn = { x: WEST[0] + 1.5, z: (GALLERY.BAND[0] + GALLERY.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Benkene på hjørnet, lyktene langs balkongen, et skilt i kabinen og salene. */
function furnish(level) {
  const { G1, G3, CORNER, CAB } = GALLERY;
  for (let x = G1[0] + 5; x < CORNER[0] - 1; x += 10) put(level, 'snowlamp', x, G1[1], 0);
  for (let x = G3[0] + 8; x < G3[2] - 2; x += 10) put(level, 'snowlamp', x, G3[1], 0);
  put(level, 'gardenbench', CORNER[0] + 2, CORNER[1], 2);
  put(level, 'gardenbench', CORNER[2], CORNER[1] + 3, 1);
  put(level, 'pottedplant', CORNER[2], CORNER[1], 0);
  put(level, 'trashcan', CORNER[0], CORNER[1], 0);
  put(level, 'floorsign', CAB[0] + 1, CAB[1] + 2, 1, { off: [-0.47, 0], lift: 1.55, v: 43 }); // heisen står i 43. etasje
  for (const [hx0, hz0, hx1, hz1] of [GALLERY.WEST, GALLERY.EAST]) {
    put(level, 'gardenbench', hx0 + 3, hz1 - 1, 0);
    put(level, 'pottedplant', hx0 + 1, hz0 + 1, 0);
    put(level, 'pottedplant', hx1 - 1, hz1 - 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) - 2, hz0 + 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) + 2, hz0 + 1, 0);
  }
}
