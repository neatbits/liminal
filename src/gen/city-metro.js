// Nivå 3 i Noclip, T-banen inn til byen (brev 3: «The floor tiles are damp but nothing is wet … The sound came back from somewhere
// I hadn't been yet»): man kommer inn i en flislagt stasjon under bakken der én vogn står ved perrongen. Går man på (E ved en dør),
// går vogna inn i tunnelen i øst. Der står den lenge i mørket mens lysene glir forbi (world/metro-route.js), hopper over
// til tunnelen på den andre siden og ruller ut på en stasjon ute i betongbyen, mellom tårn man ser opp på. Derfra går gangen videre.
// Tunnelene er blindgater i mørket: den fra stasjonen under bakken slutter i x = 56, og den ut til byen begynner i x = 57, inne i
// bygget vogna kommer ut av. Ingen kommer over til fots (carriedMetro: som om vogna bar en). Byen: world/flight-city.js. Ren logikk.
import { FINISH } from '../core/finishes.js';
import { TILE, LIGHT } from '../core/level.js';
import { airLevel, room, opening, deck, each, put, slabUnder, KIT } from './city-kit.js';

export const METRO = Object.freeze({
  W: 128, H: 56,
  FLOOR: 20, // dm: perrongene og gangene inn og ut (gen/city-levels.js)
  TRACK: 6, // dm: sporet, 1,4 m under perrongen (hjulene står på skinnene, og gulvet i vogna er i høyde med perrongen)
  ROOF: 64, // dm: taket over perrongen og sporet i stasjonene
  HALL: 56, // dm: taket i forhallen og i tunnelene
  WEST: [7, 12, 36, 40], // stasjonen under bakken (forhallen i nord, perrongen, sporet langs sørveggen)
  PLATFORM: [30, 35], // perrongens rader (begge stasjonene)
  LANE: [36, 39], // sporets rader
  TUNNEL_IN: [37, 55], // tunnelen fra stasjonen (blindgate i øst, x = 56)
  TUNNEL_OUT: [58, 79], // tunnelen ut til byen (blindgate i vest, x = 57; munningen i x = 80)
  OUT: [80, 112], // stasjonen ute: perrongen og sporet under åpen himmel
  OUT_PLATFORM: [29, 35],
  EAST: [113, 14, 120, 40], // stasjonsbygget i øst, med gangen videre
  BAND: [16, 27],
  Z: 37.56, // m: midt i sporet (vogna går her, 4 cm fra perrongkanten i z = 36)
  // Vogna (metrocar: R62A-modellen, core/object-catalog-metro.js), målt i modellen:
  HALF: [8.02, 1.36], // m: halve lengden og bredden inne i vogna (endeveggene, sideveggene)
  OUTSIDE: [8.76, 1.52], // m: halve lengden og bredden utvendig
  CAR_FLOOR: 1.325, // m: gulvet inne over hjulene
  DOORS: [-5.207, 0, 5.207], // m fra midten av vogna: dørene (tre par på hver side)
  DOOR_HALF: 0.78,
  AISLE: 0.62, // m: halve midtgangen mellom setene
  DOCKS: [21, 97], // m: midten av vogna ved perrongen under bakken og ute i byen
  DARK: [46, 68], // m: der den står i mørket i hver tunnel (hele vogna mellom blindveggen og munningen)
});

const m = (dm) => dm / 10;

/** Sporet i [x0, x1]: gulv en meter under perrongen, taket ceil, vegger på begge sider (tunnel) eller ingen (stasjonene). */
function track(level, [x0, x1], ceil, walls) {
  const [z0, z1] = METRO.LANE;
  each(level, [x0, z0 - (walls ? 1 : 0), x1, z1 + 1], (x, z, i) => {
    const side = z < z0 || z > z1;
    level.tiles[i] = side ? TILE.WALL : TILE.FLOOR;
    level.floors[i] = METRO.TRACK;
    level.ceilings[i] = ceil;
    level.below[i] = 0;
    level.lights[i] = 0;
    if (!side) level.finish[i] = FINISH.COURT;
  });
}

/** En vegg på tvers av sporet i x (blindgaten i tunnelen). */
function endWall(level, x) {
  each(level, [x, METRO.LANE[0] - 1, x, METRO.LANE[1] + 1], (_x, _z, i) => {
    level.tiles[i] = TILE.WALL;
    level.below[i] = 0;
  });
}

