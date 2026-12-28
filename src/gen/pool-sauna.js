// Glass-badstua (sørøst bak hallveggen) og svømmekanalen ut til det dampende utebassenget
// mot øst i Pool Day (gen/pool-day.js). Ren logikk – ingen three.js.
import { TILE, LIGHT } from '../core/level.js';
import { fillZone, FINISH } from '../core/zones.js';
import { setDoor, DOOR } from '../core/doors.js';
import { OPEN } from '../core/sky-cells.js';

/** Glass-badstua bak sørøstveggen: to 3 m glassvegger på hver side av ulåst tredør, lavt tak, ovn og benker. */
export const SAUNA = Object.freeze({
  ROOM: { x0: 25, z0: 28, x1: 33, z1: 32 },
  DOOR: [29, 27],
  GLASS: [[26, 27], [32, 27]], // midtrutene for to glasswall (bredde 3 m → x = 25..27 og 31..33, med karmvegg på 28 og 30)
  GLASS_CELLS: [[25, 27], [26, 27], [27, 27], [31, 27], [32, 27], [33, 27]],
  CEILING: 2.7,
  GLASS_TOP: 2.1,
  STOVE: [26, 31],
  LAMPS: [[27, 30], [31, 30]],
});

/** Svømmekanal med plaststrimler gjennom østveggen ut i et lite, dampende utebasseng i snøen. */
export const OUTDOOR = Object.freeze({
  LEVEL_W: 43, // utvider kartet øst for østveggen (x = 35), uten å flytte hallen (POOL_DAY.W = 36)
  CHANNEL: { x0: 33, z0: 6, x1: 35, z1: 7 },
  POOL: { x0: 36, z0: 4, x1: 40, z1: 10, floor: 0.5, water: 1.72 },
  DECK: { x0: 36, z0: 3, x1: 41, z1: 11, floor: 1.8 },
  ARCH_CEILING: 3.3,
  GLASS_TOP: 3.9,
  CURTAIN_X: 35.12,
  CURTAIN_Z: [6, 8],
});

const rectCells = ({ x0, z0, x1, z1 }) => {
  const out = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) out.push([x, z]);
  return out;
};
const idx = (level, cs) => cs.map(([x, z]) => z * level.w + x);

/** Alle ekstra vannruter (svømmekanalen + utebassenget) som deler vannflaten (y = 1,72 m) med det øvre bassenget. */
export function outdoorWaterCells() {
  return [...rectCells(OUTDOOR.CHANNEL), ...rectCells(OUTDOOR.POOL)];
}

/** Legger inn glass-badstua bak sørøstveggen av hallen. */
export function addSauna(level) {
  const { ROOM, DOOR: [dx, dz], GLASS, GLASS_CELLS, CEILING, GLASS_TOP, STOVE, LAMPS } = SAUNA;
  const room = rectCells(ROOM);
  for (const [x, z] of [...room, ...GLASS_CELLS]) level.tiles[z * level.w + x] = TILE.FLOOR;
  fillZone(level, 'ceiling', idx(level, room), CEILING);
  fillZone(level, 'ceiling', idx(level, GLASS_CELLS), GLASS_TOP);
  fillZone(level, 'finish', idx(level, [...room, ...GLASS_CELLS]), FINISH.COURT);
  for (const [x, z] of LAMPS) level.lights[z * level.w + x] = LIGHT.ON;
  setDoor(level, dx, dz, DOOR.CLOSED);
  const put = (id, x, z, rot, more = {}) => level.objects.push({ id, x, z, rot, ...more });
  for (const [gx, gz] of GLASS) put('glasswall', gx, gz, 0);
  put('saunastove', STOVE[0], STOVE[1], 3);
  // To-etasjers badstubenker langs sørveggen og østveggen.
  put('saunabench', 29, 32, 2);
  put('saunabench', 31, 32, 2);
  put('saunabench', 33, 29, 1);
}

/** Legger inn svømmekanalen gjennom østveggen og det åpne utebassenget i snøen. */
export function addOutdoorPool(level) {
  const { DECK, POOL, ARCH_CEILING, GLASS_TOP } = OUTDOOR;
  const deck = rectCells(DECK);
  const pool = rectCells(POOL);
  const portal = [[35, 6], [35, 7]];
  const divGlass = [[35, 3], [35, 4], [35, 5], [35, 8], [35, 9], [35, 10]];

  for (const [x, z] of [...deck, ...portal, ...divGlass]) level.tiles[z * level.w + x] = TILE.FLOOR;
  fillZone(level, 'floor', idx(level, deck), DECK.floor);
  fillZone(level, 'floor', idx(level, divGlass), DECK.floor);
  fillZone(level, 'ceiling', idx(level, divGlass), GLASS_TOP);

  // Trinnvis nedstigning gjennom svømmekanalen (1,4 → 1,0 → 0,7 → 0,5 m) og ut i det åpne utebassenget.
  fillZone(level, 'floor', idx(level, [[33, 6], [33, 7]]), 1.0);
  fillZone(level, 'floor', idx(level, [[34, 6], [34, 7]]), 0.7);
  fillZone(level, 'floor', idx(level, [...portal, ...pool]), POOL.floor);
  fillZone(level, 'ceiling', idx(level, portal), ARCH_CEILING);
  // Åpen himmel over hele uteområdet (core/sky-cells.js OPEN); lav steinkant rundt uten vinduer.
  for (const [x, z] of deck) level.ceilings[z * level.w + x] = OPEN;

  // Glassvegger på begge sider av svømmekanalen (z = 3..5 og z = 8..10) så man ser rett ut i utebassenget.
  level.objects.push({ id: 'glasswall', x: 35, z: 4, rot: 1 });
  level.objects.push({ id: 'glasswall', x: 35, z: 9, rot: 1 });
  // En varm benk ute på kanten i snøen.
  level.objects.push({ id: 'indoorbench', x: 41, z: 7, rot: 1 });

  // Ingen rekkverk langs kanten inn i svømmekanalen, foran glassveggene eller ute i utebassenget.
  level.openEdges ??= [];
  for (const x of [33, 34]) {
    level.openEdges.push(`${x},5,0,1`, `${x},8,0,-1`);
  }
  for (const z of [4, 5, 8, 9, 10]) {
    level.openEdges.push(`35,${z},1,0`);
  }
  for (let z = POOL.z0; z <= POOL.z1; z++) {
    level.openEdges.push(`${POOL.x1 + 1},${z},-1,0`);
  }
  for (let x = POOL.x0; x <= POOL.x1; x++) {
    level.openEdges.push(`${x},${POOL.z0 - 1},0,1`, `${x},${POOL.z1 + 1},0,-1`);
  }
}
