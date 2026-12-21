// Nivå 88 i Noclip, gangbroen (brev 88: kanten): man kommer ut av et tårn høyt oppe i betongbyen og går over en lang, smal gangbro
// til tårnet på den andre siden, om natta. Lyktene langs broen er det eneste lyset ute; rundt står tårnene med noen tente vinduer,
// røde varsellys blinker på takene, og langt nede går gatene med lysene sine. Midt på broen er en bredere plass under et tak, med
// benker vendt mot byen og en kontorstol som står og ser ut. To gangbroer til krysser lufta under og over. Byen: world/flight-city.js
// (level.flight uten fly), døgnet gir natta (gen/noclip-sky.js). Ren logikk.
import { airLevel, room, opening, deck, put, slabUnder, KIT } from './city-kit.js';

export const BRIDGE = Object.freeze({
  W: 128, H: 64,
  FLOOR: 20, // dm: gulvet i salene og på broen, i høyde med gangene (gen/city-levels.js)
  ROOF: 60, // dm: taket i salene
  WEST: [7, 18, 26, 42], // salen i vest (x0 = gangens ende)
  EAST: [101, 18, 120, 42],
  DECK: [27, 29, 100, 31], // broen
  REST: [58, 24, 69, 36], // plassen midt på
  BAND: [26, 34],
});

const m = (dm) => dm / 10;

/** Bjelkene under broen, tverrbjelker, og taket over plassen på stolper (byens bokser, kind 2). */
function structure(blocks) {
  const [x0, z0, x1, z1] = BRIDGE.DECK;
  const [rx0, rz0, rx1, rz1] = BRIDGE.REST;
  blocks.push(slabUnder([x0, z0, rx0 - 1, z1]), slabUnder([rx1 + 1, z0, x1, z1]), slabUnder(BRIDGE.REST));
  for (const z of [z0, z1 + 0.8]) blocks.push([x0, -1.5, z, x1 + 1, -0.4, z + 0.2, 2]); // to bjelker langs
  for (let x = x0 + 3; x < x1; x += 6) blocks.push([x, -1.1, z0 + 0.2, x + 0.3, -0.45, z1 + 0.8, 2]);
  for (const z of [rz0 + 0.8, rz1 + 0.2]) blocks.push([rx0, -2.4, z, rx1 + 1, -0.4, z + 0.3, 2]); // plassen er tyngre
  // Taket over plassen: en tynn plate på fire stolper.
  const top = m(BRIDGE.FLOOR) + 3.4;
  blocks.push([rx0 + 1, top, rz0 + 2, rx1, top + 0.25, rz1 - 1, 2]);
  for (const [x, z] of [[rx0 + 1.2, rz0 + 2.2], [rx1 - 0.4, rz0 + 2.2], [rx0 + 1.2, rz1 - 1.4], [rx1 - 0.4, rz1 - 1.4]]) {
    blocks.push([x, m(BRIDGE.FLOOR), z, x + 0.18, top, z + 0.18, 2]);
  }
}

/** Tårnene: salene er en etasje høyt oppe i hvert sitt tårn, og høye tårn står tett på begge sider av broen. */
function towers(blocks) {
  const roof = m(BRIDGE.ROOF) + 0.5;
  const [[wx0, wz0, wx1, wz1], [ex0, ez0, , ez1]] = [BRIDGE.WEST, BRIDGE.EAST];
  blocks.push([0, roof, wz0 - 0.2, wx1 + 1.2, 46, wz1 + 1.2, 0], [ex0 - 0.2, roof, ez0 - 0.2, BRIDGE.W, 52, ez1 + 1.2, 0]);
  // Kløften: skiver nord og sør for broen, mange titalls meter høye, og to lavere foran dem.
  blocks.push(
    [36, KIT.GROUND, -14, 52, 64, 12, 0], [70, KIT.GROUND, -20, 86, 38, 10, 0], [90, KIT.GROUND, 2, 99, 22, 12, 0],
    [40, KIT.GROUND, 50, 54, 28, 70, 0], [76, KIT.GROUND, 46, 94, 70, 66, 0], [56, KIT.GROUND, 52, 70, -6, 60, 0],
  );
  // To gangbroer til: én under broen på tvers, én høyt over.
  blocks.push([46, -21, 10, 49, -18.6, 52, 2], [84, 24, 8, 87, 26.4, 48, 2]);
}

/** 88: gangbroen mellom to tårn om natta. */
export function bridgeLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, DECK, REST } = BRIDGE;
  const level = airLevel('concrete', [W, H], m(ROOF), name);
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6, open: 'S' });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6, open: 'N' });
  // Åpningene ut til broen, i veggene mot hverandre.
  opening(level, [WEST[2], DECK[1], WEST[2], DECK[3]], FLOOR, ROOF);
  opening(level, [EAST[0], DECK[1], EAST[0], DECK[3]], FLOOR, ROOF);
  deck(level, DECK, FLOOR);
  deck(level, REST, FLOOR);
  const blocks = [];
  structure(blocks);
  towers(blocks);
  furnish(level);
  level.fog = 0.5;
  level.bright = 1.15;
  level.scene = 'city-bridge'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = BRIDGE.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND,
    halls: [WEST, EAST], keep: [DECK, REST], blocks,
  };
  level.spawn = { x: WEST[0] + 1.5, z: (BRIDGE.BAND[0] + BRIDGE.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Lyktene langs broen, plassen midt på, og salene (benker, en heis som står, et skilt). */
function furnish(level) {
  const [x0, z0, x1, z1] = BRIDGE.DECK;
  const [rx0, rz0, rx1, rz1] = BRIDGE.REST;
  for (let x = x0 + 4, k = 0; x <= x1 - 2; x += 9, k++) {
    if (x >= rx0 - 1 && x <= rx1 + 1) continue;
    put(level, 'snowlamp', x, k % 2 ? z0 : z1, k % 2 ? 0 : 2);
  }
  for (const [x, z] of [[rx0, rz0], [rx1, rz0], [rx0, rz1], [rx1, rz1]]) put(level, 'snowlamp', x, z, 0);
  put(level, 'gardenbench', rx0 + 3, rz1 - 1, 0);
  put(level, 'gardenbench', rx1 - 3, rz1 - 1, 0);
  put(level, 'gardenbench', (rx0 + rx1) >> 1, rz0 + 1, 2);
  put(level, 'trashcan', rx0 + 1, rz1 - 1, 0);
  put(level, 'officechair', rx1 - 1, (rz0 + rz1) >> 1, 1); // en kontorstol som står og ser ut over byen
  put(level, 'pottedplant', rx0 + 1, rz0 + 1, 0);
  for (const [hx0, hz0, hx1, hz1] of [BRIDGE.WEST, BRIDGE.EAST]) {
    put(level, 'gardenbench', hx0 + 3, hz0 + 1, 2);
    put(level, 'gardenbench', hx1 - 3, hz0 + 1, 2);
    put(level, 'pottedplant', hx0 + 1, hz0 + 1, 0);
    put(level, 'pottedplant', hx1 - 1, hz1 - 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) - 2, hz0 + 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) + 2, hz0 + 1, 0);
  }
}
