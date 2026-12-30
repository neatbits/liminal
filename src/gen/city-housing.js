// Nivå 33 i Noclip, boligkorridoren (brev 33: «The Surveyor is ahead of me. Or behind»): den innvendige gata i en enorm betongblokk
// i byen. Et lavt, fuktig teppe mellom hundre like leilighetsdører, lys som summer, og midt på en heislobby som er åpen ut mot byen
// på begge sider. Én dør står på gløtt: en leilighet med lampa på, sko ved døra og en balkong ut mot tårnene, og ingen der.
// Byen rundt: world/flight-city.js (level.flight uten fly); blokka selv er byens bokser over og under korridoren. Ren logikk.
import { LIGHT, TILE } from '../core/level.js';
import { DOOR, setDoor } from '../core/doors.js';
import { airLevel, room, opening, deck, put, slabUnder, towerUnder, KIT } from './city-kit.js';

export const HOUSING = Object.freeze({
  W: 96, H: 44,
  FLOOR: 20, // dm: hele etasjen, i høyde med gangene (gen/city-levels.js)
  ROOF: 52, // dm: lobbyene i endene (3,2 m over gulvet)
  LOW: 46, // dm: den lave korridoren og leiligheten (2,6 m)
  WEST: [7, 15, 16, 27],
  EAST: [79, 15, 88, 27],
  CORRIDOR: [16, 18, 79, 23], // innvendig 17–78 × 19–22
  LOBBY: [44, 10, 52, 33], // heislobbyen, åpen mot nord og sør
  FLAT: [27, 23, 37, 32], // leiligheten (døra i (32, 23)), åpen mot balkongen i sør
  BALCONY: [28, 33, 36, 34],
  FOOT: [7, 10, 88, 33], // blokka (balkongen er en loggia under etasjen over)
  BAND: [18, 24],
});

const m = (dm) => dm / 10;

/** Blokka over og under etasjen, fasadefyll i hele etasjehøyden rundt korridor/leilighet/lobby, og naboblokkene i nord og sør. */
function city(blocks) {
  const { FOOT, ROOF, LOW, WEST, EAST, CORRIDOR, LOBBY, FLAT, BALCONY } = HOUSING;
  const G = KIT.GROUND;
  const top = m(ROOF) + 0.62;
  const low = m(LOW);
  blocks.push(towerUnder(FOOT), slabUnder(BALCONY), [FOOT[0] + 1.08, top, FOOT[1], FOOT[2] - 0.08, 78, FOOT[3] + 1, 0]);
  // Tett etasjekroppen (y = −0,05..top, kind 1: med vinduer, alle 6 sider lukket) i alle deler av FOOT utenfor rommene,
  // så man fra balkongen og heislobbyen ser en hel betongfasade og aldri inn i et hult tårn eller grønn innervegg.
  const b0 = -0.05;
  blocks.push(
    // Nordsiden (z 10..18)
    [FOOT[0], b0, FOOT[1], WEST[2] + 1, top, WEST[1], 1],
    [WEST[2] + 1, b0, FOOT[1], LOBBY[0], top, CORRIDOR[1], 1],
    [LOBBY[2] + 1, b0, FOOT[1], EAST[0], top, CORRIDOR[1], 1],
    [EAST[0], b0, FOOT[1], FOOT[2] + 1, top, EAST[1], 1],
    // Sørsiden (z 24..34) og loggia-vanger på begge sider av balkongen
    [FOOT[0], b0, WEST[3] + 1, WEST[2] + 1, top, FOOT[3] + 1, 1],
    [WEST[2] + 1, b0, CORRIDOR[3] + 1, FLAT[0], top, FOOT[3] + 1, 1],
    [FLAT[0], b0, FLAT[3] + 1, BALCONY[0], top, FOOT[3] + 1, 1],
    [BALCONY[2] + 1, b0, FLAT[3] + 1, FLAT[2] + 1, top, FOOT[3] + 1, 1],
    [FLAT[2] + 1, b0, CORRIDOR[3] + 1, LOBBY[0], top, FOOT[3] + 1, 1],
    [LOBBY[2] + 1, b0, CORRIDOR[3] + 1, EAST[0], top, FOOT[3] + 1, 1],
    [EAST[0], b0, EAST[3] + 1, FOOT[2] + 1, top, FOOT[3] + 1, 1],
    // Tett glippen (y = LOW..top) over balkongåpningen (mellom loggia-vangene) og begge endene av heislobbyen.
    [BALCONY[0], low, FLAT[3], BALCONY[2] + 1, top, FOOT[3] + 1, 2],
    [LOBBY[0], low, FOOT[1], LOBBY[2] + 1, top, FOOT[1] + 1, 2],
    [LOBBY[0], low, FOOT[3], LOBBY[2] + 1, top, FOOT[3] + 1, 2],
  );
  blocks.push([4, G, -34, 92, 84, -8, 0], [2, G, 52, 46, 70, 80, 0], [50, G, 50, 94, 92, 82, 0]);
  return [[0, -6, 96, 50]];
}

