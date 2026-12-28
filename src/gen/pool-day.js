// Pool Day: én fast svømmehall, bygget for hånd her (ikke generert), lik for alle. Glassveggen mot nord og øst ser ut mot fjellene,
// snøen og hyttene (core/window-views.js alpine). Til venstre (vest) det store bassenget; til høyre en terrasse 1,8 m opp med et grunt
// basseng senket ned i den. Strømmen i det øvre bassenget fører endene til sklien, som svinger ned til venstre i det store bassenget;
// der fører en svakere strøm dem til båndet, som tar dem opp igjen (world/duck-loop.js). Vannflaten ligger alltid i samme høyde
// (WATER_SURFACE), så det øvre bassenget er en senket del av terrassen med eget vann (view3d/pool-day.js). Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { fillZone } from '../core/zones.js';
import { placeStairs } from '../core/stairs.js';
import { addSlide } from '../core/slides.js';
import { paintWindows } from '../core/windows.js';
import { yawFromDir } from '../core/spawn.js';
import { addGallery, GALLERY } from './pool-gallery.js';
import { addSauna, addOutdoorPool, outdoorWaterCells, OUTDOOR, SAUNA } from './pool-sauna.js';

/** Hallen: rutene er [x0, z0, x1, z1] (begge med). Høyder i meter. */
export const POOL_DAY = Object.freeze({
  W: 36,
  H: 28,
  HEIGHT: 6,
  LOWER: { x0: 3, z0: 3, x1: 15, z1: 15, depth: 1.4, deepDepth: 2.6, midDepth: 2.0 }, // det store bassenget (dyp ende mot nordvest)
  DEEP: { x0: 3, z0: 3, x1: 10, z1: 10 }, // 2,6 m dypt under stupebrettet (fri dykking)
  DIVING_BOARD: [8, 2, 0], // fjærende stupebrett på nordkanten ut over den dype enden
  RAIN_ZONE: { x0: 4, z0: 11.5, x1: 8.5, z1: 14.5 }, // varm regndusj-kaskade (kontrollbordets 14. knapp)
  TERRACE: { x0: 21, z0: 1, x1: 34, z1: 14, floor: 1.8 },
  BASIN: { x0: 22, z0: 3, x1: 32, z1: 12, floor: 1.4, water: 1.72 }, // det grunne bassenget i terrassen (vannet står 0,32 m)
  NOTCH: [21, 4], // hakket i kanten der sklien går ut av bassenget (samme bunn som bassenget)
  // Sklien begynner nede i det øvre bassenget (rennen er fylt med vann til den er ute av hakket), og svinger ned til venstre (mot sørvest).
  SLIDE: [[23, 4], [21, 4], [19, 4], [18, 5], [17, 7], [15, 9], [13, 10]],
  // Båndet: fra under vannet i det store bassenget opp til terrassekanten, flatt over terrassen og ut over det øvre bassenget. [x, y]
  // langs linjen z (beltets overflate); gjenstanden duckbelt står i ruten (19, 12) og har samme form (world/props-poolday.js BELT_LINE).
  BELT: { z: 12.5, line: [[14.4, -0.5], [21, 2.1], [23.7, 2.1]] },
  STAIRS: { from: [30, 20], to: [30, 15], width: 2 },
  BUBBLES: [[26.5, 6], [29.5, 5], [30.5, 9.5], [26, 10.5], [28.5, 7.8]], // dysene i bunnen av det øvre bassenget (boblebadet)
  JETS: [[3, 6.5], [3, 9.5], [3, 12.5]], // vannstrålene fra vestkanten av det store bassenget, inn over vannet (+x)
  SPAWN: [9.5, 23.5],
});

const cells = ({ x0, z0, x1, z1 }) => {
  const out = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};
const index = (level, cs) => cs.map(([x, z]) => z * level.w + x);

