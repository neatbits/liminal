// Områdene i Noclip (view3d/zones.js): én sammenhengende verden av genererte nivåer etter hverandre langs x, uten
// dører og svart skjerm. Hvert område har en gang inn i vest og en gang ut i øst, like lange og like brede, ved
// kanten av kartet. Neste område legges slik at gangene ligger oppå hverandre; midt i gangen (skjøten) slutter det
// ene og det andre tar over. Ganger og lamper er like i begge, så lyset og formen fortsetter. Ren logikk.
import { TILE, LIGHT, DOOR_ARCH, getTile, createLevel } from '../core/level.js';
import { DOOR, doorInfo, setDoor } from '../core/doors.js';
import { footprintCells } from '../core/object-pose.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { connect } from './zone-paths.js';
import { randInt, mulberry32 } from '../core/rng.js';
import { generateLevel } from './index.js';
import { variedDims } from './sizes.js';
import { levelTraits } from './variants.js';
import { moodLevel } from './moods.js';
import { pinLetter } from './letters.js';
import { placeStory } from './story.js';
import { noclipLevel, levelSeed, LAST_LEVEL } from './noclip-levels.js';
import { noclipMood, noclipLights } from './noclip.js';
import { SEAM_KINDS, seamSpec, LIFT, LIFT_STEPS } from './seam-kinds.js';
import { STAIR_RISE } from '../core/heights.js';
import { hallsLevel, HALLS_THEME } from './concrete-halls.js';
import { meadow } from './meadow.js';
import { needsPad, padLevel } from './zone-pad.js';
import { getTheme } from '../core/themes.js';
import { isOutdoor } from '../core/terrain.js';
import { autoSpawn } from '../core/spawn.js';

export const SEAM = {
  S: 8, // ruter: gangen ved kanten (begge områdene har den hele; skjøten er midt i)
  ROWS: 3, // gangens bredde i den vanlige overgangen (de andre: gen/seam-kinds.js)
  CEIL: 26, // dm: takhøyden i gangen, lik i alle temaer
  LAMPS: [2, 5], // lampene i gangen, regnet fra vestenden (østgangen speiler dem: w − S + x)
  MIN_W: 46, // områdene er lange nok til at det tar tid å gå gjennom dem
  MIN_H: 28,
  SCALE: 1.3,
};

/**
 * Et nytt område (uten ganger ennå): nivå nr. depth av de hundre faste (gen/noclip-levels.js), med temaet og varianten der.
 * Ikke salen med bakke ned (gen/level0-layouts.js): det meste av den er hevet, og gangene på gulvhøyde 0 måtte gravd seg
 * gjennom den.
 */
export function zoneLevel(depth, rand) {
  const { theme, variant, layout, special, maxMotifs } = noclipLevel(depth);
  // Betongsalene (gen/concrete-halls.js) bygges for seg, uten planløsning og spesialrom; trappene holdes unna gangene.
  if (theme === HALLS_THEME) return hallsLevel(rand, `Level ${depth}`, SEAM.SCALE, { margin: SEAM.S });
  if (getTheme(theme).outdoor) return meadowZone(theme, depth, rand);
  const [vw, vh] = variedDims(theme, SEAM.SCALE, rand);
  const [w, h] = [Math.min(128, Math.max(SEAM.MIN_W, vw)), Math.min(128, Math.max(SEAM.MIN_H, vh))];
  let level;
  for (let k = 0; k < 6 && (!level || level.layout === 'slope'); k++) {
    const seed = 1 + Math.floor(rand() * 1e9);
    const traits = levelTraits(theme, mulberry32(seed ^ 0x7a17), variant); // som generateLevel trekker dem, med varianten fast
    if (maxMotifs !== null) traits.maxMotifs = maxMotifs; // de rolige første nivåene
    // Planløsningen og spesialrommet fra rundgangene (gen/noclip-levels.js); planløsningen bare når den får plass.
    level = generateLevel({ theme, w, h, seed, traits, layout: layout ? { prefer: layout } : undefined, special, name: `Level ${depth}` });
  }
  // Trapper og dekker der gangene graver (rulletrappen opp til galleriet i kjøpesenteret): vegg rundt først (gen/zone-pad.js).
  return needsPad(level, SEAM.S) ? padLevel(level, SEAM.S) : level;
}

