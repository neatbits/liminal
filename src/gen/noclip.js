// Noclip (view3d/noclip.js): en helt vanlig møbelbutikk med et lager bak, og en firkant tegnet på lagerveggen som man
// kan gå gjennom – inn i Level 0. Derfra går det bare innover, og det blir rarere jo lenger inn man kommer. Butikken er
// fast oppsatt, så den er lik hver gang. Ren logikk.
import { TILE, LIGHT, getTile, createLevel } from '../core/level.js';
import { autoLights } from '../core/ops.js';
import { DOOR, setDoor } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { paintWindows } from '../core/windows.js';
import { objectsAt } from '../core/objects.js';
import { fillRect } from './util.js';
import { mulberry32 } from '../core/rng.js';

export const NOCLIP = {
  PUSH: 0.6, // s man må lene seg mot veggen før man glir gjennom
  REACH: 0.45, // m fra veggen (man står ca. 0,3 m unna når man går inn i den)
  MARK: 'noclipmark',
};

const [W, H] = [34, 26];
const BACK = 16; // veggen mellom butikken og lageret
const STAFF = 7; // veggen mellom lageret og personaltoalettet

/** Utstillingene: [id, x, z, rot]. Stuer, et soverom, en spisestue, et hjemmekontor og planter. */
const SHOWROOM = [
  ['sofa', 5, 13, 2], ['table', 5, 11, 0], ['tvbench', 5, 9, 0], ['armchair', 8, 11, 1], ['pottedplant', 2, 14, 1],
  ['double_bed', 13, 14, 2], ['nightstand', 11, 15, 2], ['nightstand', 15, 15, 2], ['desklamp', 11, 15, 2],
  ['table', 20, 12, 1], ['woodenchair', 19, 12, 3], ['woodenchair', 21, 12, 1], ['pottedplant', 23, 14, 3],
  ['desk2', 4, 4, 0], ['officechair', 4, 5, 2], ['bookshelf', 1, 7, 3], ['bookshelf', 1, 10, 3],
  ['pottedplant', 10, 2, 0], ['yucca', 16, 7, 0], ['armchair', 23, 8, 0], ['armchair', 27, 8, 0], ['pottedplant', 25, 8, 0],
  ['counter', 28, 5, 0], ['counter', 30, 5, 0], ['register', 28, 5, 2], ['cashier', 28, 4, 0], ['clock', 16, 15, 2],
  // Det klassiske settet ved vinduene: sofa, salongbord og to lenestoler som vender mot bordet.
  ['classicsofa', 20, 3, 0], ['classictable', 20, 5, 0], ['classicarmchair', 18, 5, 3], ['classicarmchair', 22, 5, 1],
];
const STAFFROOM = [['toilet', 2, 24, 2], ['sink', 4, 24, 2], ['mirror', 4, 24, 2]];
/**
 * Lageret (x 8–32, z 17–24): møbler som venter på å komme ut i butikken, langs veggene og i en rekke på midten. Ganger
 * fri fra døren (x 25–27) ned til gangen bak (z 21–22) og bort til firkanten (x 19–21 innerst), og ved døren til toalettet.
 */