/** Stasjonen under bakken: forhallen, perrongen og sporet, og tunnelen inn i mørket. */
function underground(level) {
  const { WEST, FLOOR, HALL, ROOF, PLATFORM, TUNNEL_IN } = METRO;
  room(level, WEST, { floor: FLOOR, ceil: HALL, step: 6 });
  each(level, [WEST[0] + 1, PLATFORM[0], WEST[2] - 1, PLATFORM[1]], (x, z, i) => {
    level.ceilings[i] = ROOF;
    level.finish[i] = FINISH.TILES;
  });
  track(level, [WEST[0] + 1, WEST[2] - 1], ROOF, false);
  for (let x = WEST[0] + 4; x < WEST[2]; x += 6) level.lights[METRO.LANE[0] * level.w + x] = LIGHT.ON; // over sporet
  track(level, [WEST[2], TUNNEL_IN[1]], HALL, true);
  // Munningen i østveggen av stasjonen: bare sporet (perrongen ender i veggen).
  each(level, [WEST[2], METRO.LANE[0] - 1, WEST[2], METRO.LANE[0] - 1], (x, z, i) => { level.tiles[i] = TILE.WALL; });
  endWall(level, TUNNEL_IN[1] + 1);
}

/** Tunnelen ut og stasjonen ute i byen, med stasjonsbygget i øst. */
function outdoors(level) {
  const { TUNNEL_OUT, OUT, OUT_PLATFORM, EAST, FLOOR, ROOF, HALL } = METRO;
  endWall(level, TUNNEL_OUT[0] - 1);
  track(level, TUNNEL_OUT, HALL, true);
  deck(level, [OUT[0], METRO.LANE[0], OUT[1] - 4, METRO.LANE[1]], METRO.TRACK); // sporet ender ved prellbukken foran bygget
  deck(level, [OUT[0], OUT_PLATFORM[0], OUT[1], OUT_PLATFORM[1]], FLOOR);
  each(level, [OUT[0], METRO.LANE[0], OUT[1] - 4, METRO.LANE[1]], (x, z, i) => { level.finish[i] = FINISH.COURT; });
  each(level, [OUT[0], OUT_PLATFORM[0], OUT[1], OUT_PLATFORM[1]], (x, z, i) => { level.finish[i] = FINISH.TILES; });
  room(level, EAST, { floor: FLOOR, ceil: ROOF, step: 4 });
  opening(level, [EAST[0], OUT_PLATFORM[0], EAST[0], OUT_PLATFORM[1]], FLOOR, ROOF - 10);
}

/** Perrongkantene skal stå åpne (man går inn i vogna over dem), ikke ha vern: core/railings.js openEdges. */
function platformEdges(level) {
  const z = METRO.PLATFORM[1];
  const edges = [];
  for (let x = METRO.WEST[0] + 1; x < METRO.WEST[2]; x++) edges.push(`${x},${z},0,1`);
  for (let x = METRO.OUT[0]; x <= METRO.OUT[1] - 4; x++) edges.push(`${x},${z},0,1`);
  return edges;
}

