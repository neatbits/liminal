// Nivå 22 i Noclip, takparkeringsplassen i betongbyen (garage:sodium): et detaljert, åpent brutalistisk
// parkeringsdekke høyt oppe på toppen av en betongblokk i dagslys – med overbygde trappehus, vaktbod,
// hevet midtrabatt, hjulstoppere, slukkede betonglykter, takmaskineri, forlatte biler, en høy gangbro over
// kløften og 360-graders utsikt over betongtårnene og gatene langt der nede. Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/finishes.js';
import { airLevel, room, opening, deck, each, put, towerUnder, KIT } from './city-kit.js';

export const ROOFDECK = Object.freeze({
  W: 96, H: 58,
  FLOOR: 20, // dm (2,0 m): i høyde med gangene (gen/city-levels.js)
  ROOF: 54, // dm
  WEST: [7, 18, 17, 40], // trappehus / utgang i vest
  EAST: [78, 18, 88, 40], // trappehus / utgang i øst
  DECK: [18, 12, 77, 46], // det åpne parkeringsdekket
  ISLAND: [34, 27, 62, 31], // hevet betongrabatt midt på dekket
  BAND: [25, 33],
});

const m = (dm) => dm / 10;

function city(blocks) {
  const { DECK, WEST, EAST } = ROOFDECK;
  const roof = m(ROOFDECK.ROOF) + 0.4;
  // Tårnet under hele parkeringsdekket ned til gatene.
  blocks.push(towerUnder(DECK));
  // Maskinrom og ventilasjonskasser oppå vestre og østre trappehus.
  blocks.push(
    [WEST[0] + 2, roof, WEST[1] + 4, WEST[2] - 1, roof + 3.2, WEST[1] + 12, 5],
    [EAST[0] + 2, roof, EAST[3] - 12, EAST[2] - 1, roof + 3.4, EAST[3] - 4, 5],
  );
  // Lav, brutalistisk betongbrystning med åpne siktglugger langs nord- og sørkanten av taket.
  for (let x = DECK[0] + 1; x < DECK[2] - 1; x += 6) {
    blocks.push([x, 2.0, DECK[1] + 0.05, x + 4.2, 2.95, DECK[1] + 0.4, 2]);
    blocks.push([x, 2.0, DECK[3] + 0.6, x + 4.2, 2.95, DECK[3] + 0.95, 2]);
  }
  // Hjulstoppere i betong langs parkeringsrekkene i nord og sør.
  for (let x = DECK[0] + 5; x <= DECK[2] - 7; x += 5) {
    blocks.push([x, 2.0, DECK[1] + 2.1, x + 2.4, 2.22, DECK[1] + 2.4, 2]);
    blocks.push([x, 2.0, DECK[3] - 1.4, x + 2.4, 2.22, DECK[3] - 1.1, 2]);
  }
  // Slukkede brutalistiske betonglykter med dobbel arm langs midtrabatten.
  for (const lx of [38, 48, 58]) {
    blocks.push([lx - 0.14, 2.2, 29.36, lx + 0.14, 8.8, 29.64, 2]);
    blocks.push([lx - 0.18, 8.65, 27.6, lx + 0.18, 8.95, 31.4, 2]);
  }
  // Brutalistisk betongskjermtak over gangpassasjen ut fra vestre og østre trappehus.
  blocks.push(
    [WEST[2] + 0.5, 4.9, 25, WEST[2] + 5.5, 5.25, 34, 2],
    [EAST[0] - 4.5, 4.9, 25, EAST[0] + 0.5, 5.25, 34, 2],
  );
  for (const [x, z] of [[WEST[2] + 5.1, 25.3], [WEST[2] + 5.1, 33.7], [EAST[0] - 4.2, 25.3], [EAST[0] - 4.2, 33.7]]) {
    blocks.push([x - 0.14, 2.0, z - 0.14, x + 0.14, 4.9, z + 0.14, 2]);
  }
  // Omkringliggende høye blokker rett over kløften i nord og sør, pluss en himmelbro mellom to av dem.
  const near = [
    [22, KIT.GROUND, -22, 46, 56, 2, 0],
    [52, KIT.GROUND, -18, 76, 72, 4, 0],
    [24, KIT.GROUND, 54, 50, 64, 78, 0],
    [56, KIT.GROUND, 55, 82, 44, 76, 0],
  ];
  blocks.push(...near, [44, 26, -12, 54, 28.8, -8, 2], [48, 22, 62, 58, 24.8, 66, 2]);
  return near.map(([x0, , z0, x1, , z1]) => [x0, z0, x1, z1]);
}

