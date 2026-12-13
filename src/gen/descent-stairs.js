// Trappene i The Descent (gen/descent.js): hvert nivå begynner øverst i en trapp som kommer ned fra en sjakt i taket – man
// har nettopp gått ned fra nivået over – og utgangene er trappeoppganger ned: dørene til ingensteds blir ståldører med en trapp
// bak som forsvinner ned i mørket (view3d/descent-stairs.js tegner dem og fører en ned). Gulvet kan ikke gå under null, så
// trappen ned ligger bak veggen og ses bare gjennom døren. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { HEADROOM, topFloorAt } from '../core/heights.js';
import { DOOR, doorInfo } from '../core/doors.js';
import { objectsAt } from '../core/objects.js';
import { placeStairs } from '../core/stairs.js';
import { yawFromDir } from '../core/spawn.js';
import { exitCandidate } from './exits.js';
import { reachableCells } from './tapes.js';

/**
 * RUN: ruter i trappen ned fra taket (STAIR_RISE hver: 2,4 m), WIDTH: bredden, LANDING: fritt gulv nedenfor trappen,
 * SHAFT: så mye høyere enn hodehøyden sjakten over trappen går (den forsvinner opp i mørket), EXIT_GAP: minste avstand (m)
 * fra toppen av trappen til en utgang. WELL: ruter bak en utgang som trappeoppgangen ned går gjennom (view3d/descent-stairs.js
 * STAIRWELL: 12 trinn à 0,3 m og reposet, 5,9 m), og som må være massiv vegg.
 */
export const DESCENT_STAIRS = { RUN: 4, WIDTH: 2, LANDING: 2, SHAFT: 1.2, EXIT_GAP: 6, WELL: 6 };
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const plain = (level, x, z) => getTile(level, x, z) === TILE.FLOOR && topFloorAt(level, x, z) === 0 && !objectsAt(level, x, z).length;
const nearDoor = (level, x, z) => DIRS.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.DOOR);

/**
 * Trappen ned fra taket kan stå med toppen mot veggen i (x, z) og gå ned i retningen (dx, dz)? Rutene (WIDTH bredt) må være
 * tomt gulv i høyde 0, med vegg bak toppen og fritt gulv nedenfor, og ingen dør inntil. Returnerer { top, bottom, lanes } eller null.
 */
export function stairSpot(level, x, z, [dx, dz], { RUN, WIDTH, LANDING } = DESCENT_STAIRS) {
  const lanes = Array.from({ length: WIDTH }, (_, j) => j); // som core/stairs.js stairCells: banene til høyre for aksen
  const side = (k, j) => (dx ? [x + dx * k, z + j] : [x + j, z + dz * k]);
  for (const j of lanes) {
    const [bx, bz] = side(-1, j);
    if (getTile(level, bx, bz) !== TILE.WALL) return null; // vegg bak toppen: trappen kommer ned gjennom taket
    for (let k = 0; k < RUN + LANDING; k++) {
      const [cx, cz] = side(k, j);
      if (cx <= 0 || cz <= 0 || cx >= level.w - 1 || cz >= level.h - 1 || !plain(level, cx, cz) || nearDoor(level, cx, cz)) return null;
    }
  }
  return { top: side(0, 0), bottom: side(RUN - 1, 0), lanes };
}

/**
 * Legger trappen ned fra taket nær startpunktet og flytter starten øverst i den, med blikket ned trappen. Taket over trappen
 * løftes til en sjakt. Utganger (dører til ingensteds) må ligge minst EXIT_GAP unna. Returnerer { x, z, dir, cells } eller null
 * (ingen plass: da er starten som før).
 */
export function arrivalStair(level, opts = DESCENT_STAIRS) {
  const { RUN, WIDTH, SHAFT, EXIT_GAP } = opts;
  const exits = [];
  for (let i = 0; i < level.tiles.length; i++) if (level.tiles[i] === TILE.DOOR && doorInfo(level, i % level.w, Math.floor(i / level.w))?.oneSided) exits.push([i % level.w, Math.floor(i / level.w)]);
  const from = level.spawn ?? { x: level.w / 2, z: level.h / 2 };
  let best = null;
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      if (getTile(level, x, z) !== TILE.FLOOR) continue;
      for (const dir of DIRS) {
        if (getTile(level, x - dir[0], z - dir[1]) !== TILE.WALL) continue;
        const d = Math.hypot(x + 0.5 - from.x, z + 0.5 - from.z);
        if (best && d >= best.d) continue;
        if (exits.some(([ex, ez]) => Math.hypot(ex - x, ez - z) < EXIT_GAP)) continue;
        const spot = stairSpot(level, x, z, dir, opts);
        if (spot) best = { d, spot, dir };
      }
    }
  }
  if (!best) return null;
  const { spot, dir } = best;
  // core/stairs.js: fra bunnen (a) til toppen (b); med vegg bak toppen stiger den STAIR_RISE per rute.
  placeStairs(level, spot.bottom, spot.top, WIDTH);
  const cells = [];
  for (let k = 0; k < RUN; k++) {
    for (const j of spot.lanes) {
      const [cx, cz] = dir[0] ? [spot.top[0] + dir[0] * k, spot.top[1] + j] : [spot.top[0] + j, spot.top[1] + dir[1] * k];
      const i = cz * level.w + cx;
      cells.push([cx, cz]);
      level.ceilings[i] = Math.max(level.ceilings[i], Math.round((topFloorAt(level, cx, cz) + HEADROOM + SHAFT) * 10));
      level.lights[i] = 0; // sjakten er mørk: man kom ned fra et sted uten lys
    }
  }
  // Midt i trappens bredde, på det øverste trinnet, med blikket ned.
  const across = (WIDTH - 1) / 2 + 0.5;
  const [sx, sz] = dir[0] ? [spot.top[0] + 0.5, spot.top[1] + across] : [spot.top[0] + across, spot.top[1] + 0.5];
  level.spawn = { x: sx, z: sz, a: yawFromDir(dir[0], dir[1]) };
  level.arrivalStair = { x: sx, z: sz, dir };
  return { x: sx, z: sz, dir, cells };
}

