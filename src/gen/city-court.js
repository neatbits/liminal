// Nivå 56 i Noclip, takbanen (brev 56: lyset gikk lenge, og en hånd banket i gulvet ved siden av): en ballbane på taket av en skole
// i betongbyen om kvelden – idrettsgulv, kurver i begge ender, benker, en ball som ligger igjen og fire lyskastere i hjørnene, med
// tårnene rundt og gatene langt nede. Man kommer opp gjennom et trapperom i vest og går ned gjennom det i øst. Byen rundt:
// world/flight-city.js (level.flight uten fly). Ren logikk.
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, put, each, towerUnder, KIT } from './city-kit.js';

export const COURT = Object.freeze({
  W: 96, H: 56,
  FLOOR: 20, // dm: taket og trapperommene, i høyde med gangene (gen/city-levels.js)
  ROOF: 52, // dm: taket i trapperommene
  WEST: [7, 16, 18, 34],
  EAST: [79, 16, 88, 34],
  DECK: [19, 6, 78, 46], // taket på skolen
  PITCH: [28, 13, 68, 39], // banen
  BAND: [22, 28],
});

const m = (dm) => dm / 10;

/** Skolen under taket, og tårnene rundt i alle retninger. */
function city(blocks) {
  const G = KIT.GROUND;
  blocks.push(towerUnder(COURT.DECK));
  blocks.push([16, G, -40, 44, 96, -8, 0], [52, G, -36, 84, 78, -10, 0], [12, G, 58, 40, 70, 88, 0], [50, G, 56, 86, 110, 90, 0]);
  return [[0, -6, 96, 54]];
}

/** 56: ballbanen på taket, om kvelden. */
export function courtLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, DECK, PITCH } = COURT;
  const level = airLevel('school', [W, H], m(ROOF), name); // skolen (gen/noclip-plan.js)
  level.variant = 'exam';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 5 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 5 });
  deck(level, DECK, FLOOR);
  for (const x of [WEST[2], EAST[0]]) opening(level, [x, 23, x, 27], FLOOR, ROOF);
  each(level, PITCH, (x, z, i) => { level.finish[i] = FINISH.COURT; });
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.12;
  level.bright = 1.1;
  level.scene = 'city-court'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = COURT.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (COURT.BAND[0] + COURT.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Banen: oppmerkingen, kurvene, tavla, benkene, dommerbordet og ballen; lyskasterne i hjørnene og takmaskineriet i nord. */
function furnish(level) {
  const { PITCH: [px0, pz0, px1, pz1], DECK: [dx0, dz0, dx1, dz1], WEST, EAST } = COURT;
  const [cx, cz] = [(px0 + px1) >> 1, (pz0 + pz1) >> 1];
  put(level, 'courtlines', cx, cz, 0);
  put(level, 'hoopstand', px0 + 1, cz, 3); // 3: vender mot øst (+x), mot banen
  put(level, 'hoopstand', px1 - 1, cz, 1);
  put(level, 'scoreboard', WEST[2] + 1, WEST[1] + 3, 3); // ryggen mot trapperommet
  for (let x = px0 + 4; x <= px1 - 4; x += 6) {
    put(level, 'indoorbench', x, pz0 - 2, 0);
    if (Math.abs(x - cx) > 3) put(level, 'indoorbench', x, pz1 + 2, 2);
  }
  put(level, 'table', cx, pz1 + 2, 0);
  put(level, 'clipboard', cx, pz1 + 2, 0);
  put(level, 'plasticchair', cx, pz1 + 3, 2);
  // Basketballene man kan plukke opp og kaste (view3d/ball-carry.js): én på midtsirkelen, én ved hver kurv.
  for (const [x, z] of [[cx, cz], [px0 + 6, cz + 2], [px1 - 6, cz - 2]]) put(level, 'basketball', x, z, 0);
  for (const [x, z] of [[cx - 4, cz + 5], [cx - 2, cz + 5], [cx, cz + 5]]) put(level, 'trafficcone', x, z, 0);
  for (const [x, z] of [[px0 - 3, pz0 - 3], [px1 + 3, pz0 - 3], [px0 - 3, pz1 + 3], [px1 + 3, pz1 + 3]]) put(level, 'lotlamp', x, z, 0);
  for (let x = dx0 + 6; x < dx1 - 4; x += 9) put(level, 'ventilator', x, dz0 + 1, 0);
  put(level, 'rooftop', dx0 + 4, dz1 - 4, 0, { v: 3 });
  put(level, 'trashcan', dx0 + 2, dz1 - 1, 0);
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    put(level, 'schoolclock', hx0 + 4, hz0 + 1, 0);
    put(level, 'schoolcabinet', hx1 - 1, hz1 - 2, 1);
    put(level, 'exitsign', hx0 + 6, hz0 + 1, 0);
  }
}