function furnish(level) {
  const { WEST, EAST, DECK, ISLAND } = ROOFDECK;
  // Parkeringsbåser langs nord- og sørsiden av taket.
  for (let x = DECK[0] + 6; x <= DECK[2] - 8; x += 10) {
    put(level, 'stallrow', x, DECK[1] + 4, 0);
    put(level, 'stallrow', x, DECK[3] - 4, 2);
  }
  // Et par forlatte biler (tildekte og en eldre småbil), vaktbod/kasse og sperringer.
  put(level, 'coveredcar', DECK[0] + 11, DECK[1] + 5, 0);
  put(level, 'smallcar', DECK[0] + 33, DECK[1] + 5, 0);
  put(level, 'coveredcar', DECK[2] - 11, DECK[3] - 5, 2);
  put(level, 'counter', DECK[0] + 4, DECK[1] + 8, 1);
  put(level, 'officechair', DECK[0] + 3, DECK[1] + 8, 1);
  put(level, 'stanchion', DECK[0] + 8, DECK[1] + 10, 0);
  put(level, 'stanchion', DECK[2] - 8, DECK[3] - 10, 0);
  // Midtrabatten: benker, søppelkasser og vindblåste planter i krukker.
  put(level, 'gardenbench', ISLAND[0] + 5, ISLAND[1] + 1, 0);
  put(level, 'gardenbench', ISLAND[2] - 5, ISLAND[3] - 1, 2);
  put(level, 'pottedplant', ISLAND[0] + 1, ISLAND[1] + 2, 0);
  put(level, 'pottedplant', ISLAND[2] - 1, ISLAND[1] + 2, 0);
  put(level, 'trashcan', ISLAND[0] + 12, ISLAND[1] + 1, 0);
  put(level, 'trashcan', DECK[0] + 3, DECK[1] + 2, 0);
  put(level, 'trashcan', DECK[2] - 3, DECK[3] - 2, 0);
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    put(level, 'elevator', ((hx0 + hx1) >> 1) - 1, hz0 + 1, 0);
    put(level, 'elevator', ((hx0 + hx1) >> 1) + 2, hz0 + 1, 0);
    put(level, 'indoorbench', hx0 + 3, hz1 - 2, 0);
    put(level, 'pottedplant', hx0 + 2, hz0 + 2, 0);
  }
}

/** 22: åpen takparkeringsplass i betongbyen. */
export function roofdeckLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, DECK, ISLAND } = ROOFDECK;
  const level = airLevel('garage', [W, H], m(ROOF), name);
  level.variant = 'sodium';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 6 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 6 });
  level.lights[(WEST[1] + 10) * W + WEST[0] + 5] = LIGHT.FLICKER;
  opening(level, [WEST[2], 26, WEST[2], 32], FLOOR, ROOF - 8);
  opening(level, [EAST[0], 26, EAST[0], 32], FLOOR, ROOF - 8);
  deck(level, DECK, FLOOR);
  each(level, DECK, (x, z, i) => { level.finish[i] = FINISH.COURT; });
  // Hevet midtrabatt (0,2 m fortauskant) med betongheller.
  each(level, ISLAND, (x, z, i) => {
    level.floors[i] = FLOOR + 2;
    level.finish[i] = FINISH.TILES;
  });
  for (let x = DECK[0] + 14; x <= DECK[2] - 14; x += 18) {
    level.tiles[(DECK[1] + 9) * W + x] = TILE.PILLAR;
    level.tiles[(DECK[3] - 9) * W + x] = TILE.PILLAR;
  }
  const blocks = [];
  const near = city(blocks);
  furnish(level);
  level.fog = 0.16;
  level.bright = 1.15;
  level.scene = 'city-roofdeck';
  level.seamBand = ROOFDECK.BAND;
  level.flight = {
    floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND,
    halls: [WEST, EAST], keep: [DECK, ...near], blocks,
  };
  level.spawn = { x: WEST[0] + 1.5, z: (ROOFDECK.BAND[0] + ROOFDECK.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}
