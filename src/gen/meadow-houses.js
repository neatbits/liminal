// Husene i landskapet (gen/meadow.js): hvite trehus langs stien med døra mot den, en grussti fra døra, vinduer rundt (det ekte
// vinduet vender inn, core/windows.js; utsiden får et vindu som gjenstand), lamper og møbler i stua og soverommet, hage med
// stakittgjerde og en grind der stien går ut. Saltaket legges på av world/house-roofs.js; møblene av gen/meadow-furnish.js. Gjerdet
// langs kanten av feltet er en del av landskapet (world/outdoor-fence.js). Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { FINISH } from '../core/zones.js';
import { DOOR, setDoor } from '../core/doors.js';
import { paintWindows, windowInfo } from '../core/windows.js';
import { tryPlace, facingIndex, furnishRoom, walkable, ROOMS } from './meadow-furnish.js';

export { tryPlace, yardThings } from './meadow-furnish.js';

export const PATH_W = 2; // ruter
const YARD = 2; // ruter hage rundt huset, innenfor gjerdet
const MARGIN = 3; // fra kanten av feltet til hagen

const overlap = (a, b, m = 0) => a.fx0 - m <= b.fx1 && b.fx0 - m <= a.fx1 && a.fz0 - m <= b.fz1 && b.fz0 - m <= a.fz1;

/**
 * Hvor husene står: 3–6 etter størrelsen på feltet, ved stien med døra mot den, uten at hagene rører stien, hverandre eller
 * kanten. [{ x0, z0, x1, z1 (veggene), fx0, fz0, fx1, fz1 (hagen), face: [dx, dz] (døra), door: [x, z] }]
 */
export function placeHouses(level, rand, path) {
  const { w, h } = level;
  const count = Math.max(3, Math.min(6, Math.round((w * h) / 1500)));
  const out = [];
  for (let attempt = 0; attempt < 1500 && out.length < count; attempt++) {
    const k = 24 + Math.floor(rand() * Math.max(1, path.length - 48));
    const [px, pz] = path[k];
    const [ax, az] = path[Math.max(0, k - 6)];
    const [bx, bz] = path[Math.min(path.length - 1, k + 6)];
    const side = rand() < 0.5 ? 1 : -1;
    const [nx, nz] = [-(bz - az) * side, (bx - ax) * side];
    const alongX = Math.abs(nz) >= Math.abs(nx); // huset ligger på siden av stien: døra mot ±z, ellers mot ±x
    const face = alongX ? [0, nz > 0 ? -1 : 1] : [nx > 0 ? -1 : 1, 0];
    const wide = 8 + Math.floor(rand() * 4); // langs døra
    const deep = 7 + Math.floor(rand() * 3);
    const gap = PATH_W / 2 + YARD + 2 + Math.floor(rand() * 7); // fra midten av stien til veggen med døra
    let x0, z0;
    if (alongX) {
      x0 = Math.round(px - wide / 2);
      z0 = face[1] < 0 ? Math.round(pz + gap) : Math.round(pz - gap - deep + 1);
    } else {
      z0 = Math.round(pz - wide / 2);
      x0 = face[0] < 0 ? Math.round(px + gap) : Math.round(px - gap - deep + 1);
    }
    const [x1, z1] = alongX ? [x0 + wide - 1, z0 + deep - 1] : [x0 + deep - 1, z0 + wide - 1];
    const house = { x0, z0, x1, z1, fx0: x0 - YARD, fz0: z0 - YARD, fx1: x1 + YARD, fz1: z1 + YARD, face };
    const e = MARGIN + (level.edge ?? 0); // Noclip: gangene inn og ut ligger i kantene (gen/zones.js)
    if (house.fx0 < e || house.fz0 < MARGIN || house.fx1 > w - 1 - e || house.fz1 > h - 1 - MARGIN) continue;
    if (out.some((o) => overlap(o, house, 2))) continue;
    if (yardTouchesPath(level, house)) continue;
    // Døra midt på veggen mot stien (litt til siden), ikke ved hjørnene.
    const span = alongX ? [x0 + 2, x1 - 2] : [z0 + 2, z1 - 2];
    const along = span[0] + Math.floor(rand() * (span[1] - span[0] + 1));
    const wall = face[0] ? (face[0] < 0 ? x0 : x1) : face[1] < 0 ? z0 : z1;
    house.door = alongX ? [along, wall] : [wall, along];
    out.push(house);
  }
  return out;
}

function yardTouchesPath(level, house) {
  for (let z = house.fz0 - 1; z <= house.fz1 + 1; z++) {
    for (let x = house.fx0 - 1; x <= house.fx1 + 1; x++) if (level.finish[z * level.w + x] === FINISH.TILES) return true;
  }
  return false;
}