/** Bygget vogna kommer ut av (rundt tunnelen ut, med munningen åpen), tårnene rundt stasjonen ute, taket over perrongen. */
function city(blocks) {
  const G = KIT.GROUND;
  const [x0, x1] = [METRO.TUNNEL_IN[1] + 1, METRO.OUT[0]];
  const [lz0, lz1] = [METRO.LANE[0] - 1, METRO.LANE[1] + 2];
  const [low, top] = [m(METRO.TRACK), m(METRO.HALL)];
  blocks.push(
    [x0, G, -18, x1 + 0.03, 86, lz0, 0], [x0, G, lz1, x1 + 0.03, 86, 76, 0], // på hver side av tunnelen (foran endene av tunnelveggene)
    // Over og under munningen (litt unna tunnelens tak og gulv), med fronten 3 cm foran enden av tunneltaket (ellers flimret de).
    [x0, top + 0.05, lz0, x1 + 0.03, 86, lz1, 0], [x0, G, lz0, x1 + 0.03, low - 0.05, lz1, 1],
    // Portalrammen (overligger og karmer) helt foran fasaden (x1 + 0,03) så den ikke flimrer mot tunnelveggene eller tårnene.
    [x1 + 0.03, top, lz0, x1 + 0.14, top + 0.14, lz1, 2],
    [x1 + 0.03, low - 0.05, lz0, x1 + 0.14, top, lz0 + 1, 2], [x1 + 0.03, low - 0.05, lz1 - 1, x1 + 0.14, top, lz1, 2],
  );
  // Tårnene man ser opp på fra perrongen, tett inntil på begge sider.
  const near = [[82, G, -10, 106, 104, 21, 0], [80.5, G, 47, 100, 88, 70, 0], [102, G, 45, 128, 118, 68, 0]];
  blocks.push(...near);
  // Viaduktpilarer under stasjonen, og et betongtak på søyler over perrongen.
  for (let x = METRO.OUT[0] + 5; x < METRO.OUT[1]; x += 12) blocks.push([x - 1.2, G, 31, x + 1.2, -0.4, 38, 2]);
  const roof = m(METRO.FLOOR) + 3.6;
  blocks.push([90, roof, 28.8, 106, roof + 0.32, 32.4, 2]); // bare midt på og bakerst: fra kanten ser man opp
  for (let x = 92; x <= 104; x += 6) blocks.push([x - 0.2, m(METRO.FLOOR), 29.4, x + 0.2, roof, 29.8, 2]);
  // Stasjonsbygget i øst er en sal (flight.halls): byen kler bare østsiden. Vestveggen mot perrongen, rundt døråpningen, og endene
  // får samme kledning som tårnet – slutter i ex0 (utenfor åpningen i ex0..ex0+1) og uten overlapp i hjørnene, så ingenting flimrer
  // mot flisene i inngangen. Fra B under 0: en kledning (kind 1) fra 0 tegnes uten siden mot salen (world/flight-city-mesh.js).
  const [ex0, ez0, ex1, ez1] = METRO.EAST, [o0, o1] = METRO.OUT_PLATFORM;
  const [floor, roofY, door] = [m(METRO.FLOOR), m(METRO.ROOF), m(METRO.ROOF - 10)];
  const [face, B] = [[ex0 - 0.12, ex0], -0.04];
  blocks.push(
    [face[0], B, ez0 - 0.12, face[1], roofY, o0, 1], [face[0], B, o1 + 1, face[1], roofY, ez1 + 1.12, 1], // på hver side av åpningen
    [face[0], door, o0, face[1], roofY, o1 + 1, 1], [face[0], B, o0, face[1], floor - 0.02, o1 + 1, 1], // over og under den
    [face[1], B, ez0 - 0.12, ex1 + 1, roofY, ez0, 1], [face[1], B, ez1 + 1, ex1 + 1, roofY, ez1 + 1.12, 1], // endene (møter vestkledningen rent i ex0)
  );
  // Tårnet over stasjonsbygget i øst.
  blocks.push([METRO.EAST[0] - 0.2, m(METRO.ROOF) + 0.6, METRO.EAST[1] - 0.2, METRO.W, 64, METRO.EAST[3] + 1.2, 0]);
  return near.map(([a, , b, c, , d]) => [a, b, c, d]);
}

function furnish(level) {
  const { WEST, PLATFORM, OUT, OUT_PLATFORM, EAST, LANE } = METRO;
  // Sporet hele veien, fra stasjonen inn til blindveggen, og fra den andre blindveggen ut til byen: lagt for hånd (seam), for i
  // tunnelene avviste plasseringen (core/objects.js objectFits) bitene.
  for (const [a, b] of [[WEST[0] + 3, METRO.TUNNEL_IN[1] - 1], [METRO.TUNNEL_OUT[0] + 1, OUT[1] - 6]]) {
    for (let x = a; x <= b; x += 4) level.objects = [...level.objects, { id: 'subwaytrack', x, z: LANE[0] + 1, rot: 0, off: [0, 0.5], seam: -1 }];
  }
  for (let x = WEST[0] + 2; x < WEST[2] - 1; x += 4) put(level, 'subwayedge', x, PLATFORM[1], 2);
  for (let x = OUT[0] + 2; x < OUT[1] - 5; x += 4) put(level, 'subwayedge', x, OUT_PLATFORM[1], 2);
  // Under bakken: sperrene mellom forhallen og perrongen, automater, benker, skilt og tavler.
  for (let x = WEST[0] + 6; x < WEST[2] - 4; x += 4) put(level, 'turnstile', x, PLATFORM[0] - 2, 0);
  put(level, 'cardmachine', WEST[0] + 3, WEST[1] + 2, 0);
  put(level, 'cardmachine', WEST[0] + 6, WEST[1] + 2, 0);
  put(level, 'trashcan', WEST[2] - 3, WEST[1] + 2, 0);
  for (const x of [WEST[0] + 7, WEST[0] + 16, WEST[0] + 25]) put(level, 'indoorbench', x, PLATFORM[0] + 1, 2);
  for (const x of [WEST[0] + 11, WEST[0] + 20]) put(level, 'fids', x, PLATFORM[0] + 1, 0);
  for (const x of [WEST[0] + 9, WEST[0] + 24]) put(level, 'subwaysign', x, PLATFORM[0] + 3, 0, { v: 0 });
  // Ute: benker, tavler og søppelkasser langs perrongen, og benker i stasjonsbygget.
  for (let x = OUT[0] + 6; x < OUT[1] - 4; x += 9) put(level, 'indoorbench', x, OUT_PLATFORM[0] + 2, 2);
  for (const x of [OUT[0] + 8, OUT[0] + 20]) put(level, 'fids', x, OUT_PLATFORM[0] + 1, 0);
  for (const x of [OUT[0] + 6, OUT[0] + 24]) put(level, 'trashcan', x, OUT_PLATFORM[0], 0);
  put(level, 'indoorbench', EAST[0] + 3, EAST[3] - 2, 0);
  put(level, 'trashcan', EAST[2] - 2, EAST[1] + 2, 0);
}