/** Hallen i Pool Day, med `poolDay` (bassengene, båndet, sklien) for strømmen og endene. */
export function poolDayLevel() {
  const { W, H, HEIGHT, LOWER, DEEP, TERRACE, BASIN, NOTCH, SLIDE, BELT, STAIRS, SPAWN } = POOL_DAY;
  // H er hallen; under den (bak sørveggen) ligger andestua + glassbadstua, og øst for østveggen ligger utebassenget.
  const level = createLevel({ name: 'Pool Day', theme: 'poolday', w: OUTDOOR.LEVEL_W, h: GALLERY.ROOM.z1 + 2, height: HEIGHT });
  const lw = level.w;
  for (const [x, z] of cells({ x0: 1, z0: 1, x1: W - 2, z1: H - 2 })) level.tiles[z * lw + x] = TILE.FLOOR;
  const lower = cells(LOWER);
  for (const [x, z] of lower) level.tiles[z * lw + x] = TILE.WATER;
  fillZone(level, 'depth', index(level, lower), LOWER.depth);
  // Gradvis overgang til 2,6 m dyp ende under stupebrettet, så spilleren kan dykke fritt under bølgene.
  const mid = [];
  for (let z = DEEP.z0; z <= DEEP.z1 + 1; z++) mid.push([DEEP.x1 + 1, z]);
  for (let x = DEEP.x0; x <= DEEP.x1; x++) mid.push([x, DEEP.z1 + 1]);
  fillZone(level, 'depth', index(level, mid), LOWER.midDepth);
  fillZone(level, 'depth', index(level, cells(DEEP)), LOWER.deepDepth);
  fillZone(level, 'floor', index(level, cells(TERRACE)), TERRACE.floor);
  const basin = [...cells(BASIN), NOTCH];
  fillZone(level, 'floor', index(level, basin), BASIN.floor); // senket 0,4 m: ikke noe vern, man går rett ned i det
  placeStairs(level, STAIRS.from, STAIRS.to, STAIRS.width);
  // Glass langs hele nordveggen og østveggen ved terrassen (utenom utgangen til utebassenget ved z = 3..10).
  const north = Array.from({ length: W - 2 }, (_, k) => [k + 1, 0]);
  const east = [1, 2, 11, 12, 13, 14].map((z) => [W - 1, z]);
  paintWindows(level, [...north, ...east], true);
  // Lampene: et rutenett i taket, ikke over glasset.
  for (let z = 4; z < H - 1; z += 4) for (let x = 2; x < W - 1; x += 4) level.lights[z * lw + x] = LIGHT.ON;
  addSlide(level, SLIDE, 'open', 'white');
  level.slides = level.slides.map((s) => ({ ...s, inlet: true })); // åpen i starten: ingen balje eller håndtak (world/slides.js)
  // Båndet går over terrassekanten: ikke noe vern der (core/railings.js openEdges).
  level.openEdges = [`${TERRACE.x0},${Math.floor(BELT.z)},-1,0`];
  level.objects = furniture();
  addGallery(level); // andestua bak sørveggen, med den låste døren (view3d/pool-gallery.js)
  addSauna(level); // glass-badstua bak sørøstveggen (gen/pool-sauna.js)
  addOutdoorPool(level); // svømmekanalen med plaststrimler ut til det dampende utebassenget
  level.sky = 'day';
  level.view = 'alpine'; // utsikten (core/window-views.js), ikke temaets
  level.dayGroup = 3; // dagslyset fra vinduene bakes i blinkegruppe 3, så det kan dempes når dagen går (world/lighting.js)
  level.lampGroup = 0; // og taklyset i gruppe 0, så det kan dimmes fra kontrollbordet (view3d/pool-controls.js)
  level.fireGroup = 1; // og gløden fra vedovnen i gruppe 1, så peisen kan tennes og flakke
  level.poolDay = {
    lower: { ...LOWER, y: 0 },
    deep: { ...DEEP },
    basin: { ...BASIN, notch: NOTCH, extra: outdoorWaterCells() },
    outdoor: { ...OUTDOOR.POOL, deck: OUTDOOR.DECK, curtainX: OUTDOOR.CURTAIN_X, curtainZ: OUTDOOR.CURTAIN_Z },
    sauna: { ...SAUNA.ROOM, stove: SAUNA.STOVE, door: SAUNA.DOOR },
    rain: { ...POOL_DAY.RAIN_ZONE },
    belt: BELT.line.map(([x, y]) => [x, y, BELT.z]), // linjen endene kjøres opp langs: [x, y, z]
    mouth: [SLIDE[0][0] + 0.9, SLIDE[0][1] + 0.5], // munningen på sklien: strømmen trekker endene inn her
    hide: [14.55, 9.2], // under enden av sklien i det store bassenget: der den sky anda ligger (world/duck-traits.js)
    intake: [BELT.line[0][0] + 0.2, BELT.z], // over enden av båndet, under vannet: strømmen trekker endene hit
    slide: 0,
    bubbles: POOL_DAY.BUBBLES,
    jets: POOL_DAY.JETS,
  };
  level.soundSpots = soundSpots();
  const [sx, sz] = SPAWN;
  level.spawn = { x: sx, z: sz, a: yawFromDir(0, -1) };
  return level;
}

/**
 * Lydene som hører til et sted (audio/placed-sources.js, audio/pool-buffers.js): vannet i begge bassengene, boblene og strålene (av til de
 * slås på), båndet og vinden mot glasset mot nord og øst (av til det snør). view3d/pool-controls.js setter off og level (0–1) underveis.
 */
