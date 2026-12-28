// Noclip (view3d/noclip.js): en helt vanlig møbelbutikk med et lager bak, og en firkant tegnet på lagerveggen som man
// kan gå gjennom – inn i Level 0. Derfra går det bare innover, og det blir rarere jo lenger inn man kommer. Butikken er
// fast oppsatt, så den er lik hver gang. Ren logikk.
import { TILE, LIGHT, getTile, createLevel } from '../core/level.js';
import { autoLights, rectIndices } from '../core/ops.js';
import { fillZone, FINISH } from '../core/zones.js';
import { DOOR, setDoor } from '../core/doors.js';
import { yawFromDir } from '../core/spawn.js';
import { paintWindows } from '../core/windows.js';
import { objectsAt, objectFits } from '../core/objects.js';
import { fillRect } from './util.js';
import { mulberry32 } from '../core/rng.js';
import { LAST_LEVEL } from './noclip-levels.js';
import { SHOWROOM, CARPETS } from './store-showroom.js';

export const NOCLIP = {
  PUSH: 0.6, // s man må lene seg mot veggen før man glir gjennom
  REACH: 0.45, // m fra veggen (man står ca. 0,3 m unna når man går inn i den)
  MARK: 'noclipmark',
};

const [W, H] = [34, 26];
const BACK = 16; // veggen mellom butikken og lageret
const STAFF = 7; // veggen mellom lageret og personaltoalettet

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
  ['classicarmchair', 17, 20, 1], ['classicarmchair', 18, 20, 3], ['classictable', 20, 20, 0], ['classicarmchair', 22, 20, 1],
  ['nightstand', 23, 19, 0], ['nightstand', 24, 19, 0], ['nightstand', 23, 20, 0],
  ['classictable', 29, 20, 0], ['tubchair', 28, 19, 2], ['tubchair', 30, 19, 2], ['officechair', 31, 20, 3], ['palmplant', 32, 22, 3],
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
  for (const rect of CARPETS) fillZone(level, 'finish', rectIndices(level, rect), FINISH.TILES);
  paintWindows(level, Array.from({ length: W - 4 }, (_, k) => [k + 2, 0]), true);
  level.sky = 'day';
  autoLights(level, { spacing: 3, state: LIGHT.ON });
  level.objects = [...SHOWROOM, ...STAFFROOM, ...STOREROOM].map(([id, x, z, rot]) => ({ id, x, z, rot }));
  const mark = { x: 20, z: H - 2, dx: 0, dz: 1 };
  level.objects.push({ id: NOCLIP.MARK, x: mark.x, z: mark.z, rot: 2 });
  // En krittbit på gulvet rett ved siden av firkanten, inntil veggen (view3d/noclip-chalk.js: E tar den).
  level.objects.push({ id: 'chalkstick', x: mark.x + 1, z: mark.z, rot: 0, off: [-0.25, 0.15] });
  // Campingsettet lent mot veggen under firkanten: det står i veien, så man må ta det med (view3d/noclip-camp.js).
  level.objects.push({ id: 'campkit', x: mark.x, z: mark.z, rot: 2, off: [0, 0.2], yaw: 0.2 });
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
      if (getTile(level, x + dx, z + dz) !== TILE.WALL || level.meta[i] || objectsAt(level, x, z).length) continue;
      // Plass til å stå foran, på samme høyde (et hevet gulv er greit, som i salene med bakke ned, men ikke et trinn).
      if (getTile(level, x - dx, z - dz) !== TILE.FLOOR || level.floors[z * level.w + x] !== level.floors[(z - dz) * level.w + x - dx]) continue;
      const mark = { id: NOCLIP.MARK, x, z, rot: ROT[`${-dx},${-dz}`] };
      if (!objectFits(level, mark, [...level.objects, mark])) continue; // søyler eller gjenstander i naboruten
      level.objects = [...level.objects, mark];
      level.noclip = { x, z, dx, dz };
      level.noclipOpen = true;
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

/** Har spilleren gått inn i veggflaten innenfor den svarte rammen? */
export function enteredMark(mark, { x, z }, margin = 0.09) {
  if (!mark) return false;
  const { x: mx, z: mz, dx, dz } = mark;
  const face = dx ? mx + (dx > 0 ? 1 : 0) : mz + (dz > 0 ? 1 : 0);
  const gap = dx ? (face - x) * dx : (face - z) * dz;
  const side = dx ? Math.abs(z - (mz + 0.5)) : Math.abs(x - (mx + 0.5));
  return gap <= margin && gap >= -0.8 && side < 0.46;
}

