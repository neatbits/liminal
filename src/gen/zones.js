// Områdene i Noclip (view3d/zones.js): én sammenhengende verden av genererte nivåer etter hverandre langs x, uten
// dører og svart skjerm. Hvert område har en gang inn i vest og en gang ut i øst, like lange og like brede, ved
// kanten av kartet. Neste område legges slik at gangene ligger oppå hverandre; midt i gangen (skjøten) slutter det
// ene og det andre tar over. Ganger og lamper er like i begge, så lyset og formen fortsetter. Ren logikk.
import { noclipAmbience } from './noclip-ambience.js';
import { placeVignette } from './noclip-vignettes.js';
import { placeShiftProp } from './prop-interactions.js';
import { placeSurveyorTape, placeIntroTape } from './surveyor-tapes.js';
import { placeCityArchive, placeUvMark } from './city-archive.js';
import { placeNoclipEnrichments } from './noclip-enrich.js';
import { placeEllisTrace } from './ellis-traces.js';
import { placeWayfinding } from './noclip-wayfinding.js';
import { placeMomentProps } from './noclip-moments.js';
import { placeSoundscape } from './noclip-soundscapes.js';
import { TILE } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { DOOR, doorInfo, setDoor } from '../core/doors.js';
import { footprintCells } from '../core/object-pose.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { connect, reconnect, openArea, footShare, FOOT_SHARE } from './zone-paths.js';
import { openPassages, reachThing } from './passage.js';
import { randInt, mulberry32 } from '../core/rng.js';
import { generateLevel } from './index.js';
import { variedDims } from './sizes.js';
import { levelTraits } from './variants.js';
import { moodLevel } from './moods.js';
import { pinLetter } from './letters.js';
import { placeStory } from './story.js';
import { placeLetterThings, dressGate } from './story-more.js';
import { gateItem } from './gate-items.js';
import { noclipLevel, levelSeed, LAST_LEVEL } from './noclip-levels.js';
import { RHYTHM } from './noclip-rhythm.js';
import { PHONE_LEVELS, LOCK_LEVELS, placePhone, lockDoor } from './noclip-things.js';
import { placeThrowables } from './noclip-throwables.js';
import { cctvLevel, placeTv } from './cctv.js';
import { photoFrom, placePhoto } from './noclip-photos.js';
import { WRONG_DOORS, placeWrongDoor } from './noclip-doors.js';
import { placeEvent } from './noclip-events.js';
import { placeGate, gateDoor, hasGate } from './noclip-gates.js';
import { addGallery } from './galleries.js';
import { noclipMood, noclipChanges } from './noclip.js';
import { SEAM_KINDS, seamSpec, LIFT, END_SEAM } from './seam-kinds.js';
import { SEAM, seamWest, seamDoorX, clearCell, corridor, crawlSeam, tunnel, raiseSeams } from './zone-corridor.js';
import { placePieces } from './seam-pieces.js';
import { mezzanineLevel, MEZZANINE } from './mezzanine.js';
import { overlookLevel, overlookBase } from './noclip-overlooks.js';
import { craftRoomLevel } from './noclip-craft.js';
import { flightLevel, FLIGHT } from './flight.js';
import { cityLevel, cityBase } from './city-levels.js';
import { isScene, sceneLevel } from './noclip-scenes.js';
import { landmarkLevel } from './noclip-landmarks.js';
import { endStoreZone, END_STORE } from './end-store.js';
import { needsPad, padLevel } from './zone-pad.js';
import { ownZone, OWN_SKIES } from './zone-own.js';
import { applyNoclipSky } from './noclip-sky.js';
import { placeKinetic } from './noclip-kinetic-place.js';
import { getTheme } from '../core/themes.js';
import { isOutdoor } from '../core/terrain.js';
import { campLevel } from './camp-site.js';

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
  // Døgnet i vinduene (gen/noclip-sky.js): ikke de sjeldne nivåene, som har sin egen himmel – men landskapet.
  if (layout === 'mezzanine') return applyNoclipSky(mezzanineLevel(rand, `Level ${depth}`, { margin: SEAM.S }), depth); // gen/mezzanine.js
  if (depth === FLIGHT.DEPTH) return applyNoclipSky(flightLevel(rand, `Level ${depth}`, { margin: SEAM.S }), depth); // flyturen (gen/flight.js)
  const city = cityLevel(depth, rand, `Level ${depth}`);
  if (city) return applyNoclipSky(city, depth); // nivåene man går i betongbyen (gen/city-levels.js)
  const overlook = overlookLevel(depth, rand, `Level ${depth}`, { margin: SEAM.S });
  if (overlook) return applyNoclipSky(overlook, depth); // 18 skreddersydde utsiktsnivåer (gen/noclip-overlooks.js)
  const craft = craftRoomLevel(depth, rand, `Level ${depth}`, { margin: SEAM.S });
  if (craft) return applyNoclipSky(craft, depth); // 15 skreddersydde bakkenivå-rom (gen/noclip-craft.js)
  if (isScene(layout)) { // scenene fra brevene (gen/noclip-scenes.js), med nivåets variant i tittelkortet
    const scene = sceneLevel(layout, rand, `Level ${depth}`, { margin: SEAM.S });
    if (variant) scene.variant = variant;
    return applyNoclipSky(scene, depth);
  }
  const landmark = landmarkLevel(depth, `Level ${depth}`, { margin: SEAM.S });
  if (landmark) return applyNoclipSky(landmark, depth);
  // Betongsalene, landskapet og de sjeldne nivåene bygges for seg, uten planløsning og spesialrom (gen/zone-own.js).
  const own = ownZone(theme, depth, rand);
  if (own) return getTheme(own.theme).outdoor && !OWN_SKIES.includes(own.theme) ? applyNoclipSky(own, depth) : own;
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
  return applyNoclipSky(needsPad(level, SEAM.S) ? padLevel(level, SEAM.S) : level, depth);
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
  // Åpen døråpning uten lukket dørblad mellom nivåene.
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
  const [lo, hi] = level.seamBand ?? [3, level.h - 3]; // havet: gangene kommer ut på kaiene (gen/sea.js)
  const row = (rows) => randInt(rand, lo, hi - rows);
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
  const midRow = (rows) => Math.floor((rows - 1) / 2);
  const from = entry ? [1.5, out.entry + midRow(inn.rows) + 0.5] : [level.spawn.x, level.spawn.z];
  // Flyturen (gen/flight.js): over byen kommer man bare i lufta – ingen vei graves.
  out.through = !!level.flight || connect(level, from, [level.w - 1.5, out.exit + midRow(outSpec.rows) + 0.5], [SEAM.S, level.w - SEAM.S - 1]); // gen/zone-paths.js
  // Og resten av nivået: det kantene murte inne (was: det man nådde i rånivået), graves fram igjen.
  if (out.through && was && !level.flight) reconnect(level, was, from, [SEAM.S, level.w - SEAM.S - 1]);
  // Og ingen møbler som stenger en del av det (en plante i en smal gang, en rad med stoler på tvers): gen/passage.js.
  if (out.through) openPassages(level, from);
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