function soundSpots() {
  const { LOWER, BASIN, BELT, W, TERRACE } = POOL_DAY;
  const mid = (r) => [(r.x0 + r.x1 + 1) / 2, (r.z0 + r.z1 + 1) / 2];
  const [lx, lz] = mid(LOWER), [ux, uz] = mid(BASIN);
  const spot = (kind, x, y, z, more = {}) => ({ kind, x, y, z, off: false, level: 1, ...more });
  return [
    spot('poolwater', lx, 0.1, lz),
    spot('poolwater', ux, BASIN.water + 0.1, uz),
    spot('bubbles', ux, BASIN.water + 0.1, uz, { off: true }),
    spot('jets', LOWER.x0 + 1.2, 0.3, lz, { off: true }),
    spot('belt', (BELT.line[0][0] + BELT.line[1][0]) / 2, 1, BELT.z),
    spot('wind', W / 2, 3, 0.6, { off: true }),
    spot('wind', W - 1.6, TERRACE.floor + 2, (TERRACE.z0 + TERRACE.z1) / 2, { off: true }),
    spot('poolrain', (POOL_DAY.RAIN_ZONE.x0 + POOL_DAY.RAIN_ZONE.x1) / 2, 0.8, (POOL_DAY.RAIN_ZONE.z0 + POOL_DAY.RAIN_ZONE.z1) / 2, { off: true }),
    spot('outwind', (OUTDOOR.POOL.x0 + OUTDOOR.POOL.x1 + 1) / 2, OUTDOOR.POOL.water + 0.9, (OUTDOOR.POOL.z0 + OUTDOOR.POOL.z1 + 1) / 2, { off: false, level: 0.4 }),
  ];
}

/** Solsenger langs det store bassenget og ved det øvre, palmer i krokene og et par lave planter. */
function furniture() {
  const out = [];
  const put = (id, x, z, rot, more = {}) => out.push({ id, x, z, rot, ...more });
  // rot: forsiden mot FACING[rot] (core/object-pose.js): 1 = vest, 2 = nord.
  for (const x of [4, 6, 9, 11]) put('deckchair', x, 17, 2); // mot det store bassenget (nord)
  for (const z of [5, 8]) put('deckchair', 17, z + 6, 1); // mot det store bassenget (vest)
  for (const x of [25, 28]) put('deckchair', x, 13, 2); // mot det øvre bassenget (nord)
  put('pottedpalm', 2, 17, 0);
  put('pottedpalm', 14, 18, 0);
  put('pottedpalm', 33, 13, 0);
  put('palmplant', 19, 2, 0);
  put('palmplant', 33, 2, 0);
  put('controldesk', 16, 16, 0); // kontrollbordet ved hjørnet av det store bassenget: man står sør for det (view3d/control-desk.js)
  put('swimladder', 7, 16, 2); // klatrebar bassengstige på sørkanten av det store bassenget
  put('swimladder', 16, 6, 1); // og én på østkanten
  put('swimladder', 2, 5, 3); // og én i den dype enden mot vest
  put('divingboard', ...POOL_DAY.DIVING_BOARD); // fjærende stupebrett ut over den dype enden
  put('beachball', 5, 16, 0); // kastbare badeballer og gummiand langs bassengkanten
  put('beachball', 13, 16, 0);
  put('dryduck', 10, 16, 2);
  put('duckbelt', 19, 12, 0); // båndet: rammen og beltet (world/props-poolday.js), endene og skovlene tegnes av view3d/pool-day.js
  lounge(put);
  return out;
}

/**
 * Bakveggene (sør og vest, og den sørlige delen av øst): vegglamper hver fjerde meter, benker under dem langs sørveggen med høye planter
 * imellom, og peiskroken i hjørnet i sørvest – vedovnen mot vestveggen, to lenestoler mot den, et teppe, og et sidebord med en tent lampe.
 * Veggene har ribbepanel nederst (temaet, textures/spa.js).
 */
function lounge(put) {
  const S = POOL_DAY.H - 2; // raden inntil sørveggen
  const E = POOL_DAY.W - 2; // og østveggen
  for (const z of [5, 9, 13, 20, 26]) put('sconce', 1, z, 3); // vestveggen
  for (const x of [4, 8, 12, 16, 20, 24, 28, 32]) put('sconce', x, S, 2); // sørveggen
  for (const z of [18, 22]) put('sconce', E, z, 1); // østveggen, sør for terrassen
  for (const x of [8, 12, 16, 20, 24]) put('indoorbench', x, S, 2);
  const plants = ['leafyplant', 'yucca', 'slimplant'];
  [6, 10, 14, 22].forEach((x, k) => put(plants[k % plants.length], x, S, 2)); // ikke ved 18 (andestua) eller 26..32 (glassbadstua)
  put('indoorbench', E, 20, 1);
  put('yucca', E, 24, 1);
  // Peiskroken.
  put('fireplace', 1, 24, 3, { fire: true, off: true }); // peisen: flammene (world/hearth-fire.js) og knitringen, slukket til den tennes
  put('fireglow', 1, 24, 3);
  put('logbasket', 1, 22, 3); // vedkurven: E legger på en kubbe (view3d/pool-rest.js)
  put('rug', 3, 24, 0);
  put('tubchair', 3, 23, 1);
  put('tubchair', 3, 25, 1, { yaw: -0.4 }); // den innerste: vridd litt mot peisen
  put('sidetable', 2, S, 2);
  put('tablelamplit', 2, S, 2);
  put('leafyplant', 1, 21, 3);
  // Brettspillet LIMEN rett ved peiskroken, med en tom lenestol på den andre siden av bordet.
  put('limenboard', 6, 23, 0);
  put('tubchair', 6, 22, 0);
}