/** Posisjon, blikk og hastighet når man kommer sømløst ut av veggen på den andre siden (fromMark → toMark). */
export function portalExit(fromMark, toMark, walker, out = 0.24) {
  const { x: fx, z: fz, dx: fdx, dz: fdz } = fromMark;
  const { x: tx, z: tz, dx: tdx, dz: tdz } = toMark;
  // Sideforskyvning langs rammen (høyre hånd sett i gangretningen (dx, dz): (-dz, dx)).
  const rawSide = (walker.x - (fx + 0.5)) * -fdz + (walker.z - (fz + 0.5)) * fdx;
  const side = Math.max(-0.18, Math.min(0.18, rawSide));
  const face = tdx ? tx + (tdx > 0 ? 1 : 0) : tz + (tdz > 0 ? 1 : 0);
  const ox = -tdx, oz = -tdz; // ut fra den nye veggen
  const x = tdx ? face + ox * out : tx + 0.5 + -oz * side;
  const z = tdz ? face + oz * out : tz + 0.5 + ox * side;
  const inYaw = yawFromDir(fdx, fdz);
  const outYaw = yawFromDir(ox, oz);
  let dYaw = (walker.yaw ?? inYaw) - inYaw;
  while (dYaw > Math.PI) dYaw -= Math.PI * 2;
  while (dYaw < -Math.PI) dYaw += Math.PI * 2;
  const rot = outYaw - inYaw;
  const c = Math.cos(rot), s = Math.sin(rot);
  const vx = (walker.vx ?? 0) * c + (walker.vz ?? 0) * s;
  const vz = -(walker.vx ?? 0) * s + (walker.vz ?? 0) * c;
  return { x, z, a: outYaw + dYaw, pitch: walker.pitch ?? 0, vx, vz };
}

/**
 * Stemningen etter hvor langt inn man er, i takt med brevene: helt vanlig de første nivåene, så noe som ikke stemmer, så lys som
 * dør (brev 19–21), og fra nivå 21 Uncanny, der den høye viser seg (brev 22) – men den tar deg aldri (MOODS, gen/moods.js).
 */
export const NOCLIP_MOODS = [[5, 'normal'], [12, 'liminal'], [20, 'abandoned'], [Infinity, 'uncanny']];

/**
 * Stemningene man kan velge før turen (ui/run-dialogs.js), i den rekkefølgen Noclip går gjennom dem: valget er den verste
 * turen blir. Nightmare er Uncanny der skikkelsen jakter fra nivå NOCLIP_NIGHTMARE.FROM (noclipLook).
 */
export const NOCLIP_MOOD_CHOICES = [...NOCLIP_MOODS.map(([, id]) => id), 'nightmare'];
export const NOCLIP_DEFAULT_MOOD = 'uncanny';

/**
 * Nightmare i Noclip: de samme nivåene som Uncanny (noclipMood: de faste nivåene, brevene og hendelsene er like), men fra FROM –
 * der skikkelsen viser seg i brevene (brev 22) og strømmen begynner å gå – gjelder Nightmare mens man går (noclipLook): skikkelsen
 * jakter i strømbruddene og de mørke delene, og tar den deg, våkner man ved inngangen til nivået (view3d/nightmare.js wakeAtWayIn).
 * Strømbruddene kommer sjeldnere enn i Nightmare ellers (MOODS.nightmare: hvert 25.–50. sekund), for nivåene er lange.
 */
export const NOCLIP_NIGHTMARE = { FROM: 21, blackout: { first: [25, 50], every: [55, 110], dark: [12, 18] } };

/** Stemningen nivå depth bygges med: etter dybden, men aldri verre enn det man valgte (cap). Nightmare bygges som Uncanny. */
export function noclipMood(depth, cap = NOCLIP_DEFAULT_MOOD) {
  const id = NOCLIP_MOODS.find(([last]) => depth <= last)[1];
  const top = NOCLIP_MOODS.findIndex(([, m]) => m === (cap === 'nightmare' ? 'uncanny' : cap));
  return top < 0 ? id : NOCLIP_MOODS[Math.min(top, NOCLIP_MOODS.findIndex(([, m]) => m === id))][1];
}