/** Hvor høyt gangene i nivå nr. depth ligger over gulvet der (m): mezzaninen og utsiktsnivåene, ellers 0. */
export function zoneBase(depth) {
  if (noclipLevel(depth)?.layout === 'mezzanine') return MEZZANINE.FLOOR;
  if (depth === FLIGHT.DEPTH) return FLIGHT.FLOOR;
  return cityBase(depth) ?? overlookBase(depth);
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
export function makeZone({ index, mood = noclipMood(index + 1), letter = null, taken = false, camp = null }) {
  if (index === END_STORE.INDEX) return endStoreZone();
  const depth = index + 1;
  const rand = mulberry32(levelSeed(depth));
  // Kommer man ikke gjennom til fots (f.eks. et auditorium der gulvet stiger helt opp til gangen ut), lages et nytt.
  let level, seams;
  // Gangene etter overgangens type (gen/seam-kinds.js): nr. depth − 1 inn hit, nr. depth videre.
  const [inn, out] = [seamSpec(depth - 1, LAST_LEVEL), depth === LAST_LEVEL ? END_SEAM : seamSpec(depth, LAST_LEVEL)];
  // Heller ikke når det meste av området ligger utenfor rekkevidde til fots (aulaen på nivå 69: gangen inn ble gravd som en
  // tunnel under et platå 5 m oppe, og 92 % av gulvet var et sted man ikke kom; fant roboten, test/noclip-bot.js).
  // Blant forsøkene man kommer gjennom: det første som når nok, ellers det som når mest; ingen gjennom: det siste (som før).
  const [inMid, outMid] = [Math.floor((inn.rows - 1) / 2), Math.floor((out.rows - 1) / 2)];
  let best = null;
  for (let k = 0; k < 10; k++) {
    const raw = zoneLevel(depth, rand);
    const was = openArea(raw, raw.spawn.x, raw.spawn.z); // det man nådde før stemningen og gangene
    level = (!raw.endless && !raw.mezzanine && !raw.scene && moodLevel(raw, mood, rand, noclipChanges(depth, mood))) || raw; // mezzaninen står ren // mørket kommer gradvis (gen/noclip.js); glassbroen må være lik hele veien
    seams = addSeams(level, rand, { entry: index > 0, inn, out, was, base: zoneBase(depth) });
    if (!seams.through) continue;
    const share = footShare(level, index ? [SEAM.S + 0.5, seams.entry + inMid + 0.5] : [level.spawn.x, level.spawn.z]);
    if (!best || share > best.share) best = { level, seams, share };
    if (share >= FOOT_SHARE || level.flight) break; // flyturen: man går bare på takene
  }
  if (best) ({ level, seams } = best);
  noclipAmbience(level, depth); // nattbassenget (52), fjellutsikt, nivåsignaturer og grunt speilvann (76)
  const startCell = seams.entry !== null ? [SEAM.S, seams.entry + inMid] : [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  placeVignette(level, depth, startCell, seams.exit); // håndkomponerte miniscener langs hovedruten på utvalgte nivåer (ikke mezzaninen og de håndbygde)
  placeShiftProp(level, depth, startCell); // ikke-evklidsk «bak ryggen din»-ting på 8 utvalgte nivåer
  if (depth === 1) placeIntroTape(level, startCell); // umerket intro-kassett i smal inngangspassasje
  placeSurveyorTape(level, depth, startCell, seams.exit); // tolv skjulte Surveyor-kassetter i sideganger/hjørner
  placeCityArchive(level, depth, startCell, seams.exit); // tolv deler av Byens arkiv i betongbyen (gen/city-archive.js)
  const uvM = placeUvMark(level, depth, startCell);
  if (uvM) uvM.uvDepth = depth;
  placeEllisTrace(level, depth, startCell, seams.exit); // tolv hvilehjørner + krittmerker etter Ellis langs reisen
  placeNoclipEnrichments(level, depth, startCell, seams.exit); // unike CRT-PC-er (L21/L85), radioer og meadow-landemerker
  placeWayfinding(level, startCell, seams.exit, out.rows); // EXIT-skilt ved utgangsgangen på store/kommersielle nivåer
  placeSoundscape(level, depth); // eget lydlandskap (regn, heismusikk, maskinrom, hallvind) på utvalgte nivåer
  delete seams.through;
  const furnished = new Set(level.objects); // det som kommer etter (brevet, telefonen, sperren …), må stå
  if (depth === LAST_LEVEL) endDoorway(level, seams.exit);
  if (inn.crawl && seams.entry !== null) crawlSeam(level, 0, seams.entry);
  if (out.crawl) crawlSeam(level, level.w - SEAM.S, seams.exit);
  // Den låste døren i gangen ut på nøkkelnivåene (gen/noclip-gates.js hasGate); de andre nivåene har åpen gjennomgang.
  const gate = hasGate(depth) ? gateDoor(level, seams.exit, out) : null;
  placeMomentProps(level, depth, startCell, seams.exit, out); // 15 taktile interaksjoner (gen/noclip-moments.js)
  if (zoneBase(depth)) raiseSeams(level, zoneBase(depth)); // døren ble satt på gulvhøyde 0
  placePieces(level, depth, seams, inn, out); // heisen, toget, svingdøra … i gangene (gen/seam-pieces.js)
  if (!level.scene && !level.mezzanine) addGallery(level, depth, [SEAM.S, level.w - SEAM.S - 1]); // en etasje til i et rom, i noen nivåer (gen/galleries.js)
  if (letter !== null) {
    // Lappen ved inngangen: i gangen inn, like etter skjøten (midt i gangen) og før åpningen inn i området (gen/letters.js).
    // Med trapp ned i gangen inn henger lappen på den flate ruten rett øst for skjøten.
    const [x0, x1] = inn.lift < 0 ? [seamWest(), seamWest()] : inn.piece && !inn.lift ? [SEAM.S - 1, SEAM.S - 1] : [seamWest() + 1, SEAM.S - 2]; // forbi scenen
    const entry = seams.entry !== null ? { row: seams.entry, rows: inn.rows, x0, x1 } : null;
    const pinned = pinLetter(level, letter, { entry, from: [level.spawn.x, level.spawn.z] });
    // Det brevet snakker om, i området (gen/story.js): på veggene ved inngangen og på gulvet like innenfor, ikke i gangen.
    const start = entry ? [SEAM.S, seams.entry + inMid] : [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
    placeStory(level, letter, mulberry32(levelSeed(depth) + 4242), { start, minX: entry ? seamWest() + 1 : 0, floorX: entry ? SEAM.S : 0, letter: pinned });
    // Allerede tatt: lappen henger ikke der – men alt annet ble lagt som om den gjorde det, så området er det samme.
    if (taken && pinned) level.objects = level.objects.filter((o) => o !== pinned);
  }
  // Småting (gen/noclip-things.js): en telefon som ringer, eller en låst dør med nøkkelen et annet sted. Innenfor gangene (krypegangene).
  const inside = seams.entry !== null ? [SEAM.S, seams.entry + inMid] : [Math.floor(level.spawn.x), Math.floor(level.spawn.z)];
  if (PHONE_LEVELS.includes(depth)) placePhone(level, inside);
  placeThrowables(level, depth, inside);
  if (LOCK_LEVELS.includes(depth)) lockDoor(level, mulberry32(levelSeed(depth) + 9191), inside, [level.w - SEAM.S - 1, seams.exit + outMid], depth);
  if (cctvLevel(depth) || gateItem(depth)?.event === 'feed') placeTv(level, inside); // TV-en som viser deg selv (gen/cctv.js), om møbleringen ikke ga en
  if (photoFrom(depth)) placePhoto(level, inside, photoFrom(depth)); // bildet fra et nivå man var på (gen/noclip-photos.js)
  if (WRONG_DOORS[depth]) placeWrongDoor(level, inside, WRONG_DOORS[depth]); // en dør med feil størrelse (gen/noclip-doors.js)
  // Hendelsen i nivået (gen/noclip-events.js): en radio, en lyd langt borte, lyset som dupper eller ekkoet. Uten tilfeldige tall.
  placeEvent(level, depth, inside, [SEAM.S, level.w - SEAM.S - 1]);
  // Flere ting fra brevene (gen/story-more.js): utklippstavlene på sengene (den siste er sperrens ting), gate 0, risten, høyttaleren.
  placeLetterThings(level, depth, inside);
  // Sperren (gen/noclip-gates.js): døren ut er låst til man har funnet nivåets ting og brukt den.
  const placed = placeGate(level, depth, inside, gate, mulberry32(levelSeed(depth) + 5150));
  // Prislappen på lampen (48): også uten sperre, på tingen scenen satte (gateSpot).
  const thing = placed ?? level.objects.find((o) => o.gateSpot);
  if (thing) dressGate(level, thing, gateItem(depth)?.dress);
  // Det som kom til nå, kan ha stengt en smal gang: møblene rundt tas bort i stedet (gen/passage.js).
  // Fra hele åpningen inn (noe av det som kom til, kan stå i én av rutene der).
  const mouth = seams.entry !== null ? Array.from({ length: inn.rows }, (_, r) => [SEAM.S + 0.5, seams.entry + r + 0.5]) : [[level.spawn.x, level.spawn.z]];
  openPassages(level, mouth, { keep: (o) => !furnished.has(o) });
  // Tingen må nås til fots innen rekkevidde, ikke bak en plante og en pult (fant roboten, test/noclip-bot.js).
  const token = level.gate ? level.objects.find((o) => o.gate === level.gate.depth) : null;
  if (token) reachThing(level, mouth, token, { keep: (o) => !furnished.has(o) });
  placeKinetic(level, depth, inside, [level.w - SEAM.S - 1, seams.exit + outMid]); // tingene de fysiske hendelsene rører, langs veien
  // Surveyor-kassetten eller by-arkivet kan ha stått på et bord som måtte bort: legges ut på nytt om det mangler.
  if (!level.objects.some((o) => o.surveyor)) placeSurveyorTape(level, depth, startCell, seams.exit);
  if (!level.objects.some((o) => o.cityArchive)) placeCityArchive(level, depth, startCell, seams.exit);
  // Leiren man slo og lot stå (gen/camp-site.js): når området lages på nytt (man fortsatte turen), står den der igjen.
  if (camp) level = campLevel(level, camp);
  // Bynivåer: høyeste tak i skjøtgangene så kledningen/taket aldri skjærer gjennom høye trapper/ganger.
  if (level.flight) {
    const seamMax = (x0, x1) => { let top = 0; for (let x = x0; x < x1; x++) for (let z = 0; z < level.h; z++) if (level.tiles[z * level.w + x] !== TILE.WALL) top = Math.max(top, ceilingAt(level, x, z)); return top; };
    level.flight.seamTop = [seamMax(0, SEAM.S), seamMax(level.w - SEAM.S, level.w)];
  }
  // lift: hvor mye høyere neste område ligger (m; view3d/zones.js legger det der og flytter alt når man krysser skjøten).
  // Et område med gangene høyere enn 0 (mezzaninen) ligger så mye lavere, og det neste så mye høyere igjen (zoneBase).
  return { level, ...seams, last: false, seams: { inn: inn.kind, out: out.kind }, lift: out.lift * LIFT + zoneBase(depth) - zoneBase(depth + 1) };
}
