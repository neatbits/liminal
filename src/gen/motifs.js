// Motiver: strukturelle innslag i et generert nivå – en søyleskog (eller søyler i vannet), en lang gang tvers gjennom
// bygget, et lavt eller skyhøyt parti, en glassvegg eller buer i døråpningene. Hvilke et nivå får,
// trekkes i gen/motif-pools.js. Hver endring angres hvis den stenger noe inne eller noe ikke får plass (gen/safe-change.js),
// og motivene bygger rundt møblene. Kjøres etter møbleringen og før spesialrommene (gen/index.js). Ren logikk.
import { TILE, LIGHT, getTile, setTile } from '../core/level.js';
import { fillZone } from '../core/zones.js';
import { ceilingAt, HEADROOM } from '../core/heights.js';
import { setPillar } from '../core/pillars.js';
import { paintWindows } from '../core/windows.js';
import { objectFits, OBJECTS } from '../core/objects.js';
import { footprintCells, poser } from '../core/object-pose.js';
import { findRooms, openPatch } from './specials.js';
import { tryChange, reach } from './safe-change.js';
import { archways } from './arches.js';
import { edgeRuns, exterior, pickSky } from './windows.js';
import { basins } from './variety.js';
import { slidesAt } from '../core/slides.js';
import { stillBacked } from '../core/objects.js';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const between = (rand, a, b) => a + rand() * (b - a);
const plainFloor = (level, i) => level.tiles[i] === TILE.FLOOR && !level.floors[i] && !level.decks[i];
/** Går en vannsklie over ruten eller en av naboene? Da får det ikke stå søyler eller være lavt tak der. */
const nearSlide = (level, x, z) => !!level.slides?.length && [-1, 0, 1].some((dz) => [-1, 0, 1].some((dx) => slidesAt(level, x + dx, z + dz).length));

const shuffled = (rand, list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Står det noe i rutene som rekker høyere enn `top` (m over gulvet)? Takmonterte (vifter) henger fra taket og flyttes med det. */
function tallerThan(level, cells, top) {
  const pose = poser(level);
  return level.objects.some((o) => {
    if (OBJECTS[o.id]?.mount === 'ceiling') return false;
    const p = pose(o);
    return p.y + p.h > top && [...footprintCells({ ...level, objects: [o] })].some((i) => cells.has(i));
  });
}

/** Rom (avgrensede, nokså firkantede) og ledige felt i store områder, med areal innenfor [min, max]. Ikke der man starter. */
function areas(level, rand, min, max, patch) {
  const spawn = Math.floor(level.spawn.z) * level.w + Math.floor(level.spawn.x);
  const out = [];
  for (const r of findRooms(level)) {
    if (r.area >= min && r.area <= max && r.rect >= 0.7 && !r.cells.includes(spawn)) out.push(r);
    else if (r.area > max) for (let k = 0; k < 3; k++) { const p = openPatch(level, rand, r, 30, patch); if (p && !p.cells.includes(spawn)) out.push(p); }
  }
  return shuffled(rand, out);
}

/** Prøver endringen i opptil `tries` av områdene. Møblene får stå (motivene bygger rundt dem). */
function inSome(level, rand, list, apply, tries = 4) {
  if (!list.length) return false;
  const before = reach(level); // det samme for hvert forsøk: et mislykket forsøk settes tilbake
  for (const room of list.slice(0, tries)) if (tryChange(level, rand, room, apply, { clear: false, before })) return true;
  return false;
}

/** Søyleskog: søyler i et rutenett (hver andre eller tredje rute) over et stort, åpent område, ikke der noe står. */
function pillarForest(level, rand) {
  return inSome(level, rand, areas(level, rand, 64, 900, [8, 14]), (l, r, room) => {
    const step = rand() < 0.5 ? 2 : 3;
    const [ox, oz] = [room.x0 + 1 + Math.floor(rand() * step), room.z0 + 1 + Math.floor(rand() * step)];
    const taken = footprintCells(l);
    let n = 0;
    for (const i of room.cells) {
      const [x, z] = [i % l.w, Math.floor(i / l.w)];
      if (x <= room.x0 || z <= room.z0 || x >= room.x1 || z >= room.z1 || (x - ox) % step || (z - oz) % step || !plainFloor(l, i) || taken.has(i) || nearSlide(l, x, z)) continue;
      if (DIRS.some(([dx, dz]) => [TILE.DOOR, TILE.STAIRS].includes(getTile(l, x + dx, z + dz)))) continue;
      if (setPillar(l, x, z)) { l.lights[i] = LIGHT.NONE; n++; }
    }
    return n >= 6;
  });
}

/** Søyler i vannet: et rutenett av søyler i et stort basseng (Poolrooms), tykkere jo større bassenget er. */
function waterPillars(level, rand) {
  const big = basins(level).filter((cells) => cells.length >= 40);
  if (!big.length) return false;
  const cells = big[Math.floor(rand() * big.length)];
  return tryChange(level, rand, { cells }, (l) => {
    const xs = cells.map((i) => i % l.w);
    const zs = cells.map((i) => Math.floor(i / l.w));
    const short = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) + 1;
    const diameter = short >= 14 ? 2 : 0.5;
    const step = diameter > 1 ? 5 : 3;
    const reachOf = Math.ceil(diameter / 2);
    const water = new Set(cells);
    const taken = footprintCells(l);
    const [ox, oz] = [Math.min(...xs) + 1 + Math.floor(rand() * step), Math.min(...zs) + 1 + Math.floor(rand() * step)];
    let n = 0;
    for (const i of cells) {
      const [x, z] = [i % l.w, Math.floor(i / l.w)];
      if ((x - ox) % step || (z - oz) % step) continue;
      let clear = true; // hele søylen i vann, og ingenting (ender, flamingoer) i veien
      for (let dz = -reachOf; dz <= reachOf && clear; dz++) for (let dx = -reachOf; dx <= reachOf; dx++) {
        const j = (z + dz) * l.w + x + dx;
        if (!water.has(j) || taken.has(j) || nearSlide(l, x + dx, z + dz)) clear = false;
      }
      if (clear && setPillar(l, x, z, diameter)) n++;
    }
    return n >= 3;
  }, { clear: false });
}

