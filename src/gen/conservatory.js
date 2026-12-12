// Vinterhagen (et sjeldent nivå, gen/rare-levels.js; temaet `conservatory` i core/themes-new.js): en fuktig,
// tilgrodd botanisk hall under glasskuppel (atrium: true) med mosegrodd skifer, grunne speildammer, steinbroer,
// hevede plantebed fulle av palmer og trær, smijernsfargede søyler og hagebenker i disig dagslys. Ren logikk.
import { createLevel, TILE, LIGHT } from '../core/level.js';
import { autoLights, rectIndices } from '../core/ops.js';
import { fillZone, FINISH } from '../core/zones.js';
import { paintWindows } from '../core/windows.js';
import { DOOR } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { objectFits } from '../core/objects.js';
import { getTheme } from '../core/themes.js';
import { fillInterior, fillRect } from './util.js';
import { exitCandidate } from './exits.js';
import { scaled } from './sizes.js';

export const CONSERVATORY_THEME = 'conservatory';
const BED_H = 0.4; // m: under GUARD_DROP, så bedene får en lav steinkant uten rekkverk
const SINK = { pottedtree: 0.72, pottedpalm: 0.62, palmplant: 0.4, leafyplant: 0.38, slimplant: 0.34, yucca: 0.34, pothos: 0.25 };
const LUSH = ['pottedtree', 'pottedpalm', 'palmplant', 'leafyplant', 'slimplant', 'yucca', 'pothos'];

/** Bygger vinterhagen med startpunkt i vest. margin: ruter i hver ende til Noclip-gangene. */
export function conservatoryLevel(rand, name, scale = 1, { margin = 0 } = {}) {
  const w = scaled(48 + Math.floor(rand() * 2) * 6, scale, 36) + 2 * margin;
  const h = scaled(34 + Math.floor(rand() * 2) * 4, scale, 28);
  const level = createLevel({ theme: CONSERVATORY_THEME, w, h, name });
  fillInterior(level);
  level.sky = 'overcast'; // fuktig, blekt dagslys gjennom glasskuppelen
  const x0 = 1 + margin;
  const x1 = w - 2 - margin;
  const [cx, cz] = [Math.floor((x0 + x1) / 2), Math.floor(h / 2)];
  // Sentral speildam (5 × 5) med viktoriansk paviljong midt i, og to sidekanaler med steinbroer over.
  const center = { x0: cx - 2, z0: cz - 2, x1: cx + 2, z1: cz + 2 };
  pool(level, center, 0.4);
  const span = Math.max(4, Math.floor((x1 - x0 - 14) / 2));
  for (const [ax, bx] of [[x0 + 4, cx - 5], [cx + 4, x1 - 4]]) {
    if (bx - ax < 3) continue;
    pool(level, { x0: ax, z0: 5, x1: bx, z1: 7 }, 0.35);
    pool(level, { x0: ax, z0: h - 8, x1: bx, z1: h - 6 }, 0.35);
    // Steinbro midt over hver sidekanal.
    const bxMid = Math.floor((ax + bx) / 2);
    fillRect(level, bxMid, 5, bxMid + 1, 7, TILE.FLOOR);
    fillRect(level, bxMid, h - 8, bxMid + 1, h - 6, TILE.FLOOR);
  }
  // Søylerader langs den brede midtgangen.
  for (let x = x0 + 4; x <= x1 - 4; x += Math.max(5, Math.floor(span / 2))) {
    if (Math.abs(x - cx) <= 3) continue;
    for (const z of [cz - 4, cz + 4]) {
      if (z > 2 && z < h - 3 && level.tiles[z * w + x] === TILE.FLOOR) fillRect(level, x, z, x, z, TILE.PILLAR);
    }
  }
  // Glassvegger med smijernssprosser langs nord- og sørveggen så disig dagslys strømmer inn fra sidene.
  const glass = [];
  for (let x = x0 + 2; x <= x1 - 2; x++) if ((x - x0) % 5 !== 0) glass.push([x, 0], [x, h - 1]);
  paintWindows(level, glass, true);
  // Viktorianske smijernsbuer i taket på tvers av hele hallen.
  const archSpan = Math.min(20, h - 6);
  for (let x = x0 + 4; x <= x1 - 4; x += 6) {
    if (level.tiles[cz * w + x] === TILE.FLOOR) put(level, { id: 'conservatoryarch', x, z: cz, rot: 1, v: archSpan });
  }
  autoLights(level, { spacing: getTheme(CONSERVATORY_THEME).lightSpacing, rand, broken: 0.04 });
  for (let i = 0; i < level.tiles.length; i++) if (level.tiles[i] === TILE.PILLAR || level.tiles[i] === TILE.WATER) level.lights[i] = LIGHT.NONE;
  // Sentral paviljong midt i speildammen og to mosegrodde steinfontener i sidebassengene (inWater: true).
  put(level, { id: 'gazebo', x: cx, z: cz, rot: 0 });
  if (cx - 5 - (x0 + 4) >= 6) {
    put(level, { id: 'fountain', x: x0 + 6, z: 6, rot: 0 });
    put(level, { id: 'fountain', x: x1 - 6, z: h - 7, rot: 0 });
  }
  plantGarden(level, rand, { x0, x1, h, cx, cz, center });
  level.spawn = { x: x0 + 1.5, z: cz + 0.5, a: yawFromDir(1, 0) };
  for (const [x, z] of [[w - 1, cz], [w - 1, 3], [0, h - 4], [w - 1, h - 4]]) {
    if (!exitCandidate(level, x, z)) continue;
    const i = z * w + x;
    level.tiles[i] = TILE.DOOR;
    level.lights[i] = LIGHT.NONE;
    level.meta[i] = DOOR.CLOSED;
  }
  return level;
}

