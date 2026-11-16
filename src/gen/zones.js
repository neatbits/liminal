// Områdene i Noclip (view3d/zones.js): én sammenhengende verden av genererte nivåer etter hverandre langs x, uten
// dører og svart skjerm. Hvert område har en gang inn i vest og en gang ut i øst, like lange og like brede, ved
// kanten av kartet. Neste område legges slik at gangene ligger oppå hverandre; midt i gangen (skjøten) slutter det
// ene og det andre tar over. Ganger og lamper er like i begge, så lyset og formen fortsetter. Ren logikk.
import { TILE } from '../core/level.js';
import { DOOR, doorInfo, setDoor } from '../core/doors.js';
import { footprintCells } from '../core/object-pose.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { connect, reconnect, openArea } from './zone-paths.js';
import { randInt, mulberry32 } from '../core/rng.js';
import { generateLevel } from './index.js';
import { variedDims } from './sizes.js';
import { levelTraits } from './variants.js';
import { moodLevel } from './moods.js';
import { pinLetter } from './letters.js';
import { placeStory } from './story.js';
import { noclipLevel, levelSeed, LAST_LEVEL } from './noclip-levels.js';
import { RHYTHM } from './noclip-rhythm.js';
import { PHONE_LEVELS, LOCK_LEVELS, placePhone, lockDoor } from './noclip-things.js';
import { placeEvent } from './noclip-events.js';
import { placeGate, gateDoor, GATE } from './noclip-gates.js';
import { addGallery } from './galleries.js';
import { noclipMood, noclipChanges } from './noclip.js';
import { SEAM_KINDS, seamSpec, LIFT, END_SEAM } from './seam-kinds.js';
import { SEAM, seamWest, seamDoorX, clearCell, corridor, crawlSeam, tunnel, raiseSeams } from './zone-corridor.js';
import { mezzanineLevel, MEZZANINE } from './mezzanine.js';
import { endStoreZone, END_STORE } from './end-store.js';
import { needsPad, padLevel } from './zone-pad.js';
import { ownZone } from './zone-own.js';
import { isOutdoor } from '../core/terrain.js';

// Gangene (målene, selve gangen og skjøtene) ligger i gen/zone-corridor.js; de eksporteres videre herfra som før.
export { SEAM, seamWest, seamEast, seamDoorX, corridor } from './zone-corridor.js';

/**
 * Et nytt område (uten ganger ennå): nivå nr. depth av de hundre faste (gen/noclip-levels.js), med temaet og varianten der,
 * og størrelsen og tettheten fra rytmen (gen/noclip-rhythm.js).
 * Salen med bakke ned (gen/level0-layouts.js) bare der planen sier det (nivå 1): det meste av den er hevet, og gangene på gulvhøyde 0
 * måtte ellers gravd seg gjennom den. Der ligger den høye enden i vest, og nivået er bredt nok til at bakken går langs x: nivå 1 har
 * ingen gang inn (man kommer gjennom firkanten i butikken), og gangen ut i øst ligger på gulvet nede.
 */
const SLOPE = { W: 64, H: 40, WIDER: 20 }; // ruter: bakken trenger lengde i x (med gangen ut i østenden)