/** Stemningen mens man går på nivå depth (view3d/zones.js quietMood): som noclipMood, men Nightmare fra NOCLIP_NIGHTMARE.FROM. */
export const noclipLook = (depth, cap = NOCLIP_DEFAULT_MOOD) => (cap === 'nightmare' && depth >= NOCLIP_NIGHTMARE.FROM ? 'nightmare' : noclipMood(depth, cap));

/** Strømbruddene med stemningen mood i Noclip (view3d/explore.js), eller null: Nightmare har sine egne. */
export const noclipBlackoutTimes = (mood, own) => (mood === 'nightmare' ? NOCLIP_NIGHTMARE.blackout : own ?? null);

/**
 * Mørket kommer gradvis, uansett stemning: ingen strømbrudd før brev 21 forteller om det første («The lights went out today»),
 * ingen helt mørke deler (gen/darkness.js) før nivå ZONES, og de døde lysene i Abandoned øker fra halvparten på nivå BROKEN[0]
 * til fullt på BROKEN[1]. Ellers var nivå 6–20 til dels kullsvarte.
 */
export const NOCLIP_DARK = { BLACKOUTS: 21, ZONES: 16, BROKEN: [13, 21] };

/**
 * Det stemningen mood får gjøre med nivå depth (gen/moods.js moodLevel: { dark, broken, patches, wrong }).
 * Abandoned beholder rommene som ikke stemmer fra Liminal, og Uncanny beholder en tydelig andel døde lys i klynger fra Abandoned
 * (ellers skrus nesten alle taklampene plutselig på igjen på nivå 21, siden MOODS.uncanny har broken: 0.08).
 */
export function noclipChanges(depth, mood) {
  const [from, to] = NOCLIP_DARK.BROKEN;
  const ramp = Math.max(0, Math.min(1, (depth - from) / (to - from)));
  return {
    dark: depth >= NOCLIP_DARK.ZONES,
    broken: mood === 'uncanny' ? 4.5 : 0.5 + 0.5 * ramp,
    ...(mood === 'uncanny' && { patches: true }),
    ...(mood === 'abandoned' && { wrong: 'subtle' }),
  };
}

/** Om stemningen mood har strømbrudd på nivå depth. Ikke i Liminal: der er det rommene som er feil, lyset står på (Normal har ingen). */
export const noclipBlackouts = (depth, mood) => depth >= NOCLIP_DARK.BLACKOUTS && mood !== 'liminal';

/**
 * Turen man kan fortsette (Continue): { zone (0 = Level 0), distance (m inn ved inngangen til området), maps }, eller null når
 * den mangler eller er ødelagt. Nivåene er faste (gen/noclip-levels.js), så nummeret er nok; en lagret tur fra før de ble faste
 * (med frø og temaer) fortsetter på samme nivå. maps: det man har sett på kartet per område, { [område]: tekst } (packSeen i
 * world/discover.js; leses inn når området lages, view3d/zones.js).
 */
export function noclipResume(records) {
  const r = records?.resume;
  if (!r || typeof r !== 'object') return null;
  const { zone, distance } = r;
  if (!Number.isInteger(zone) || zone < 0 || zone >= LAST_LEVEL) return null;
  const maps = Object.fromEntries(Object.entries(r.maps && typeof r.maps === 'object' ? r.maps : {})
    .filter(([k, text]) => /^\d+$/.test(k) && +k < LAST_LEVEL && typeof text === 'string'));
  return { zone, distance: Number.isFinite(distance) && distance > 0 ? Math.round(distance) : 0, maps };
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
  if (depth <= NOCLIP_GRIME.FROM || depth > LAST_LEVEL) return 0; // butikken etter nivå 100 er ren
  const rand = mulberry32((seed ^ Math.imul(depth, 2654435761)) >>> 0);
  if (rand() >= NOCLIP_GRIME.SHARE) return 0;
  const [lo, hi] = NOCLIP_GRIME.LEVEL;
  return lo + (hi - lo) * rand();
}

/** Rekordene: { runs, bestDepth, bestDistance } (meter innover fra veggen i butikken); brevene (letters) følger med. */
export function recordNoclip(records = {}, { depth, distance = 0 }) {
  return { ...records, runs: (records.runs ?? 0) + 1, bestDepth: Math.max(records.bestDepth ?? 0, depth), bestDistance: Math.max(records.bestDistance ?? 0, Math.round(distance)) };
}