const STOREROOM = [
  // Innerst, med ryggen mot veggen.
  ['double_bed', 9, 23, 2], ['sofa', 12, 24, 2], ['classicsofa', 15, 24, 2], ['pottedtree', 17, 24, 2],
  ['double_bed', 23, 23, 2], ['sofa', 28, 24, 2], ['classicsofa', 31, 24, 2],
  // Langs veggen mot butikken.
  ['bookshelf', 10, 17, 0], ['bookshelf', 12, 17, 0], ['tvbench', 15, 17, 0], ['desk2', 18, 17, 0], ['moderndesk', 21, 17, 0],
  ['yucca', 24, 17, 0], ['bookshelf', 29, 17, 0], ['bookshelf', 31, 17, 0],
  // Midtrekka: bord med stoler, lenestoler og nattbord som står tett.
  ['table', 11, 20, 0], ['desklamp', 11, 20, 0], ['woodenchair', 10, 19, 0], ['woodenchair', 12, 19, 0],
  ['woodenchair', 14, 19, 0], ['woodenchair', 15, 19, 0], ['woodenchair', 14, 20, 0], ['woodenchair', 15, 20, 0],
  ['armchair', 17, 20, 1], ['classicarmchair', 18, 20, 3], ['classictable', 20, 20, 0], ['classicarmchair', 22, 20, 1],
  ['nightstand', 23, 19, 0], ['nightstand', 24, 19, 0], ['nightstand', 23, 20, 0],
  ['classictable', 29, 20, 0], ['armchair', 28, 19, 2], ['armchair', 30, 19, 2], ['officechair', 31, 20, 3], ['palmplant', 32, 22, 3],
];

/** Den vanlige butikken. level.noclip = { x, z, dx, dz }: ruten foran firkanten og retningen mot veggen. */
export function storeLevel() {
  const level = createLevel({ theme: 'store', w: W, h: H, height: 3.2, name: 'The Store' });
  fillRect(level, 1, 1, W - 2, BACK - 1, TILE.FLOOR);
  fillRect(level, 1, BACK + 1, W - 2, H - 2, TILE.FLOOR);
  fillRect(level, STAFF, BACK + 1, STAFF, H - 2, TILE.WALL);
  for (const [x, z] of [[26, BACK], [STAFF, 21]]) {
    fillRect(level, x, z, x, z, TILE.DOOR);
    setDoor(level, x, z, DOOR.CLOSED);
  }
  paintWindows(level, Array.from({ length: W - 4 }, (_, k) => [k + 2, 0]), true);
  level.sky = 'day';
  autoLights(level, { spacing: 3, state: LIGHT.ON });
  level.objects = [...SHOWROOM, ...STAFFROOM, ...STOREROOM].map(([id, x, z, rot]) => ({ id, x, z, rot }));
  const mark = { x: 20, z: H - 2, dx: 0, dz: 1 };
  level.objects.push({ id: NOCLIP.MARK, x: mark.x, z: mark.z, rot: 2 });
  level.noclip = mark;
  level.spawn = { x: W / 2 + 0.5, z: 3.5, a: yawFromDir(0, 1) };
  return level;
}

/** Der man kommer ut i butikken igjen: foran firkanten, med ryggen mot den. */
export const storeReturn = (level) => ({ x: level.noclip.x + 0.5, z: level.noclip.z + 0.5 - level.noclip.dz * 0.4, a: yawFromDir(-level.noclip.dx, -level.noclip.dz) });

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const ROT = { '0,1': 0, '-1,0': 1, '0,-1': 2, '1,0': 3 }; // forsiden (FACING) for en veggretning motsatt (dx, dz)

/**
 * Firkanten på veggen på det første nivået, så man kan gå tilbake: på en vegg nær startpunktet, og man står foran den
 * med ryggen mot. Returnerer false når det ikke finnes noen ledig vegg (da går man bare videre).
 */
