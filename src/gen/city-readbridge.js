// Nivå 93 i Noclip, lesebroen (brev 93: «I'm coming. Don't lean yet»): en lesesal i en overbygd bro mellom to tårn i betongbyen,
// 60 m over gata. Hyllerader rygg mot rygg midt på broen, lesebord med grønne lamper langs de åpne sidene, og ved det siste bordet en
// stol som er trukket ut og en bok som ligger oppslått. I begge ender en lesesal inne i tårnet. Byen rundt: world/flight-city.js
// (level.flight uten fly). Ren logikk.
import { LIGHT } from '../core/level.js';
import { airLevel, room, opening, put, slabUnder, KIT } from './city-kit.js';

export const READ = Object.freeze({
  W: 112, H: 44,
  FLOOR: 20, // dm: salene og broen, i høyde med gangene (gen/city-levels.js)
  ROOF: 60, // dm: taket i salene
  LOW: 52, // dm: taket i broen
  WEST: [7, 10, 26, 34],
  EAST: [85, 10, 104, 34],
  BRIDGE: [27, 16, 84, 28], // innvendig 28–83 × 17–27, åpen mot nord og sør
  BAND: [19, 25],
});

const m = (dm) => dm / 10;

/** Tårnene broen går mellom (over og ved siden av salene), taket og bjelkene under broen, og byen bortover. */
function city(blocks) {
  const G = KIT.GROUND;
  const { WEST, EAST, BRIDGE, ROOF, LOW } = READ;
  const top = m(ROOF) + 0.5;
  blocks.push(
    [WEST[0] + 1.08, top, WEST[1], WEST[2] + 1, 96, WEST[3] + 1, 0], [0, G, -8, WEST[2] + 1, 96, WEST[1], 0], [0, G, WEST[3] + 1, WEST[2] + 1, 96, 52, 0],
    [EAST[0], top, EAST[1], EAST[2] - 0.08, 104, EAST[3] + 1, 0], [EAST[0], G, -8, 112, 104, EAST[1], 0], [EAST[0], G, EAST[3] + 1, 112, 104, 52, 0],
  );
  blocks.push(slabUnder(BRIDGE, 0.9), [BRIDGE[0], m(LOW) + 0.05, BRIDGE[1], BRIDGE[2] + 1, m(LOW) + 0.6, BRIDGE[3] + 1, 2]);
  for (let x = BRIDGE[0] + 4; x < BRIDGE[2]; x += 8) blocks.push([x, -1.8, BRIDGE[1], x + 0.5, -0.9, BRIDGE[3] + 1, 2]); // bjelkene under
  blocks.push([32, G, -40, 60, 70, -12, 0], [64, G, -36, 82, 88, -10, 0], [30, G, 56, 56, 60, 84, 0], [60, G, 58, 84, 76, 90, 0]);
  return [[26, -10, 86, 54]];
}

/** 93: lesesalen i broen, om natta. */
export function readbridgeLevel(rand, name) {
  const { W, H, FLOOR, ROOF, LOW, WEST, EAST, BRIDGE } = READ;
  const level = airLevel('library', [W, H], m(ROOF), name); // biblioteket (gen/noclip-plan.js)
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, BRIDGE, { floor: FLOOR, ceil: LOW, step: 6, open: 'NS' });
  for (const [a, b] of [[WEST[2], BRIDGE[0]], [BRIDGE[2], EAST[0]]]) opening(level, [a, BRIDGE[1] + 1, b, BRIDGE[3] - 1], FLOOR, LOW);
  // Midt på broen er lyset gått; ved det siste bordet står én lampe på.
  for (let x = 50; x <= 62; x++) for (let z = BRIDGE[1]; z <= BRIDGE[3]; z++) if (level.lights[z * W + x]) level.lights[z * W + x] = LIGHT.NONE;
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.16;
  level.bright = 1.05;
  level.scene = 'city-readbridge'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = READ.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (READ.BAND[0] + READ.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Hyllene rygg mot rygg langs midten, bordene med lamper langs kantene, og salene i endene. */
function furnish(level) {
  const { BRIDGE: [bx0, bz0, bx1, bz1], WEST, EAST } = READ;
  const mid = (bz0 + bz1) >> 1;
  for (let x = bx0 + 4; x <= bx1 - 4; x += 3) {
    if (Math.abs(x - 56) < 3) continue; // en åpning midt på
    put(level, 'librarybookcase', x, mid - 1, 2);
    put(level, 'librarybookcase', x, mid + 1, 0);
  }
  const last = bx1 - 6;
  for (let x = bx0 + 5; x <= last; x += 7) {
    for (const [z, rot] of [[bz0 + 2, 0], [bz1 - 2, 2]]) {
      put(level, 'librarytable', x, z, rot);
      put(level, 'bankerslamp', x, z, rot);
      put(level, 'librarychair', x - 1, z, 1);
      put(level, 'librarychair', x + 1, z, 3);
    }
  }
  put(level, 'openbook', last, bz1 - 2, 2);
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    for (let x = hx0 + 3; x < hx1 - 1; x += 3) put(level, 'librarybookcase', x, hz0 + 1, 0);
    for (let x = hx0 + 3; x < hx1 - 1; x += 3) put(level, 'librarybookcase', x, hz1 - 1, 2);
    put(level, 'librarytable', (hx0 + hx1) >> 1, hz0 + 6, 0);
    put(level, 'bankerslamp', (hx0 + hx1) >> 1, hz0 + 6, 0);
    put(level, 'libraryarmchair', hx0 + 3, hz1 - 4, 1);
    put(level, 'clock', ((hx0 + hx1) >> 1) + 2, hz0 + 1, 0);
  }
}