/** Vogna og lysene som glir forbi ute i tunnelen (view3d/metro-ride.js flytter dem): ved perrongen under bakken. */
function train(level) {
  const { DOCKS, Z, DARK, LANE } = METRO;
  const at = (x, z) => [Math.floor(x), Math.floor(z), [x - Math.floor(x) - 0.5, z - Math.floor(z) - 0.5]];
  const lift = m(METRO.FLOOR - METRO.TRACK); // over sporet (lift regnes fra gulvet i ruten: core/object-pose.js)
  const add = (id, x, z, rot, more) => {
    const [cx, cz, off] = at(x, z);
    level.objects = [...level.objects, { id, x: cx, z: cz, rot, off, moves: true, seam: -1, ...more }]; // seam: lagt for hånd (core/objects.js objectFits)
  };
  add('metrocar', DOCKS[0], Z, 0, { metro: 'car', at: DOCKS[0], lift: lift - METRO.CAR_FLOOR }); // gulvet inne i perronghøyde
  // Mørket rundt vogna og lysene: tre på hver side, foran det sorte, i mørket i tunnelen til turen (ingen ser dem der).
  add('metrosleeve', DARK[0], (LANE[0] + LANE[1] + 1) / 2, 0, { metro: 'sleeve', at: DARK[0] });
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const z = side < 0 ? LANE[0] + 0.12 : LANE[1] + 1 - 0.12;
    add('trainstreak', DARK[0], z, side < 0 ? 0 : 2, { lift: lift + 1.25, metro: 'streak', side, k, at: DARK[0] });
  }
}

/** 3: T-banen fra en stasjon under bakken, gjennom tunnelen, til en stasjon ute i betongbyen. */
export function metroLevel(rand, name) {
  const { W, H, FLOOR, ROOF, WEST, EAST } = METRO;
  const level = airLevel('subway', [W, H], m(ROOF), name);
  level.variant = 'classic';
  underground(level);
  outdoors(level);
  level.openEdges = platformEdges(level);
  const blocks = [];
  const near = city(blocks);
  furnish(level);
  train(level);
  level.metro = {
    lane: [WEST[0] + 1, METRO.LANE[0], METRO.OUT[1] - 4, METRO.LANE[1] + 1],
    z: METRO.Z, y: m(FLOOR), half: [...METRO.HALF], doors: [...METRO.DOORS], doorHalf: METRO.DOOR_HALF, aisle: METRO.AISLE,
    docks: [...METRO.DOCKS], dark: [...METRO.DARK],
  };
  level.fog = 0.18;
  level.bright = 1.1;
  level.scene = 'city-metro'; // håndbygd: stemningen og spesialrommene endrer det ikke (gen/zones.js)
  level.seamBand = METRO.BAND;
  // Salene for byen: stasjonen under bakken med tunnelen (tårnet under og taket over), og stasjonsbygget i øst.
  level.flight = { floor: m(FLOOR), roof: m(ROOF), ground: KIT.GROUND, halls: [[WEST[0], WEST[1], METRO.TUNNEL_IN[1] + 1, WEST[3]], EAST], blocks,
    keep: [[METRO.OUT[0], 22, METRO.OUT[1], 46], ...near] };
  level.spawn = { x: WEST[0] + 1.5, z: (METRO.BAND[0] + METRO.BAND[1]) / 2, a: -Math.PI / 2 };
  void rand;
  return level;
}

/**
 * Nivået slik man kommer gjennom det med vogna (testene, roboten): sporet er gulv i perronghøyde fra stasjon til stasjon, uten
 * blindveggene imellom, som om vogna bar en hele veien. Andre nivåer kommer tilbake uendret.
 */
export function carriedMetro(level) {
  if (!level.metro) return level;
  const [x0, z0, x1, z1] = level.metro.lane;
  const [tiles, floors, below, ceilings] = [level.tiles.slice(), level.floors.slice(), level.below.slice(), level.ceilings.slice()];
  for (let z = z0; z < z1; z++) for (let x = x0; x <= x1; x++) {
    const i = z * level.w + x;
    [tiles[i], floors[i], below[i]] = [TILE.FLOOR, Math.round(level.metro.y * 10), 0];
    ceilings[i] = Math.max(ceilings[i], METRO.HALL);
  }
  return { ...level, tiles, floors, below, ceilings };
}