/**
 * Landskapet (gen/meadow.js) som område: feltet begynner innenfor gangene (`edge`), og det som er ute, regnes fra startpunktet
 * i feltet (`open`, core/houses.js) – gangene går helt ut til kanten av kartet, men er inne (et skur, se shedFront).
 */
function meadowZone(theme, depth, rand) {
  const [vw, vh] = variedDims(theme, 1, rand);
  const level = createLevel({ theme, w: Math.min(120, Math.max(SEAM.MIN_W, vw)), h: Math.min(100, Math.max(SEAM.MIN_H, vh)), name: `Level ${depth}` });
  level.sky = 'day';
  level.edge = SEAM.S;
  meadow(level, rand);
  level.spawn = autoSpawn(level, level.start);
  delete level.start;
  delete level.startYaw;
  level.open = [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  return level;
}

/**
 * Foran gangen i et landskap: en vegg på tvers med en dør (`x`: første rute i feltet), så gangen blir et lite skur med tak
 * (core/houses.js) og ikke en grøft under åpen himmel.
 */
function shedFront(level, x, row, rows, dug) {
  const door = row + Math.floor((rows - 1) / 2);
  for (let z = row - 1; z <= row + rows; z++) {
    clearCell(level, x, z, z === door ? TILE.DOOR : TILE.WALL);
    dug.add(z * level.w + x);
  }
  setDoor(level, x, door, DOOR.CLOSED); // en vanlig dør (E): lukket ser man verken inn eller ut (view3d/zones.js)
}

/**
 * Nivå 100: gangen ut ender i en dør til ingensteds (view3d/noclip.js: tilbake til butikken), og den høye sitter ved siden av
 * den (brev 94). Døren står ved østenden av gangen, i den midterste raden, med vegg bak (en dør kan ikke stå ytterst på kartet).
 */
function endDoor(level, exit, rows) {
  const x = level.w - 2;
  for (let r = 0; r < rows; r++) clearCell(level, x + 1, exit + r, TILE.WALL);
  for (let r = 0; r < rows; r++) if (r !== 1) clearCell(level, x, exit + r, TILE.WALL);
  level.tiles[(exit + 1) * level.w + x] = TILE.DOOR;
  setDoor(level, x, exit + 1, DOOR.CLOSED);
  level.objects = [...level.objects, { id: 'tallone', x: x - 2, z: exit, rot: 0 }];
  level.noclipDoor = { x, z: exit + 1 };
}

function clearCell(level, x, z, tile, ceil = SEAM.CEIL) {
  const i = z * level.w + x;
  level.tiles[i] = tile;
  level.meta[i] = level.lights[i] = level.floors[i] = level.finish[i] = level.decks[i] = level.corners[i] = level.leds[i] = level.panels[i] = 0;
  level.ceilings[i] = tile === TILE.FLOOR ? ceil : 0;
  level.depths[i] = 0;
}

/**
 * Gangen ved kanten i kolonnene [x0, x1], rad z … z + rows − 1, med massiv vegg rundt, etter overgangens type (gen/seam-kinds.js:
 * bredde, takhøyde, lys, en døråpning eller bue der skjøten er). dug: rutene som blir gang.
 */
function corridor(level, x0, x1, z, dug, spec) {
  for (let x = x0; x <= x1; x++) {
    for (let r = 0; r < level.h; r++) {
      clearCell(level, x, r, r >= z && r < z + spec.rows ? TILE.FLOOR : TILE.WALL, spec.ceil);
      dug.add(r * level.w + x);
    }
  }
  // Trapp: opp i gangen ut (det neste nivået ligger høyere), ned i gangen inn (det forrige lå høyere).
  if ((spec.lift > 0 && x0 > 0) || (spec.lift < 0 && x0 === 0)) stairs(level, x0, z, spec, x0 > 0);
  const row = z + Math.floor((spec.rows - 1) / 2);
  for (const lx of spec.lamps) level.lights[row * level.w + (x0 === 0 ? lx : level.w - SEAM.S + lx)] = spec.flicker ? LIGHT.FLICKER : LIGHT.ON;
  // Døråpningen står to ruter vest for skjøten (i begge områdene, så den ligger på samme sted): det vestre området tegner den og
  // veggflatene mot øst – rett ved skjøten ville begge områdenes flater ligget oppå hverandre og flimret.
  if (spec.doorway) doorway(level, x0 === 0 ? seamWest() - 2 : level.w - SEAM.S / 2 - 2, z, spec.arch);
}

/**
 * Trappen i gangen på den nederste siden av skjøten: LIFT_STEPS trinn à STAIR_RISE på den siden av skjøten området selv
 * tegner, og resten av gangen på toppen (LIFT). up: gangen ut, trappen går opp mot øst i vestenden; ellers gangen inn, ned mot
 * øst i østenden – så ruten rett øst for skjøten er flat, og lappen kan henge der. Taket følger toppen, som i et trapperom.
 */
function stairs(level, x0, z, spec, up) {
  const top = Math.round(LIFT * 10);
  const step = Math.round(STAIR_RISE * 10);
  for (let c = 0; c < SEAM.S; c++) {
    const k = up ? c : c - (SEAM.S - LIFT_STEPS); // trinn nr. k (0 … LIFT_STEPS − 1), ellers toppen
    for (let r = 0; r < spec.rows; r++) {
      const i = (z + r) * level.w + x0 + c;
      level.ceilings[i] = top + spec.ceil;
      if (k < 0 || k >= LIFT_STEPS) { level.floors[i] = top; continue; }
      level.tiles[i] = TILE.STAIRS;
      level.meta[i] = up ? 1 : 3; // STAIR_DIRS: opp mot øst, eller opp mot vest (ned mot øst)
      level.floors[i] = up ? (k + 1) * step : top - k * step;
    }
  }
}

/** En åpning uten dørblad (eller en bue) midt i en gang på tre: vegg i radene på hver side. */
function doorway(level, x, z, arch) {
  clearCell(level, x, z, TILE.WALL);
  clearCell(level, x, z + 2, TILE.WALL);
  const i = (z + 1) * level.w + x;
  level.tiles[i] = TILE.DOOR;
  level.meta[i] = arch ? DOOR_ARCH : 0;
  level.lights[i] = level.ceilings[i] = 0;
}

/** Fra gangen og innover til gulvet i området (graver like bredt som gangen til den treffer gulv). */
function tunnel(level, x, z, step, dug, spec) {
  for (; x > 0 && x < level.w - 1; x += step) {
    const open = Array.from({ length: spec.rows }, (_, r) => r).some((r) => getTile(level, x, z + r) === TILE.FLOOR);
    for (let r = 0; r < spec.rows; r++) {
      if (getTile(level, x, z + r) !== TILE.FLOOR) clearCell(level, x, z + r, TILE.FLOOR, spec.ceil);
      dug.add((z + r) * level.w + x);
    }
    if (open) return;
  }
}

/**
 * Legger gangene inn (entry: om området har en gang inn fra vest) og stenger dørene til ingensteds (her går man videre
 * gjennom gangene). Returnerer { entry, exit, through }: raden der gangene begynner (null uten gang inn), og om man
 * kommer fra inngangen til gangen ut til fots. inn, ut: typen på gangene (gen/seam-kinds.js), som standard den vanlige.
 */
export function addSeams(level, rand, { entry = true, inn = SEAM_KINDS.classic, out: outSpec = SEAM_KINDS.classic } = {}) {
  const row = (rows) => randInt(rand, 3, level.h - rows - 3);
  const out = { entry: entry ? row(inn.rows) : null, exit: row(outSpec.rows) };
  const dug = new Set();
  if (entry) {
    corridor(level, 0, SEAM.S - 1, out.entry, dug, inn);
    tunnel(level, SEAM.S, out.entry, 1, dug, inn);
  }
  corridor(level, level.w - SEAM.S, level.w - 1, out.exit, dug, outSpec);
  tunnel(level, level.w - SEAM.S - 1, out.exit, -1, dug, outSpec);
  if (isOutdoor(level)) {
    if (entry) shedFront(level, SEAM.S, out.entry, inn.rows, dug);
    shedFront(level, level.w - SEAM.S - 1, out.exit, outSpec.rows, dug);
  }
  // Ingenting står i gangene – heller ikke en seng ved siden av som rekker inn i dem.
  level.objects = level.objects.filter((o) => ![...footprintCells({ ...level, objects: [o] })].some((i) => dug.has(i)));
  // Man skal komme seg fra der man kommer inn til gangen ut uten å krype eller gå gjennom møbler.
  const from = entry ? [1.5, out.entry + 1.5] : [level.spawn.x, level.spawn.z];
  out.through = connect(level, from, [level.w - 1.5, out.exit + 1.5], [SEAM.S, level.w - SEAM.S - 1]); // gen/zone-paths.js
  // Til slutt: dører som fører ut av kartet blir vegg, og dører uten vegger på sidene blir åpninger.
  for (let i = 0; i < level.tiles.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (level.tiles[i] !== TILE.DOOR) continue;
    const info = doorInfo(level, x, z);
    if (!info) clearCell(level, x, z, TILE.FLOOR); // står ikke lenger mellom to vegger: en åpning
    else if (info.oneSided) clearCell(level, x, z, TILE.WALL);
  }
  // Det som hang på en vegg som ble gravd bort (en klokke, et skilt), tas ned.
  level.objects = level.objects.filter((o) => !OBJECTS[o.id]?.mount || objectFits(level, o));
  return out;
}

/** Hvor område b ligger sett fra område a (b kommer etter a): [dx, dz]. Gangene ligger da oppå hverandre. */
export function zoneOffset(a, b) {
  return [a.level.w - SEAM.S, a.exit - b.entry];
}

/** Skjøtene i et område (egne koordinater): vest (inn) og øst (ut), x-verdien midt i gangen. */
export const seamWest = () => SEAM.S / 2;
export const seamEast = (level) => level.w - SEAM.S / 2;

/**
 * Hele området slik Noclip bruker det (også fra view3d/zone-worker.js): nivået med stemningens feil og gangene. Alltid det
 * samme for samme nivå (gen/noclip-levels.js), også brevet og tingene fra det; et brev man har tatt (taken), henger ikke der.
 * @param o { index (0 = det første), mood, letter (brevet som hører til her, gen/letters.js, eller null), taken }
 * @returns {{ level, entry, exit, last, seams, lift }} last: nivå 100, med døren tilbake til butikken i stedet for en gang videre
 */
export function makeZone({ index, mood = noclipMood(index + 1), letter = null, taken = false }) {
  const depth = index + 1;
  const rand = mulberry32(levelSeed(depth));
  // Kommer man ikke gjennom til fots (f.eks. et auditorium der gulvet stiger helt opp til gangen ut), lages et nytt.
  let level, seams;
  // Gangene etter overgangens type (gen/seam-kinds.js): nr. depth − 1 inn hit, nr. depth videre.
  const [inn, out] = [seamSpec(depth - 1, LAST_LEVEL), seamSpec(depth, LAST_LEVEL)];
  for (let k = 0; k < 4 && !seams?.through; k++) {
    const raw = zoneLevel(depth, rand);
    level = moodLevel(raw, mood, rand, noclipLights(depth)) || raw; // mørket kommer gradvis (gen/noclip.js)
    seams = addSeams(level, rand, { entry: index > 0, inn, out });
  }
  delete seams.through;
  const last = depth === LAST_LEVEL;
  if (last) endDoor(level, seams.exit, out.rows);
  if (letter !== null) {
    // Lappen ved inngangen: i gangen inn, like etter skjøten (midt i gangen) og før åpningen inn i området (gen/letters.js).
    // Med trapp ned i gangen inn henger lappen på den flate ruten rett øst for skjøten.
    const [x0, x1] = inn.lift < 0 ? [seamWest(), seamWest()] : [seamWest() + 1, SEAM.S - 2];
    const entry = seams.entry !== null ? { row: seams.entry, rows: inn.rows, x0, x1 } : null;
    const pinned = pinLetter(level, letter, { entry, from: [level.spawn.x, level.spawn.z] });
    // Det brevet snakker om, i området (gen/story.js): på veggene ved inngangen og på gulvet like innenfor, ikke i gangen.
    const start = entry ? [SEAM.S, seams.entry + 1] : [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
    placeStory(level, letter, mulberry32(levelSeed(depth) + 4242), { start, minX: entry ? seamWest() + 1 : 0, floorX: entry ? SEAM.S : 0, letter: pinned });
    // Allerede tatt: lappen henger ikke der – men alt annet ble lagt som om den gjorde det, så området er det samme.
    if (taken && pinned) level.objects = level.objects.filter((o) => o !== pinned);
  }
  // lift: hvor mye høyere neste område ligger (m; view3d/zones.js legger det der og flytter alt når man krysser skjøten).
  return { level, ...seams, last, seams: { inn: inn.kind, out: out.kind }, lift: out.lift * LIFT };
}