/**
 * Får trappeoppgangen bak døren (x, z) plass, inn i veggen i retningen out? Rutene den går gjennom – og én til hver side, for
 * veggene dens – må være vegg eller utenfor kartet, uten vinduer eller formede hjørner (ellers stikker den inn i et rom eller ses).
 */
export function wellFits(level, x, z, [dx, dz], depth = DESCENT_STAIRS.WELL) {
  for (let k = 1; k <= depth; k++) {
    for (let j = -1; j <= 1; j++) {
      const [cx, cz] = dx ? [x + dx * k, z + j] : [x + j, z + dz * k];
      if (getTile(level, cx, cz) !== TILE.WALL) return false;
      const inside = cx >= 0 && cz >= 0 && cx < level.w && cz < level.h;
      if (inside && ((level.meta[cz * level.w + cx] & 1) || level.corners?.[cz * level.w + cx])) return false;
    }
  }
  return true;
}

/**
 * Utganger i stedet for de som ikke fikk trapp: der trappen får plass, man når dem fra starten, langt fra den og fra hverandre.
 * Returnerer antallet som ble satt inn.
 */
function moveExits(level, kept, count) {
  const spawn = level.spawn ?? { x: level.w / 2, z: level.h / 2 };
  const reach = reachableCells(level, spawn.x, spawn.z);
  const placed = [...kept];
  for (let n = 0; n < count; n++) {
    let best = null;
    for (let z = 0; z < level.h; z++) {
      for (let x = 0; x < level.w; x++) {
        if (!exitCandidate(level, x, z)) continue;
        const [fx, fz] = DIRS.map(([dx, dz]) => [x + dx, z + dz]).find(([a, b]) => getTile(level, a, b) !== TILE.WALL);
        if (!reach[fz * level.w + fx] || !wellFits(level, x, z, [x - fx, z - fz])) continue;
        const fromSpawn = Math.hypot(x + 0.5 - spawn.x, z + 0.5 - spawn.z);
        if (fromSpawn < DESCENT_STAIRS.EXIT_GAP + 2) continue;
        const score = Math.min(fromSpawn, ...placed.map(([px, pz]) => Math.hypot(px - x, pz - z)));
        if (!best || score > best.score) best = { x, z, score };
      }
    }
    if (!best) return n;
    const i = best.z * level.w + best.x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = 0;
    level.meta[i] = DOOR.CLOSED;
    placed.push([best.x, best.z]);
  }
  return count;
}

/**
 * Dørene til ingensteds blir trappeoppganger ned: level.downStairs = [{ x, z, out: [dx, dz], hinge, i }] (out: inn i veggen,
 * dit trappen går). Døren står i rutenettet som før (lukket: den stenger, og kassettjakten låser den), men 3D-bygget tegner
 * ikke bladet (world/doors.js, level.ownLeaves): view3d/descent-stairs.js har sitt eget, som går opp.
 */
export function stairExits(level) {
  const exits = () => {
    const found = [];
    for (let i = 0; i < level.tiles.length; i++) {
      if (level.tiles[i] !== TILE.DOOR) continue;
      const info = doorInfo(level, i % level.w, Math.floor(i / level.w));
      if (!info?.oneSided || info.state === DOOR.NONE) continue;
      const away = -info.side; // bladet slår ut mot rommet (side): trappen går motsatt vei
      found.push({ x: info.x, z: info.z, i, out: info.pz ? [0, away] : [away, 0], hinge: info.hinge, pz: info.pz, meta: level.meta[i] });
    }
    return found;
  };
  // En utgang i en tynn innervegg ville fått trappen inn i rommet bak: den blir vegg, og en ny settes der trappen får plass.
  // Finnes det ikke plass andre steder, står den der den sto (heller en trapp som stikker inn bak veggen enn ingen utgang).
  const all = exits();
  const misfit = all.filter((s) => !wellFits(level, s.x, s.z, s.out));
  for (const s of misfit) [level.tiles[s.i], level.meta[s.i]] = [TILE.WALL, 0];
  const moved = misfit.length ? moveExits(level, all.filter((s) => !misfit.includes(s)).map((s) => [s.x, s.z]), misfit.length) : 0;
  for (const s of misfit.slice(moved)) [level.tiles[s.i], level.meta[s.i]] = [TILE.DOOR, s.meta];
  const out = exits();
  level.downStairs = out;
  level.ownLeaves = new Set(out.map((s) => s.i));
  // Veggen bak døråpningen står ikke: der begynner trappen (world/surfaces.js, «x,z,dx,dz»).
  level.openBacks = new Set(out.map((s) => `${s.x},${s.z},${s.out[0]},${s.out[1]}`));
  return out;
}
