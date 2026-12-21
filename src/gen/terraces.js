// Terrassene ut mot byen (world/city-around.js): av og til får et generert nivå en terrasse langs ytterveggen i nord eller sør (aldri
// i øst og vest, der gangene i Noclip går inn og ut, gen/zones.js). Den skjæres ut av et rom: de ytterste radene blir gulv under
// åpen himmel (taket merket OPEN, core/sky-cells.js), med vern mot kanten (core/railings.js) og en ny vegg mot rommet med vinduer
// og en åpning i midten. Endringen angres om noe man nådde fra start, blir borte (gen/safe-change.js). Ren logikk.
import { TILE, getTile, setTile } from '../core/level.js';
import { OPEN } from '../core/sky-cells.js';
import { paintWindows } from '../core/windows.js';
import { cornerShape } from '../core/corners.js';
import { tryChange } from './safe-change.js';

export const TERRACE = Object.freeze({
  CHANCE: 0.6, // andelen nivåer som prøver (rundt tre av fire har et sted der den står: omtrent hvert andre nivå får en)
  DEPTH: 3, // ruter ut fra rommet (den ytterste var ytterveggen)
  MIN: 6, // ruter langs veggen
  MAX: 12,
  TRIES: 12, // steder og lengder å prøve (en ny vegg kan stenge en gang langs ytterveggen: da angres den)
  // Ingen terrasse: Level 0 (det første rommet, uten noe utenfor), og der utsikten er noe annet enn byen (world/city-around.js).
  NOT: ['backrooms', 'airport', 'store', 'basement', 'concrete', 'skybridge', 'alpine'],
});

/** Kan ruten bli en del av terrassen eller veggen rundt den: vanlig gulv, uten noe som hører til ruten. */
function plain(level, x, z) {
  const i = z * level.w + x;
  return getTile(level, x, z) === TILE.FLOOR && !level.floors[i] && !level.depths[i] && !level.decks[i] && level.ceilings[i] < OPEN && !level.leds[i] && !level.panels[i] && !cornerShape(level, x, z);
}

/** Rutene i nivåets koordinater, med rad r talt innover fra kanten (north: z = r, ellers z = h - 1 - r). */
const rowZ = (level, north, r) => (north ? r : level.h - 1 - r);

/** Strekningene langs kanten der en terrasse får plass: [{ north, a, len }] (a: første kolonne). Ytterveggen med gulv innenfor. */
export function terraceSpots(level) {
  const D = TERRACE.DEPTH;
  const out = [];
  for (const north of [true, false]) {
    const fits = (x) => getTile(level, x, rowZ(level, north, 0)) === TILE.WALL && Array.from({ length: D }, (_, r) => plain(level, x, rowZ(level, north, r + 1))).every(Boolean);
    let run = 0;
    for (let x = 1; x <= level.w - 1; x++) {
      if (x < level.w - 1 && fits(x)) { run++; continue; }
      if (run >= TERRACE.MIN) out.push({ north, a: x - run, len: run });
      run = 0;
    }
  }
  return out;
}

/** Åpningen inn til rommet: kolonnen nærmest midten med noe å gå på innenfor den nye veggen, eller null. */
export function terraceDoor(level, { north, a, len }) {
  const inside = rowZ(level, north, TERRACE.DEPTH + 1);
  const mid = a + Math.floor(len / 2);
  for (let d = 0; d < len / 2 - 1; d++) {
    for (const x of [mid - d, mid + d]) {
      const t = getTile(level, x, inside);
      if (x > a && x < a + len - 1 && (t === TILE.FLOOR || t === TILE.DOOR)) return x;
    }
  }
  return null;
}

/** Skjærer ut terrassen { north, a, len, door } (door: kolonnen med åpningen, terraceDoor). */
export function carveTerrace(level, { north, a, len, door = a + Math.floor(len / 2) }) {
  const D = TERRACE.DEPTH;
  const { w } = level;
  const at = (x, r) => rowZ(level, north, r) * w + x;
  for (let x = a; x < a + len; x++) {
    for (let r = 0; r < D; r++) {
      setTile(level, x, rowZ(level, north, r), TILE.FLOOR);
      const i = at(x, r);
      level.ceilings[i] = OPEN;
      level.finish[i] = 1; // fliser ute
      level.lights[i] = 0;
    }
    setTile(level, x, rowZ(level, north, D), TILE.WALL);
    level.lights[at(x, D)] = 0;
  }
  // Sidene: gulv der blir vegg (det som allerede er noe annet, står; en dør der blir en vei inn fra siden).
  for (let r = 1; r <= D; r++) for (const x of [a - 1, a + len]) {
    if (!plain(level, x, rowZ(level, north, r))) continue;
    setTile(level, x, rowZ(level, north, r), TILE.WALL);
    level.lights[at(x, r)] = 0;
  }
  setTile(level, door, rowZ(level, north, D), TILE.DOOR); // en åpning uten dørblad
  const glass = [];
  for (let x = a; x < a + len; x++) if (Math.abs(x - door) > 1) glass.push([x, rowZ(level, north, D)]);
  paintWindows(level, glass, true);
}

/** Rutene endringen rører (de som tømmes for gjenstander): terrassen, veggene rundt og ruten innenfor åpningen. */
function touched(level, { north, a, len, door }) {
  const cells = [];
  for (let x = Math.max(0, a - 1); x <= Math.min(level.w - 1, a + len); x++) for (let r = 0; r <= TERRACE.DEPTH; r++) cells.push(rowZ(level, north, r) * level.w + x);
  cells.push(rowZ(level, north, TERRACE.DEPTH + 1) * level.w + door);
  return cells;
}

/** Kanskje en terrasse (rand avgjør om, hvor og hvor lang). Returnerer terrassen eller null. */
export function addTerraces(level, rand) {
  if (TERRACE.NOT.includes(level.theme) || TERRACE.NOT.includes(level.view) || rand() >= TERRACE.CHANCE) return null;
  const spots = terraceSpots(level);
  for (let k = 0; k < TERRACE.TRIES && spots.length; k++) {
    const spot = spots[Math.floor(rand() * spots.length)];
    const len = Math.min(spot.len, TERRACE.MIN + Math.floor(rand() * (TERRACE.MAX - TERRACE.MIN + 1)));
    const terrace = { north: spot.north, a: spot.a + Math.floor(rand() * (spot.len - len + 1)), len };
    terrace.door = terraceDoor(level, terrace);
    if (terrace.door !== null && tryChange(level, rand, { cells: touched(level, terrace) }, (l) => carveTerrace(l, terrace))) return terrace;
  }
  return null;
}
