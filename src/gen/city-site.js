// Nivå 95 i Noclip, råbygget (brev 95: «The letters remember»): en kontoretasje som aldri ble ferdig, høyt oppe i et tårn i
// betongbyen om natta. Bare dekket, søylene og kjernen; halvferdige skillevegger, møbler under presenning, esker og kjegler, og
// arbeidslys på stativ. Etasjene over er nakne plater på søyler, en byggekran står ved siden av, og langs kanten er det bare et
// stålrekkverk. Midt i rotet står én pult ferdig innredet, med lampa på. Byen rundt: world/flight-city.js (level.flight uten fly).
// Ren logikk.
import { LIGHT, TILE } from '../core/level.js';
import { airLevel, room, put, each, KIT } from './city-kit.js';

export const SITE = Object.freeze({
  W: 104, H: 56,
  FLOOR: 20, // dm: etasjen, i høyde med gangene (gen/city-levels.js)
  ROOF: 52, // dm: dekket over (3,2 m over gulvet)
  WEST: [7, 6, 51, 49], // vestre halvdel, åpen mot nord, sør og øst
  EAST: [52, 6, 96, 49], // østre halvdel, åpen mot nord, sør og vest
  CORE: [45, 22, 58, 32], // heis- og trappekjernen (stengt)
  DESK: [72, 38], // den ferdige pulten
  BAND: [24, 30],
});

const m = (dm) => dm / 10;
const GRID = 8; // søylene i etasjen og i skjelettet over

/** Skjelettet over (nakne plater på søyler), kjernen som går videre opp, kranen ved siden av, og tårnene rundt. */
function city(blocks) {
  const G = KIT.GROUND;
  const [x0, z0, x1, z1] = [SITE.WEST[0], SITE.WEST[1], SITE.EAST[2] + 1, SITE.EAST[3] + 1];
  for (let k = 1; k <= 4; k++) {
    const y = m(SITE.ROOF) + 0.6 + 3.6 * (k - 1);
    if (k > 1) blocks.push([x0, y, z0, x1, y + 0.35, z1, 2]);
    for (let x = x0 + 4; x < x1; x += GRID) for (let z = z0 + 4; z < z1; z += GRID) blocks.push([x, y + 0.35, z, x + 0.5, y + 3.6, z + 0.5, 2]);
  }
  const [c0, c1, c2, c3] = SITE.CORE;
  blocks.push([c0, m(SITE.ROOF), c1, c2 + 1, m(SITE.ROOF) + 22, c3 + 1, 2]);
  // Kranen: masten sørøst for bygget, bommen ut over dekkene, motvekten og kroken.
  blocks.push([98, G, 52, 100, 36, 54, 2], [58, 34.5, 52.6, 112, 35.4, 53.4, 2], [104, 33.6, 51.8, 112, 34.5, 54.2, 2], [97.6, 32.5, 51.6, 100.4, 34.5, 54.4, 2]);
  blocks.push([70.95, 14, 52.95, 71.05, 34.5, 53.05, 2], [70.6, 13.4, 52.6, 71.4, 14.0, 53.4, 2]);
  blocks.push([0, G, -40, 40, 88, -8, 0], [46, G, -34, 92, 72, -10, 0], [8, G, 62, 44, 96, 92, 0], [104, G, 4, 130, 70, 44, 0]);
  return [[0, -6, 104, 60]];
}

/** 95: råbygget om natta. */
export function siteLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST, CORE, DESK } = SITE;
  const level = airLevel('office', [W, H], m(ROOF), name); // kontoret (gen/noclip-plan.js)
  level.variant = 'night';
  room(level, WEST, { floor: FLOOR, ceil: ROOF, step: 0, open: 'NSE' });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 0, open: 'NSW' });
  room(level, CORE, { floor: FLOOR, ceil: ROOF, step: 0 });
  // Søylene i rutenettet, utenom kjernen og raden gangene går inn i.
  each(level, [WEST[0] + 1, WEST[1] + 1, EAST[2] - 1, EAST[3] - 1], (x, z, i) => {
    const inCore = x >= CORE[0] && x <= CORE[2] && z >= CORE[1] && z <= CORE[3];
    if (!inCore && (x - WEST[0]) % GRID === 4 && (z - WEST[1]) % GRID === 4) level.tiles[i] = TILE.PILLAR;
  });
  // Arbeidslys her og der (et par blafrer), noen langs veien gjennom etasjen så man ser rotet, og lyset over den ferdige pulten.
  for (const [x, z, l] of [[12, 27, LIGHT.ON], [38, 26, LIGHT.ON], [66, 27, LIGHT.FLICKER], [16, 14, LIGHT.ON], [30, 40, LIGHT.FLICKER], [62, 12, LIGHT.ON], [86, 26, LIGHT.FLICKER], [DESK[0], DESK[1] - 1, LIGHT.ON]]) level.lights[z * W + x] = l;
  const blocks = [];
  const keep = city(blocks);
  furnish(level);
  level.fog = 0.18;
  level.bright = 1.05;
  level.scene = 'city-site'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = SITE.BAND;
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [WEST, EAST], blocks, keep };
  level.spawn = { x: WEST[0] + 1.5, z: (SITE.BAND[0] + SITE.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/** Skilleveggene som aldri ble ferdige, møblene under presenning, eskene og kjeglene, arbeidslysene og den ene pulten. */
function furnish(level) {
  const { CORE, DESK: [dx, dz] } = SITE;
  for (let x = 12; x <= 40; x += 4) if (x !== 24) put(level, 'halfwall', x, 16, 0);
  for (let z = 36; z <= 46; z += 4) put(level, 'halfwall', 60, z, 1);
  for (const [id, x, z, rot] of [['sheetsofa', 22, 36, 0], ['sheetchair', 24, 36, 1], ['sheetarmchair', 34, 30, 3], ['sheetlamp', 36, 32, 0], ['sheetwardrobe', 84, 14, 2], ['sheetchair', 80, 16, 0]]) put(level, id, x, z, rot);
  for (const [id, x, z] of [['cardboxbig', 40, 10], ['cardbox', 41, 11], ['cardbox', 66, 30], ['cardboxbig', 88, 40], ['garbagebag', 14, 44], ['mopbucket', 64, 20], ['metalshelf', 90, 10], ['stool', 30, 22]]) put(level, id, x, z, 0);
  for (const [x, z] of [[12, 30], [13, 31], [70, 46], [92, 30]]) put(level, 'trafficcone', x, z, 0);
  for (const [x, z] of [[17, 15], [31, 41], [63, 13], [87, 27], [13, 26], [39, 25], [65, 26]]) put(level, 'ghostlight', x, z, 0);
  for (const x of [CORE[0] + 4, CORE[2] - 4]) put(level, 'elevator', x, CORE[3] + 1, 0);
  // Den ferdige pulten: teppe, pult, stol, lampe, maskin, en plante og en kopp.
  put(level, 'desk', dx, dz, 2);
  put(level, 'officechair', dx, dz - 1, 2);
  put(level, 'tablelamplit', dx, dz, 2);
  put(level, 'pc', dx + 1, dz, 2);
  put(level, 'mug', dx - 1, dz, 2);
  put(level, 'pottedplant', dx + 2, dz + 1, 0);
  put(level, 'rug', dx, dz + 2, 0);
}
