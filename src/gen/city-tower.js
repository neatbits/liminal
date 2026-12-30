// Nivå 40 i Noclip, inne i tårnet (brev 40): rett etter flyturen er man inne i et av tårnene man så fra lufta. Gangen inn munner i
// heislobbyen i 31. etasje, men veien videre går ned: en høy trappesjakt med repos for hver etasje, og fra hvert repos en åpning
// inn til en tom etasje (en med én stol ved vinduet, en med møbler under laken). Nederst er kontoret der skrivebordslampa står på,
// og på den andre siden går en sjakt opp igjen til lobbyen med gangen ut – forbi etasjer som ser ut som de man nettopp gikk forbi,
// og etasjeskilt som teller litt feil. Vinduene viser betongbyen (level.view = 'concrete', world/world-materials.js). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { DOOR } from '../core/doors.js';
import { LOOKS } from '../core/looks.js';
import { each, flight, put } from './city-kit.js';
import { door } from './scene-kit.js';

export const TOWER = Object.freeze({
  W: 72, H: 48,
  TOP: 120, // dm: lobbyene og gangene (gen/city-levels.js base)
  STOREY: 36, // dm mellom etasjene
  CEIL: 35, // dm fra gulvet til taket i etasjene
  SHAFT: 160, // dm: taket i sjaktene (høyt over det øverste reposet)
  BAND: [3, 9],
});

/** Gulvet i etasje k under toppen (dm): 0 lobbyen, 3 kontoret nederst. */
const level0 = (k) => TOWER.TOP - k * TOWER.STOREY;

/** Et rom med vegger rundt: [x0, z0, x1, z1] er gulvet (innvendig), veggene står rundt det. */
function room(level, [x0, z0, x1, z1], floor, ceil, lights = 0) {
  each(level, [x0, z0, x1, z1], (x, z, i) => {
    level.tiles[i] = TILE.FLOOR;
    level.floors[i] = floor;
    level.ceilings[i] = ceil;
    if (lights && (x - x0) % lights === lights >> 1 && (z - z0) % lights === lights >> 1) level.lights[i] = LIGHT.ON;
  });
}

/** En åpning (gulv) i veggen i (x, z), i høyden til rommet ved siden av. */
function gap(level, x, z, floor, ceil) {
  const i = z * level.w + x;
  level.tiles[i] = TILE.FLOOR;
  level.floors[i] = floor;
  level.ceilings[i] = ceil;
}

/** Vinduer i veggen langs rad z (x0–x1) eller kolonne x (z0–z1), ett av to. */
function windows(level, cells) {
  cells.forEach(([x, z], k) => {
    const i = z * level.w + x;
    if (k % 3 !== 0 && level.tiles[i] === TILE.WALL) level.meta[i] |= 1;
  });
}
const row = (z, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => [x0 + k, z]);
const col = (x, z0, z1) => Array.from({ length: z1 - z0 + 1 }, (_, k) => [x, z0 + k]);

/** Etasjeskiltet på veggen ved et repos: vestveggen når den er hel, ellers motsatt østvegg (aldri i løse luften i en døråpning). */
const sign = (level, x, z, n) => (level.tiles[z * level.w + x - 1] === TILE.WALL
  ? put(level, 'floorsign', x, z, 1, { off: [-0.47, 0], lift: 1.55, v: n })
  : put(level, 'floorsign', x + 3, z, 3, { off: [0.47, 0], lift: 1.55, v: n }));

/** Sjakten: repos og trappeløp nedover mot sør (vest) eller oppover mot nord (øst) – trappene stiger mot nord i begge. */
function shaft(level, x0, z0) {
  const x1 = x0 + 3;
  const run = (k) => z0 + 3 + k * 9; // første rute i løp nr. k (6 ruter), reposene er 3 ruter
  room(level, [x0, z0, x1, z0 + 2], level0(0), TOWER.SHAFT);
  for (let k = 0; k < 3; k++) {
    flight(level, [x0, run(k), x1, run(k) + 5], 0, level0(k + 1), 6, false);
    each(level, [x0, run(k), x1, run(k) + 5], (x, z, i) => (level.ceilings[i] = TOWER.SHAFT));
    room(level, [x0, run(k) + 6, x1, run(k) + 8], level0(k + 1), TOWER.SHAFT);
    level.lights[(run(k) + 7) * level.w + x0 + 1] = k === 1 ? LIGHT.FLICKER : LIGHT.ON;
  }
  level.lights[(z0 + 1) * level.w + x0 + 2] = LIGHT.ON;
  return { landing: (k) => (k ? run(k - 1) + 7 : z0 + 1), bottom: run(2) + 8 };
}