/** Bygger huset: vegger, dør, skillevegg, vinduer, lamper, møbler og stien fra døra til hovedstien. */
export function buildHouse(level, rand, house, all = [house]) {
  const { w } = level;
  const { x0, z0, x1, z1 } = house;
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) {
      const i = z * w + x;
      level.tiles[i] = x === x0 || x === x1 || z === z0 || z === z1 ? TILE.WALL : TILE.FLOOR;
      level.finish[i] = 0;
      level.floors[i] = level.tiles[i] === TILE.FLOOR ? Math.round(house.floor * 10) : 0;
      // Takhøyden inne regnes fra gulvet i huset (ellers fikk et hus på en hevet tomt bare 2,1 m under taket).
      level.ceilings[i] = level.tiles[i] === TILE.FLOOR && house.floor > 0 ? Math.round((house.floor + level.height) * 10) : 0;
    }
  }
  const [dx, dz] = house.door;
  level.tiles[dz * w + dx] = TILE.DOOR;
  level.floors[dz * w + dx] = Math.round(house.floor * 10);
  setDoor(level, dx, dz, DOOR.CLOSED);
  const rooms = partition(level, rand, house);
  walkway(level, house, all);
  windowsAround(level, rand, house);
  const before = level.objects.length;
  for (const [kind, r] of rooms) {
    level.lights[Math.floor((r.z0 + r.z1) / 2) * w + Math.floor((r.x0 + r.x1) / 2)] = LIGHT.ON;
    furnishRoom(level, rand, r, ROOMS[kind]);
  }
  // Står noe slik at man ikke kommer rundt i huset, tas det sist satte ut igjen.
  while (level.objects.length > before && !walkable(level, house)) level.objects = level.objects.slice(0, -1);
}

/** En skillevegg på tvers av den lange siden når huset er langt nok: stue og soverom. Returnerer [[type, rektangel], …]. */
function partition(level, rand, house) {
  const { x0, z0, x1, z1 } = house;
  const inner = { x0: x0 + 1, z0: z0 + 1, x1: x1 - 1, z1: z1 - 1 };
  const alongX = x1 - x0 >= z1 - z0;
  const [lo, hi] = alongX ? [inner.x0, inner.x1] : [inner.z0, inner.z1];
  if (hi - lo + 1 < 7) return [['living', inner]];
  const door = alongX ? house.door[0] : house.door[1];
  const options = [];
  for (let p = lo + 3; p <= hi - 3; p++) if (Math.abs(p - door) > 1) options.push(p);
  if (!options.length) return [['living', inner]];
  const p = options[Math.floor(rand() * options.length)];
  const [a0, a1] = alongX ? [inner.z0, inner.z1] : [inner.x0, inner.x1];
  const gapAt = a0 + 1 + Math.floor(rand() * Math.max(1, a1 - a0 - 1));
  for (let a = a0; a <= a1; a++) {
    const [x, z] = alongX ? [p, a] : [a, p];
    level.tiles[z * level.w + x] = a === gapAt ? TILE.DOOR : TILE.WALL;
    if (a === gapAt) setDoor(level, x, z, DOOR.AJAR);
  }
  const first = alongX ? { ...inner, x1: p - 1 } : { ...inner, z1: p - 1 };
  const second = alongX ? { ...inner, x0: p + 1 } : { ...inner, z0: p + 1 };
  const area = (r) => (r.x1 - r.x0 + 1) * (r.z1 - r.z0 + 1);
  const front = (r) => house.door[0] >= r.x0 - 1 && house.door[0] <= r.x1 + 1 && house.door[1] >= r.z0 - 1 && house.door[1] <= r.z1 + 1;
  // Stua er rommet med inngangsdøra (det største om begge har den).
  const living = front(first) && (!front(second) || area(first) >= area(second)) ? first : second;
  return [['living', living], ['bedroom', living === first ? second : first]];
}

/**
 * Grusstien fra døra: rett ut gjennom hagen til grinden (midt på gjerdet mot stien, aldri i et hjørne), og derfra korteste vei
 * til hovedstien utenom hagene.
 */