export function markWall(level) {
  const start = [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  const seen = new Set([start.join()]);
  const queue = [start];
  for (let k = 0; k < queue.length && k < 4000; k++) {
    const [x, z] = queue[k];
    if (getTile(level, x, z) !== TILE.FLOOR) continue;
    for (const [dx, dz] of DIRS) {
      const i = (z + dz) * level.w + x + dx;
      if (getTile(level, x + dx, z + dz) !== TILE.WALL || level.meta[i] || level.floors[z * level.w + x] || objectsAt(level, x, z).length) continue;
      if (getTile(level, x - dx, z - dz) !== TILE.FLOOR) continue; // plass til å stå foran
      level.objects = [...level.objects, { id: NOCLIP.MARK, x, z, rot: ROT[`${-dx},${-dz}`] }];
      level.noclip = { x, z, dx, dz };
      level.spawn = { x: x + 0.5 - dx * 0.1, z: z + 0.5 - dz * 0.1, a: yawFromDir(-dx, -dz) };
      return true;
    }
    for (const [dx, dz] of DIRS) {
      const key = `${x + dx},${z + dz}`;
      if (!seen.has(key)) { seen.add(key); queue.push([x + dx, z + dz]); }
    }
  }
  return false;
}

/** Står man helt inntil firkanten og lener seg mot den? walker: { x, z, yaw }. */
export function againstMark(mark, { x, z, yaw }) {
  if (!mark) return false;
  const { x: mx, z: mz, dx, dz } = mark;
  const face = dx ? mx + (dx > 0 ? 1 : 0) : mz + (dz > 0 ? 1 : 0); // veggflaten
  const gap = dx ? (face - x) * dx : (face - z) * dz;
  const side = dx ? Math.abs(z - (mz + 0.5)) : Math.abs(x - (mx + 0.5));
  const facing = -Math.sin(yaw) * dx - Math.cos(yaw) * dz; // blikket mot veggen (Walker: fremover = (−sin, −cos))
  return gap >= 0 && gap < NOCLIP.REACH && side < 0.45 && facing > 0.7;
}

/** Stemningen etter hvor langt inn man er: stille først, så forlatt, så feil. Skikkelsen viser seg, men tar deg aldri. */
export function noclipMood(depth) {
  return depth <= 2 ? 'liminal' : depth <= 5 ? 'abandoned' : 'uncanny';
}

/**
 * Turen man kan fortsette (Continue): { seed, zone (0 = Level 0), themes (temaene i områdene før), distance (m inn ved
 * inngangen til området) }, eller null når den mangler eller er ødelagt. Områdene lages på nytt fra frøet (gen/zones.js),
 * og temaene trengs fordi hvert område velger et annet tema enn det før.
 */
export function noclipResume(records) {
  const r = records?.resume;
  if (!r || typeof r !== 'object') return null;
  const { seed, zone, themes, distance } = r;
  if (!Number.isInteger(seed) || seed < 0 || !Number.isInteger(zone) || zone < 0 || zone > 9999) return null;
  if (!Array.isArray(themes) || themes.length < zone || !themes.slice(0, zone).every((t) => typeof t === 'string')) return null;
  return { seed, zone, themes: themes.slice(0, zone), distance: Number.isFinite(distance) && distance > 0 ? Math.round(distance) : 0 };
}

/** Rekordene med turen lagret (resume = null: ingen tur å fortsette). */
export function withResume(records = {}, resume) {
  const { resume: _, ...rest } = records;
  return resume ? { ...rest, resume } : rest;
}

export const NOCLIP_GRIME = { FROM: 25, SHARE: 0.35, LEVEL: [0.45, 0.7] };

/**
 * Slitasjen i et område i Noclip (world/grime.js): rene områder til og med nivå 25, deretter er omtrent hvert tredje
 * skittent. Fast for frøet og nivået, så et område er like skittent når man går tilbake. Stemningens egen skitt brukes
 * ikke i Noclip.
 */
export function noclipGrime(depth, seed) {
  if (depth <= NOCLIP_GRIME.FROM) return 0;
  const rand = mulberry32((seed ^ Math.imul(depth, 2654435761)) >>> 0);
  if (rand() >= NOCLIP_GRIME.SHARE) return 0;
  const [lo, hi] = NOCLIP_GRIME.LEVEL;
  return lo + (hi - lo) * rand();
}

/** Rekordene: { runs, bestDepth, bestDistance } (meter innover fra veggen i butikken); brevene (letters) følger med. */
export function recordNoclip(records = {}, { depth, distance = 0 }) {
  return { ...records, runs: (records.runs ?? 0) + 1, bestDepth: Math.max(records.bestDepth ?? 0, depth), bestDistance: Math.max(records.bestDistance ?? 0, Math.round(distance)) };
}