/** 40: inne i tårnet. */
export function towerLevel(rand, name) {
  const { W, H, TOP, CEIL } = TOWER;
  const level = createLevel({ theme: 'office', w: W, h: H, height: 4, name });
  level.variant = 'gutted'; // et uthulet kontorbygg (gen/noclip-plan.js): bar betong
  level.look = LOOKS.office.findIndex((l) => l.label === 'Bare concrete');
  level.view = 'concrete'; // betongbyen i vinduene
  // Lobbyene øverst (gangene inn og ut), og sjaktene.
  room(level, [8, 1, 17, 12], TOP, TOP + CEIL, 4);
  room(level, [49, 1, 63, 12], TOP, TOP + CEIL, 4);
  const west = shaft(level, 19, 1);
  const east = shaft(level, 49, 16);
  room(level, [49, 13, 52, 15], TOP, TOP + CEIL); // fra toppen av østsjakten inn i lobbyen
  gap(level, 18, west.landing(0), TOP, TOP + CEIL);
  // Etasjene: i vest 30 og 29 (tomme), nederst kontoret; i øst to til, som de man gikk forbi.
  const plates = [
    { r: [24, 1, 44, 12], k: 1, door: [23, west.landing(1)] },
    { r: [24, 14, 44, 25], k: 2, door: [23, west.landing(2)] },
    { r: [54, 22, 63, 31], k: 1, door: [53, east.landing(1)] },
    { r: [54, 33, 63, 45], k: 2, door: [53, east.landing(2)] },
  ];
  for (const p of plates) {
    room(level, p.r, level0(p.k), level0(p.k) + CEIL, 6);
    gap(level, ...p.door, level0(p.k), level0(p.k) + CEIL);
  }
  // Kontoret nederst, mellom sjaktene.
  const office = [24, 27, 47, 46];
  room(level, office, level0(3), level0(3) + CEIL);
  // To taklamper der man kommer inn (en blafrer); innerst lyser bare skrivebordslampa og dagslyset fra vinduene.
  level.lights[(office[1] + 3) * level.w + office[0] + 3] = LIGHT.ON;
  level.lights[(office[1] + 10) * level.w + office[0] + 3] = LIGHT.FLICKER;
  gap(level, 23, west.landing(3), level0(3), level0(3) + CEIL);
  gap(level, 48, east.landing(3), level0(3), level0(3) + CEIL);
  door(level, 18, west.landing(0), DOOR.OPEN);
  // Vinduer i ytterveggene: nord over lobbyene og den øverste etasjen, sør i kontoret, øst i etasjene i øst.
  windows(level, [...row(0, 8, 17), ...row(0, 24, 44), ...row(0, 49, 63), ...row(47, 24, 47), ...col(64, 22, 45)]);
  windows(level, col(45, 14, 25)); // den nest øverste: ut mot … byen, selv om det er en innervegg
  furnish(level, west, east, office);
  level.fog = 0.3; // kontortemaets tåke er tett (0,07)
  level.bright = 1.05;
  level.scene = 'city-tower';
  level.seamBand = TOWER.BAND;
  level.spawn = { x: 9.5, z: 6.5, a: -Math.PI / 2 };
  void rand;
  return level;
}

function furnish(level, west, east, [ox0, oz0, ox1, oz1]) {
  // Etasjeskiltene: 31, 30, 29, 28 ned i vest – opp i øst teller de 28, 28, 30, 31.
  [31, 30, 29, 28].forEach((n, k) => sign(level, 19, west.landing(k), n));
  [31, 30, 28, 28].forEach((n, k) => sign(level, 49, east.landing(k), n));
  // Lobbyene: heisdører som ikke kommer, en benk, en plante.
  for (const [x0, x1] of [[8, 17], [54, 63]]) {
    put(level, 'elevator', x0 + 2, 12, 2);
    put(level, 'elevator', x0 + 5, 12, 2);
    put(level, 'hospitalbench', x0 + 4, 1, 0);
    put(level, 'pottedplant', x1, 1, 0);
  }
  // Etasje 30: tom, med én stol vendt mot vinduet. Etasje 29: møbler under laken.
  put(level, 'officechair', 34, 2, 2);
  put(level, 'woodenchair', 39, 5, 3, { shiftHidden: true }); // dukker opp bak ryggen når man har gått forbi (gen/prop-interactions.js SHIFT_LEVELS)
  put(level, 'cardbox', 41, 10, 0);
  put(level, 'cardboxbig', 42, 10, 1);
  for (const [id, x, z, r] of [['sheetsofa', 30, 18, 0], ['sheetarmchair', 33, 18, 1], ['sheetlamp', 28, 17, 0], ['sheetwardrobe', 40, 24, 2], ['sheetchair', 36, 21, 3], ['sheetpiano', 27, 24, 2]]) put(level, id, x, z, r);
  // I øst: den ene er tom bortsett fra stolen (samme stol, samme sted i etasjen), den andre har lakenene.
  put(level, 'officechair', 59, 23, 2);
  for (const [id, x, z, r] of [['sheetsofa', 57, 38, 0], ['sheetarmchair', 60, 38, 1], ['sheetchair', 56, 42, 3]]) put(level, id, x, z, r);
  // Kontoret: rader med pulter i halvmørket, og ved vinduet den ene med lampa på.
  for (let x = ox0 + 3; x <= ox1 - 4; x += 5) {
    for (let z = oz0 + 3; z <= oz1 - 6; z += 4) {
      put(level, 'desk', x, z, 0);
      put(level, 'officechair', x, z + 1, 2);
    }
  }
  const [lx, lz] = [ox1 - 4, oz1 - 2];
  put(level, 'desk2', lx, lz, 2);
  put(level, 'tablelamplit', lx, lz, 2);
  put(level, 'deskphone', lx, lz, 2);
  put(level, 'officechair', lx, lz - 1, 0);
  put(level, 'filecabinet', ox1, oz1, 3);
  put(level, 'copier', ox0, oz1 - 5, 1);
  put(level, 'watercooler', ox0, oz1 - 1, 1);
  put(level, 'pottedplant', ox1, oz0, 0);
  put(level, 'clock', ox0 + 8, oz0, 0);
}