/** 33: korridoren i blokka, om kvelden. */
export function housingLevel(rand, name) {
  const { W, H, FLOOR, ROOF, LOW, WEST, EAST, CORRIDOR, LOBBY, FLAT, BALCONY } = HOUSING;
  const level = airLevel('backrooms', [W, H], m(ROOF), name); // det fuktige teppet og de gule veggene (gen/noclip-plan.js)
  level.variant = 'damp';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 5 });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 5 });
  room(level, CORRIDOR, { floor: FLOOR, ceil: LOW, step: 6 });
  for (const x of [CORRIDOR[0], CORRIDOR[2]]) opening(level, [x, CORRIDOR[1] + 1, x, CORRIDOR[3] - 1], FLOOR, LOW);
  room(level, LOBBY, { floor: FLOOR, ceil: LOW, step: 4, open: 'NS' });
  for (const x of [LOBBY[0], LOBBY[2]]) opening(level, [x, CORRIDOR[1] + 1, x, CORRIDOR[3] - 1], FLOOR, LOW);
  room(level, FLAT, { floor: FLOOR, ceil: LOW, step: 0, open: 'S' });
  const door = [32, FLAT[1]];
  level.tiles[door[1] * W + door[0]] = TILE.DOOR;
  setDoor(level, door[0], door[1], DOOR.AJAR);
  deck(level, BALCONY, FLOOR);
  // Lyset i korridoren: et par som blafrer, ett som er gått; i leiligheten bare lampa.
  for (const [x, z, l] of [[29, 21, LIGHT.FLICKER], [59, 21, LIGHT.NONE], [71, 21, LIGHT.FLICKER]]) {
    if (level.lights[z * W + x]) level.lights[z * W + x] = l;
  }
  level.lights[(FLAT[1] + 3) * W + FLAT[0] + 3] = LIGHT.ON;
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.16;
  level.bright = 1.05;
  level.scene = 'city-housing'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = HOUSING.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (HOUSING.BAND[0] + HOUSING.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Dørene langs korridoren (på veggen), sko og poser utenfor noen av dem, heisene, og leiligheten med lampa. */
function furnish(level) {
  const { CORRIDOR, LOBBY, FLAT, BALCONY, WEST, EAST } = HOUSING;
  const [, z0, , z1] = CORRIDOR;
  for (let x = CORRIDOR[0] + 3, k = 0; x < CORRIDOR[2] - 1; x += 4, k++) {
    if (x >= LOBBY[0] - 1 && x <= LOBBY[2] + 1) continue;
    put(level, 'walldoor', x, z0 + 1, 0);
    if (x < FLAT[0] - 1 || x > FLAT[2] + 1) put(level, 'walldoor', x, z1 - 1, 2);
    if (k % 5 === 1) put(level, 'shoes', x + 1, z0 + 1, 0);
    if (k % 7 === 3) put(level, 'garbagebag', x + 1, z1 - 1, 0);
  }
  put(level, 'chalklow', 33, z1 - 1, 2, { v: 1 }); // Surveyorens merke ved døra som står på gløtt
  put(level, 'pottedplant', CORRIDOR[0] + 1, z0 + 1, 0);
  // Heislobbyen: fire heiser på tvers, en benk og en plante ved hvert vindu.
  for (const x of [LOBBY[0] + 1, LOBBY[2] - 1]) {
    put(level, 'elevator', x, LOBBY[1] + 4, x === LOBBY[0] + 1 ? 3 : 1); // 3: ryggen mot veggen i vest
    put(level, 'elevator', x, LOBBY[3] - 4, x === LOBBY[0] + 1 ? 3 : 1);
  }
  put(level, 'indoorbench', (LOBBY[0] + LOBBY[2]) >> 1, LOBBY[1] + 2, 0);
  put(level, 'pottedplant', LOBBY[0] + 2, LOBBY[3] - 1, 0);
  // Leiligheten: skoene innenfor døra, sofaen mot TV-en, lampa på, kjøkkenbenken, og ute en stol og klesstativet.
  const [fx0, fz0, fx1, fz1] = FLAT;
  put(level, 'shoes', 33, fz0 + 1, 0);
  put(level, 'sofa', fx0 + 4, fz0 + 6, 2);
  put(level, 'tvbench', fx0 + 4, fz0 + 2, 0);
  put(level, 'tv', fx0 + 4, fz0 + 2, 0);
  put(level, 'sidetable', fx0 + 2, fz0 + 6, 0);
  put(level, 'homelamp', fx0 + 2, fz0 + 6, 0);
  put(level, 'counter', fx1 - 1, fz0 + 3, 3);
  put(level, 'fridge', fx1 - 1, fz0 + 5, 3);
  put(level, 'pottedplant', fx1 - 1, fz1 - 1, 0);
  put(level, 'rug', fx0 + 4, fz0 + 4, 0); // til slutt: teppet under resten
  put(level, 'deckchair', BALCONY[0] + 2, BALCONY[1], 2);
  put(level, 'clothesline', BALCONY[2] - 2, BALCONY[1], 0);
  for (const [hx0, hz0, hx1, hz1] of [WEST, EAST]) {
    put(level, 'mallbench', hx0 + 3, hz1 - 1, 0);
    put(level, 'pottedplant', hx1 - 1, hz0 + 1, 0);
    put(level, 'exitsign', hx0 + 4, hz0 + 1, 0);
  }
}