/** Et lavt parti: taket ned til litt over hodehøyde i ett rom – bare der alt som står, får plass under. */
function lowZone(level, rand) {
  if (level.height < 2.7) return false;
  return inSome(level, rand, areas(level, rand, 16, 400, [6, 10]), (l, r, room) => {
    const h = Math.round(between(rand, HEADROOM + 0.15, HEADROOM + 0.35) * 10) / 10;
    const cells = room.cells.filter((i) => plainFloor(l, i) && ceilingAt(l, i % l.w, Math.floor(i / l.w)) > h && !nearSlide(l, i % l.w, Math.floor(i / l.w)));
    if (cells.length < 12 || tallerThan(l, new Set(cells), h - 0.05)) return false;
    fillZone(l, 'ceiling', cells, h);
    return true;
  });
}

/** Et skyhøyt parti: taket opp til 4,5–7,5 m i ett rom eller et felt midt i en stor flate (som en sjakt). */
function tallZone(level, rand) {
  return inSome(level, rand, areas(level, rand, 20, 500, [6, 11]), (l, r, room) => {
    const h = Math.round(between(rand, 4.5, 7.5) * 10) / 10;
    const cells = room.cells.filter((i) => [TILE.FLOOR, TILE.PILLAR].includes(l.tiles[i]) && !l.decks[i] && ceilingAt(l, i % l.w, Math.floor(i / l.w)) < h);
    if (cells.length < 12) return false;
    fillZone(l, 'ceiling', cells, h);
    return true;
  });
}