function walkway(level, house, yards) {
  const { w, h } = level;
  const [fx, fz] = house.face;
  let [x, z] = house.door;
  for (let k = 0; k <= YARD; k++) {
    [x, z] = [x + fx, z + fz];
    level.finish[z * w + x] = FINISH.TILES;
  }
  house.gate = { x: x - fx, z: z - fz, dx: fx, dz: fz };
  const startI = z * w + x;
  const prev = new Int32Array(w * h).fill(-1);
  prev[startI] = startI;
  const queue = [startI];
  const inYard = (cx, cz) => yards.some((y) => cx >= y.fx0 && cx <= y.fx1 && cz >= y.fz0 && cz <= y.fz1);
  let goal = -1;
  for (let k = 0; k < queue.length && goal < 0; k++) {
    const i = queue[k];
    const [cx, cz] = [i % w, Math.floor(i / w)];
    // Rett fram først, så til sidene.
    for (const [ddx, ddz] of [[fx, fz], [fz, fx], [-fz, -fx], [-fx, -fz]]) {
      const [nx, nz] = [cx + ddx, cz + ddz];
      if (nx < 2 + (level.edge ?? 0) || nz < 2 || nx > w - 3 - (level.edge ?? 0) || nz > h - 3) continue;
      const j = nz * w + nx;
      if (prev[j] >= 0 || level.tiles[j] !== TILE.FLOOR || inYard(nx, nz)) continue;
      prev[j] = i;
      if (level.finish[j] === FINISH.TILES) {
        goal = j;
        break;
      }
      queue.push(j);
    }
  }
  for (let i = goal; i >= 0 && i !== startI; i = prev[i]) level.finish[i] = FINISH.TILES;
}

/** Vinduer i veggene (ikke i hjørnene eller ved dørene), med et vindu som gjenstand på utsiden. */
function windowsAround(level, rand, house) {
  const { w } = level;
  const { x0, z0, x1, z1 } = house;
  const cells = [];
  for (let x = x0 + 1; x < x1; x++) cells.push([x, z0, 0, -1], [x, z1, 0, 1]);
  for (let z = z0 + 1; z < z1; z++) cells.push([x0, z, -1, 0], [x1, z, 1, 0]);
  const nearDoor = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]].some(([a, b]) => level.tiles[(z + b) * w + x + a] === TILE.DOOR);
  for (const [x, z, ox, oz] of cells) {
    if ((x + z) % 2 || rand() < 0.3 || nearDoor(x, z)) continue;
    // Ikke der skilleveggen møter ytterveggen (veggen inne fortsetter rett bak).
    if (level.tiles[(z - oz) * w + x - ox] !== TILE.FLOOR) continue;
    if (!paintWindows(level, [[x, z]], true) || !windowInfo(level, x, z)) continue;
    tryPlace(level, { id: 'housewindow', x: x + ox, z: z + oz, rot: facingIndex(ox, oz) });
  }
}

/**
 * Gjerdet rundt hagen: på kanten av hagen, med grind der stien går ut (object-pose.js: edge). Hver side er ett strekk (delt ved
 * grinden) av biter på tre meter og resten på én, så rommet ikke fylles opp med gjerdebiter (MAX_OBJECTS).
 */
export function yardFence(level, house) {
  const { fx0, fz0, fx1, fz1, gate: g } = house;
  // [første rute, retning langs siden, lengde, utover]
  const sides = [[[fx0, fz0], [1, 0], fx1 - fx0 + 1, [0, -1]], [[fx0, fz1], [1, 0], fx1 - fx0 + 1, [0, 1]],
    [[fx0, fz0], [0, 1], fz1 - fz0 + 1, [-1, 0]], [[fx1, fz0], [0, 1], fz1 - fz0 + 1, [1, 0]]];
  for (const [[x0, z0], [dx, dz], len, [ox, oz]] of sides) {
    let run = [];
    for (let k = 0; k <= len; k++) {
      const [x, z] = [x0 + dx * k, z0 + dz * k];
      const gap = k === len || (g && g.x === x && g.z === z && g.dx === ox && g.dz === oz);
      if (!gap) run.push([x, z]);
      else {
        fenceRun(level, run, ox, oz);
        run = [];
      }
    }
  }
}

/** Gjerdebiter langs rutene i strekket, på kanten (ox, oz), forsiden inn: tre meter så langt det rekker, så én. */
function fenceRun(level, cells, ox, oz) {
  const rot = facingIndex(-ox, -oz);
  let k = 0;
  for (; k + 3 <= cells.length; k += 3) {
    const [x, z] = cells[k + 1];
    if (cells.slice(k, k + 3).every(([cx, cz]) => level.tiles[cz * level.w + cx] === TILE.FLOOR)) {
      level.objects = [...level.objects, { id: 'picketfence3', x, z, rot }];
    } else for (const [cx, cz] of cells.slice(k, k + 3)) fence(level, cx, cz, rot);
  }
  for (; k < cells.length; k++) fence(level, cells[k][0], cells[k][1], rot);
}

/**
 * En gjerdebit på én meter. Gjerdene settes før alt annet utendørs, der ingenting står (husene har to ruter hage rundt seg), så de
 * legges rett inn uten å prøve dem mot de andre gjenstandene.
 */
function fence(level, x, z, rot) {
  if (level.tiles[z * level.w + x] !== TILE.FLOOR) return;
  level.objects = [...level.objects, { id: 'picketfence', x, z, rot }];
}