export function zoneLevel(depth, rand) {
  const { theme, variant, layout, special, maxMotifs, size = 'medium', density = 'normal' } = noclipLevel(depth);
  if (layout === 'mezzanine') return mezzanineLevel(rand, `Level ${depth}`, { margin: SEAM.S }); // gen/mezzanine.js
  // Betongsalene, landskapet og de sjeldne nivåene bygges for seg, uten planløsning og spesialrom (gen/zone-own.js).
  const own = ownZone(theme, depth, rand);
  if (own) return own;
  const [vw, vh] = variedDims(theme, SEAM.SCALE * RHYTHM.SIZE[size], rand);
  const [minW, minH] = RHYTHM.MIN[size] ?? [SEAM.MIN_W, SEAM.MIN_H];
  let [w, h] = [Math.min(128, Math.max(minW, vw)), Math.min(128, Math.max(minH, vh))];
  if (layout === 'slope') [w, h] = [Math.max(w, h + SLOPE.WIDER, SLOPE.W), Math.min(h, SLOPE.H)];
  let level;
  for (let k = 0; k < 6 && (!level || (level.layout === 'slope') !== (layout === 'slope')); k++) {
    const seed = 1 + Math.floor(rand() * 1e9);
    const traits = levelTraits(theme, mulberry32(seed ^ 0x7a17), variant); // som generateLevel trekker dem, med varianten fast
    if (maxMotifs !== null) traits.maxMotifs = maxMotifs; // de rolige første nivåene
    traits.density *= RHYTHM.DENSITY[density];
    if (layout === 'slope') traits.slope = { east: SEAM.S };
    // Planløsningen og spesialrommet fra rundgangene (gen/noclip-levels.js); planløsningen bare når den får plass.
    level = generateLevel({ theme, w, h, seed, traits, layout: layout ? { prefer: layout } : undefined, special, name: `Level ${depth}` });
  }
  // Trapper og dekker der gangene graver (rulletrappen opp til galleriet i kjøpesenteret): vegg rundt først (gen/zone-pad.js).
  return needsPad(level, SEAM.S) ? padLevel(level, SEAM.S) : level;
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
 * Nivå 100: i gangen ut står døren tilbake til butikken (brev 98: grå, som den til lageret), der døråpningen i gangen er
 * (END_SEAM), og den høye sitter ved siden av den (brev 94). Bak den er butikken (gen/end-store.js); den går igjen bak deg
 * (view3d/noclip.js). level.endDoor: ruten.
 */
function endDoorway(level, exit) {
  const x = seamDoorX(level, false);
  setDoor(level, x, exit + 1, DOOR.CLOSED);
  level.objects = [...level.objects, { id: 'tallone', x: x - 1, z: exit, rot: 0 }]; // inntil døren, med ryggen mot veggen
  level.endDoor = { x, z: exit + 1 };
}

/**
 * Legger gangene inn (entry: om området har en gang inn fra vest) og stenger dørene til ingensteds (her går man videre
 * gjennom gangene). Returnerer { entry, exit, through }: raden der gangene begynner (null uten gang inn), og om man
 * kommer fra inngangen til gangen ut til fots. inn, ut: typen på gangene (gen/seam-kinds.js), som standard den vanlige.
 * was: det man nådde i rånivået (gen/zone-paths.js openArea), så det gangene murte inne, kan graves fram igjen.
 */
export function addSeams(level, rand, { entry = true, inn = SEAM_KINDS.classic, out: outSpec = SEAM_KINDS.classic, was = null, base = 0 } = {}) {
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
  if (base) raiseSeams(level, base); // gangene oppe på mezzaninen (gen/mezzanine.js)
  // Ingenting står i gangene – heller ikke en seng ved siden av som rekker inn i dem.
  level.objects = level.objects.filter((o) => ![...footprintCells({ ...level, objects: [o] })].some((i) => dug.has(i)));
  // Man skal komme seg fra der man kommer inn til gangen ut uten å krype eller gå gjennom møbler.
  const from = entry ? [1.5, out.entry + 1.5] : [level.spawn.x, level.spawn.z];
  out.through = connect(level, from, [level.w - 1.5, out.exit + 1.5], [SEAM.S, level.w - SEAM.S - 1]); // gen/zone-paths.js
  // Og resten av nivået: det kantene murte inne (was: det man nådde i rånivået), graves fram igjen.
  if (out.through && was) reconnect(level, was, from, [SEAM.S, level.w - SEAM.S - 1]);
  // Til slutt: dører som fører ut av kartet blir vegg, og dører uten vegger på sidene blir åpninger.
  for (let i = 0; i < level.tiles.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (level.tiles[i] !== TILE.DOOR) continue;
    const info = doorInfo(level, x, z);
    if (!info) clearCell(level, x, z, TILE.FLOOR); // står ikke lenger mellom to vegger: en åpning
    else if (info.oneSided) clearCell(level, x, z, TILE.WALL);
  }
  // Det som hang på en vegg som ble gravd bort (en klokke, et skilt), eller sto inntil der gangen nå er, tas bort.
  level.objects = level.objects.filter((o) => objectFits(level, o));
  return out;
}

/** Hvor høyt gangene i nivå nr. depth ligger over gulvet der (m): mezzaninen (gen/mezzanine.js), ellers 0. */
export function zoneBase(depth) {
  return noclipLevel(depth)?.layout === 'mezzanine' ? MEZZANINE.FLOOR : 0;
}

/** Hvor område b ligger sett fra område a (b kommer etter a): [dx, dz]. Gangene ligger da oppå hverandre. */
export function zoneOffset(a, b) {
  return [a.level.w - SEAM.S, a.exit - b.entry];
}

/**
 * Hele området slik Noclip bruker det (også fra view3d/zone-worker.js): nivået med stemningens feil og gangene. Alltid det
 * samme for samme nivå (gen/noclip-levels.js), også brevet og tingene fra det; et brev man har tatt (taken), henger ikke der.
 * @param o { index (0 = det første), mood, letter (brevet som hører til her, gen/letters.js, eller null), taken }
 * @returns {{ level, entry, exit, last, seams, lift }} last: butikken (indeks END_STORE.INDEX, gen/end-store.js), uten gang videre
 */
export function makeZone({ index, mood = noclipMood(index + 1), letter = null, taken = false }) {
  if (index === END_STORE.INDEX) return endStoreZone();
  const depth = index + 1;
  const rand = mulberry32(levelSeed(depth));
  // Kommer man ikke gjennom til fots (f.eks. et auditorium der gulvet stiger helt opp til gangen ut), lages et nytt.
  let level, seams;
  // Gangene etter overgangens type (gen/seam-kinds.js): nr. depth − 1 inn hit, nr. depth videre.
  const [inn, out] = [seamSpec(depth - 1, LAST_LEVEL), depth === LAST_LEVEL ? END_SEAM : seamSpec(depth, LAST_LEVEL)];
  for (let k = 0; k < 4 && !seams?.through; k++) {
    const raw = zoneLevel(depth, rand);
    const was = openArea(raw, raw.spawn.x, raw.spawn.z); // det man nådde før stemningen og gangene
    level = (!raw.endless && !raw.mezzanine && moodLevel(raw, mood, rand, noclipChanges(depth, mood))) || raw; // mezzaninen står ren // mørket kommer gradvis (gen/noclip.js); glassbroen må være lik hele veien
    seams = addSeams(level, rand, { entry: index > 0, inn, out, was, base: zoneBase(depth) });
  }
  delete seams.through;
  if (depth === LAST_LEVEL) endDoorway(level, seams.exit);
  if (inn.crawl && seams.entry !== null) crawlSeam(level, 0, seams.entry);
  if (out.crawl) crawlSeam(level, level.w - SEAM.S, seams.exit);
  // Den låste døren i gangen ut (gen/noclip-gates.js), før noe annet settes inn; tingen som åpner den, til slutt.
  const gate = depth <= GATE.LAST ? gateDoor(level, seams.exit, out) : null;
  if (zoneBase(depth)) raiseSeams(level, zoneBase(depth)); // døren ble satt på gulvhøyde 0
  addGallery(level, depth, [SEAM.S, level.w - SEAM.S - 1]); // en etasje til i et rom, i noen nivåer (gen/galleries.js)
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
  // Småting (gen/noclip-things.js): en telefon som ringer, eller en låst dør med nøkkelen et annet sted. Innenfor gangene (krypegangene).
  const inside = seams.entry !== null ? [SEAM.S, seams.entry + 1] : [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  if (PHONE_LEVELS.includes(depth)) placePhone(level, inside);
  if (LOCK_LEVELS.includes(depth)) lockDoor(level, mulberry32(levelSeed(depth) + 9191), inside, [level.w - SEAM.S - 1, seams.exit + 1]);
  // Hendelsen i nivået (gen/noclip-events.js): en radio, en lyd langt borte, lyset som dupper eller ekkoet. Uten tilfeldige tall.
  placeEvent(level, depth, inside, [SEAM.S, level.w - SEAM.S - 1]);
  // Sperren (gen/noclip-gates.js): døren ut er låst til man har funnet nivåets ting og brukt den.
  placeGate(level, depth, inside, gate, mulberry32(levelSeed(depth) + 5150));
  // lift: hvor mye høyere neste område ligger (m; view3d/zones.js legger det der og flytter alt når man krysser skjøten).
  // Et område med gangene høyere enn 0 (mezzaninen) ligger så mye lavere, og det neste så mye høyere igjen (zoneBase).
  return { level, ...seams, last: false, seams: { inn: inn.kind, out: out.kind }, lift: out.lift * LIFT + zoneBase(depth) - zoneBase(depth + 1) };
}