/** En lang gang tvers gjennom bygget: to ruter bred, gravd gjennom veggene (det gir bare flere veier). */
function longHall(level, rand) {
  let taken = null;
  let before = null;
  for (let t = 0; t < 24; t++) {
    const alongX = rand() < 0.5;
    const [U, V] = alongX ? [level.w, level.h] : [level.h, level.w];
    const v = 2 + Math.floor(rand() * Math.max(1, V - 5));
    const at = (u, k) => (alongX ? [u, v + k] : [v + k, u]);
    const path = [];
    let ok = true;
    for (let u = 1; u < U - 1 && ok; u++) {
      for (const k of [0, 1]) {
        const [x, z] = at(u, k);
        const i = z * level.w + x;
        const tile = level.tiles[i];
        // Bare vegg og flatt gulv; aldri inntil dører (karmene ville stått fritt) eller krypeganger (blokken rundt dem).
        if (tile !== TILE.WALL && !(tile === TILE.FLOOR && !level.floors[i] && !level.decks[i])) ok = false;
        for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if ([TILE.DOOR, TILE.CRAWL].includes(getTile(level, x + dx, z + dz))) ok = false;
        path.push(i);
      }
    }
    const dug = path.filter((i) => level.tiles[i] === TILE.WALL);
    if (!ok || dug.length < 6 || dug.length > path.length * 0.7) continue;
    // Ikke vegger noe står inntil: møblene stilles mot veggen bak (core/object-pose.js) og ville flyttet seg.
    taken ??= footprintCells(level);
    if (dug.some((i) => [-1, 0, 1].some((dz) => [-1, 0, 1].some((dx) => taken.has(i + dz * level.w + dx))))) continue;
    before ??= reach(level);
    if (tryChange(level, rand, { cells: path }, (l) => dig(l, dug, path), { clear: false, before })) return true;
  }
  return false;
}

function dig(level, dug, path) {
  for (const i of dug) setTile(level, i % level.w, Math.floor(i / level.w), TILE.FLOOR);
  // Lys langs gangen der det er mørkt (ingen lampe innen to ruter).
  for (const [k, i] of path.entries()) {
    if (k % 6 || !plainFloor(level, i)) continue;
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    let near = false;
    for (let dz = -2; dz <= 2 && !near; dz++) for (let dx = -2; dx <= 2; dx++) if (level.lights[(z + dz) * level.w + x + dx]) near = true;
    if (!near) level.lights[i] = LIGHT.ON;
  }
  // Det som hang på veggene som er borte (klokker, tavler), tas ned.
  const gone = new Set(dug);
  level.objects = level.objects.filter((o) => !OBJECTS[o.id]?.mount || !DIRS.some(([dx, dz]) => gone.has((o.z + dz) * level.w + o.x + dx)) || objectFits(level, o));
}

/** En glassvegg: et sammenhengende stykke av ytterveggen (5–9 ruter) blir vinduer. */
function windowWall(level, rand) {
  const runs = [];
  for (const line of edgeRuns(level)) {
    let run = [];
    for (const [x, z] of line) {
      const prev = run[run.length - 1];
      if (prev && (Math.abs(prev[0] - x) + Math.abs(prev[1] - z) !== 1 || String(exterior(level, ...prev)) !== String(exterior(level, x, z)))) {
        if (run.length >= 5) runs.push(run);
        run = [];
      }
      run.push([x, z]);
    }
    if (run.length >= 5) runs.push(run);
  }
  if (!runs.length) return false;
  const run = runs[Math.floor(rand() * runs.length)];
  const len = Math.min(run.length, 5 + Math.floor(rand() * 5));
  const k = Math.floor(rand() * (run.length - len + 1));
  const cells = run.slice(k, k + len).filter(([x, z]) => !(level.meta[z * level.w + x] & 1));
  if (paintWindows(level, cells, true) < 3) { // ikke en glassvegg: noen ruter kan ikke ha vindu (et hjørne, en lav del)
    paintWindows(level, cells, false);
    return false;
  }
  level.sky ??= pickSky(rand);
  level.objects = level.objects.filter((o) => stillBacked(level, o)); // klokker og tavler som nå hang foran glasset
  return true;
}

/** Buer i de smale åpningene (som i Level 0, gen/arches.js). */
const arches = (level, rand) => archways(level, rand, { any: true }) > 0;

export const MOTIFS = { pillarForest, waterPillars, lowZone, tallZone, longHall, windowWall, archways: arches };