function pool(level, r, depth) {
  fillRect(level, r.x0, r.z0, r.x1, r.z1, TILE.WATER);
  fillZone(level, 'depth', rectIndices(level, r), depth);
}

/** Planter en tett, frodig vinterhage med langbed, hjørnebed, hagelykter, drivhusbord og benker vendt mot paviljongen. */
function plantGarden(level, rand, { x0, x1, h, cx, cz, center }) {
  // Tette langbed langs nord- og sørveggen, med plantebord innimellom.
  for (const z of [2, h - 4]) {
    for (let x = x0 + 3, n = 0; x + 4 <= x1 - 3; x += 6, n++) {
      if (n % 3 === 2) {
        put(level, { id: 'pottingbench', x: x + 2, z: z === 2 ? 2 : h - 3, rot: z === 2 ? 0 : 2 });
        continue;
      }
      if (!bed(level, { x0: x, z0: z, x1: x + 4, z1: z + 1 })) continue;
      for (let k = 0; k < 5; k++) plant(level, LUSH[Math.floor(rand() * LUSH.length)], x + k, z + (k % 2));
      plant(level, rand() < 0.5 ? 'pottedpalm' : 'pottedtree', x + 1, z + 1);
      plant(level, rand() < 0.5 ? 'pottedtree' : 'pottedpalm', x + 3, z);
    }
  }
  // Tette mellombed langs midtgangen på hver side av midttorget.
  for (const x of [x0 + 6, x0 + 13, x1 - 13, x1 - 6]) {
    if (Math.abs(x - cx) < 6) continue;
    for (const z of [cz - 3, cz + 2]) {
      if (!bed(level, { x0: x, z0: z, x1: x + 2, z1: z + 1 })) continue;
      plant(level, rand() < 0.5 ? 'pottedpalm' : 'pottedtree', x + 1, z);
      plant(level, 'leafyplant', x, z + 1);
      plant(level, 'pothos', x + 2, z + 1);
    }
  }
  // Fire store hjørnebed med høye palmer og varme støpejernslykter rundt paviljongen.
  for (const [bx, bz] of [[center.x0 - 3, center.z0 - 3], [center.x1 + 2, center.z0 - 3], [center.x0 - 3, center.z1 + 2], [center.x1 + 2, center.z1 + 2]]) {
    if (bed(level, { x0: bx, z0: bz, x1: bx + 1, z1: bz + 1 })) {
      plant(level, 'pottedpalm', bx, bz);
      plant(level, 'pottedtree', bx + 1, bz);
      plant(level, 'leafyplant', bx, bz + 1);
      plant(level, 'yucca', bx + 1, bz + 1);
    }
  }
  for (const [lx, lz] of [[center.x0 - 1, center.z0 - 1], [center.x1 + 1, center.z0 - 1], [center.x0 - 1, center.z1 + 1], [center.x1 + 1, center.z1 + 1], [x0 + 5, cz - 2], [x1 - 5, cz + 2]]) {
    put(level, { id: 'gardenlamp', x: lx, z: lz, rot: 0 });
  }
  // Parkbenker på tvers av midttorget vendt mot paviljongen og speildammen.
  put(level, { id: 'gardenbench', x: cx, z: center.z0 - 2, rot: 0 });
  put(level, { id: 'gardenbench', x: cx, z: center.z1 + 2, rot: 2 });
  put(level, { id: 'gardenbench', x: center.x0 - 2, z: cz, rot: 3 });
  put(level, { id: 'gardenbench', x: center.x1 + 2, z: cz, rot: 1 });
}

function bed(level, r) {
  const cells = rectIndices(level, r);
  if (cells.some((i) => level.tiles[i] !== TILE.FLOOR || level.floors[i])) return false;
  for (const i of cells) {
    level.floors[i] = Math.round(BED_H * 10);
    level.finish[i] = FINISH.LAWN;
  }
  return true;
}

function plant(level, id, x, z) {
  return put(level, { id, x, z, rot: (x * 5 + z * 3) % 4, lift: -(SINK[id] ?? 0.3) });
}

function put(level, o) {
  const t = level.tiles[o.z * level.w + o.x];
  if (t !== TILE.FLOOR && !((o.id === 'gazebo' || o.id === 'fountain') && t === TILE.WATER)) return false;
  const next = [...level.objects, o];
  if (!objectFits({ ...level, objects: next }, o, next)) return false;
  level.objects = next;
  return true;
}
