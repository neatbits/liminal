// Tingene brevene i Noclip snakker om, i verden (gen/letters.js): i området der brevet henger, ligger det brevet nevner –
// Surveyorens krittmerker, stolreiret med ferskenboksen, bjella, skuffen fra kjøkkenet, de hundre brevene i rader, firkanten
// ved kanten og den høye som sitter ved den. Brevene og tingene er én historie: man ser det Ellis skrev om. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { objectFits, objectsAt, OBJECTS } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { chairPile } from './chair-piles.js';
import { reachableCells } from './tapes.js';
import { findRooms } from './specials.js';
import { clearObjects } from './safe-change.js';
import { ceilingAt } from '../core/heights.js';

// Krittet på veggene (world/props-story.js tegner dem; v = plassen her). Linjene som de står i brevene.
export const CHALK = [
  { lines: ['→  S 41'], arrow: true }, // 4
  { lines: ['S-38'] }, // 6
  { lines: ['S-35'] },
  { lines: ['S-29', 'the square is not the only door,', 'but it is the only honest one.'] }, // 13
  { lines: ['S-24'], square: true }, // 18: med en firkant med strek over
  { lines: [], square: true, small: true }, // 18: Ellis' egen lille firkant i ankelhøyde
  { lines: ['S-19   S-19   S-19', 'stuck here two days.', "it's lovely. don't stay."] }, // 24
  { lines: ['S-15'], faint: true }, // 28: lavere ned, svakere
  { lines: ['S-12', 'THE ROOMS ARE NOT RANDOM.', 'THEY ARE REMEMBERED.', 'SOMEONE IS REMEMBERING', 'THEM BADLY.'] }, // 38
  { lines: ['S-7', 'FOUND THE EDGE.', 'IT IS A CORRIDOR LIKE ANY OTHER.', 'IT GOES ON.'], red: true }, // 46
  { lines: ["ELLIS. YOU'RE LEAVING", 'A TRAIL. GOOD. SO DID I.'], red: true }, // 51: på gulvet
  { lines: ['S – STOPPED HERE.', 'WAITING.', "KNOCK IF YOU'RE ELLIS."] }, // 58: ved døren (gen/scene-surveyor.js)
  { lines: ['E-60'] }, // 60: Ellis' egne merker
  { lines: ['E-66'], pen: true }, // 66: med penn fra butikken
  { lines: ['E'], pen: true, small: true }, // 77: en liten E nede ved gulvet
  { lines: ['E-88   →   12'], pen: true }, // 88: tolv rom til døren
  { lines: ['S-3'] }, // 58: på en pilar på vei mot døren (gen/scene-surveyor.js)
  { lines: ['S-2'] },
  // Nedtellingen mot den grå døren på nivå 100 (etter E-88 → 12): penn fra butikken på veggene de siste ti nivåene.
  { lines: ['E-91   →   9'], pen: true, small: true }, // 18: nivå 91
  { lines: ['E-92   →   8'], pen: true, small: true }, // 19: nivå 92
  { lines: ['E-93   →   7'], pen: true, small: true }, // 20: nivå 93
  { lines: ['E-95   →   5'], pen: true, small: true }, // 21: nivå 95
  { lines: ['E-98   →   2'], pen: true }, // 22: nivå 98
  { lines: ['E-99   →   1', 'THE GREY DOOR.'], pen: true }, // 23: nivå 99
  // Rommene som teller ned på nivå 6 (gen/scene-countdown.js), med S-38 og S-35 over: ett tall per rom, og rommene krymper.
  { lines: ['S-40'] }, // 24
  { lines: ['S-39'] }, // 25
  { lines: ['S-37'] }, // 26
  { lines: ['S-36'] }, // 27
];

/**
 * Brev nr. (0 = det første) → tingene i området: { id, v? } (id i OBJECTS) eller { set: 'nest' } (stolreiret, gen/chair-piles.js).
 * Det som henger (WALL_IDS), henges på veggene nærmest inngangen; resten står på gulvet like innenfor. beside: ved det forrige.
 * under: på gulvet rett under lappen.
 */
export const STORY = {
  3: [{ id: 'chalk', v: 0 }],
  // 6: S-40 til S-35 står i scenen, ett tall per rom (gen/scene-countdown.js).
  // 8: skoene står pent ved sengen som er sovet i (gen/scene-beds.js).
  9: [{ id: 'note', v: 0 }], // 10: en lapp fra en annen (gen/story-more.js NOTES), lest med E
  12: [{ id: 'chalk', v: 3 }],
  15: [{ id: 'bellstand' }], // bjella på resepsjonen
  21: [{ id: 'tallone', distant: true }], // 22: «It doesn't walk while you're watching it. It only arrives.»
  17: [{ id: 'chalk', v: 4 }, { id: 'chalklow', v: 5 }],
  22: [{ id: 'note', v: 1 }], // 23: «Another letter in someone else's hand»
  23: [{ id: 'chalk', v: 6 }],
  27: [{ id: 'chalklow', v: 7 }],
  30: [{ set: 'nest' }, { id: 'blanket', beside: true }, { id: 'peachtin', beside: true }], // 31: stolreiret med teppet og den tomme boksen
  31: [{ id: 'peachtin' }], // 32: samme bulk
  37: [{ id: 'chalk', v: 8 }],
  39: [{ id: 'note', v: 3 }], // 40: en lapp om byen utenfor vinduene i tårnet (gen/city-tower.js)
  42: [{ id: 'note', v: 2 }], // 43: i Ellis' egen håndskrift: «Don't trust number 41.»
  44: [{ id: 'tallone', distant: true }], // 45: ytterst i en hotellgang, og lar seg se på
  45: [{ id: 'chalk', v: 9 }],
  50: [{ id: 'chalkfloor', v: 10 }],
  // 58: Surveyorens dør med krittet (v 11, 16, 17) står i scenen (gen/scene-surveyor.js).
  59: [{ id: 'chalk', v: 12 }],
  63: [{ id: 'walldrawer' }], // 64: skuffen fra kjøkkenet
  65: [{ id: 'chalk', v: 13 }, { id: 'pen', beside: true }], // 66: E-66, og pennen fra butikken på gulvet ved den
  66: [{ id: 'tallone', behind: true }], // 67: «always one room behind me now» – ved inngangen, bak en
  67: [{ id: 'peachtin' }], // 68: tømt og lagt igjen, med bulken
  71: [{ id: 'drawing' }], // 72: barnetegningen
  76: [{ id: 'chalklow', v: 14 }],
  80: [{ id: 'letterrows', far: true }],
  83: [{ id: 'tallone', distant: true }], // 84: snudd mot en, langt borte // 81: hundre brev i rader (trenger et åpent rom, så den leter lenger inn)
  87: [{ id: 'chalk', v: 15 }], // 88: kanten er funnet, tolv rom lenger inn (døren på nivå 100, gen/zones.js endDoor)
  90: [{ id: 'chalklow', v: 18 }], // 91: nedtelling mot døren (9 igjen)
  91: [{ id: 'chalklow', v: 19 }], // 92: 8 igjen
  92: [{ id: 'chalklow', v: 20 }], // 93: 7 igjen
  94: [{ id: 'chalklow', v: 21 }], // 95: 5 igjen
  95: [{ id: 'receipt', under: true }], // 96: kvitteringen under brevet
  97: [{ id: 'chalk', v: 22 }], // 98: 2 igjen
  98: [{ id: 'chalk', v: 23 }], // 99: 1 igjen – rett før døren tilbake
  // 94: den høye sitter ved døren – på nivå 100, der døren er (gen/zones.js endDoor).
};

const WALL_IDS = new Set(['chalk', 'chalklow', 'walldrawer', 'drawing']);
const FACE = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // forsiden for rot 0–3 (FACING i core/object-pose.js)
const NEAR = 260; // ruter man leter gjennom fra inngangen
const FAR = 4000; // for det som trenger et åpent rom (far)
const TALL_ROOM = 2.5; // m under taket der den høye (2,4 m) står i full høyde
const TALL_LOW = 2.25; // under lavere tak (de lave variantene) står han litt mindre, nesten oppe ved taket (o.scale)
const TALL = 2.4; // m: hvor høy han er (core/object-catalog-story.js)
const BEHIND = 4; // m til siden for inngangen der den står bak en (behind)

/** Rutene fra `start` og innover, de nærmeste først (bredde først over gulv), høyst `limit`. */
function around(level, start, limit = NEAR) {
  const seen = new Set([start.join()]);
  const queue = [start];
  for (let k = 0; k < queue.length && queue.length < limit; k++) {
    const [x, z] = queue[k];
    if (getTile(level, x, z) !== TILE.FLOOR) continue;
    for (const [dx, dz] of FACE) {
      const key = `${x + dx},${z + dz}`;
      if (!seen.has(key)) { seen.add(key); queue.push([x + dx, z + dz]); }
    }
  }
  return queue.filter(([x, z]) => getTile(level, x, z) === TILE.FLOOR);
}

/** Når man fortsatt alt man nådde fra start (before), bortsett fra rutene de nye gjenstandene står på? */
function keepsWay(level, start, before, added) {
  const after = reachableCells(level, start[0], start[1]);
  const under = footprintCells({ ...level, objects: added });
  return ![...before.keys()].some((i) => before[i] && !after[i] && !under.has(i));
}

/**
 * Står gjenstanden i en trang passasje? En rute i en smal gang eller åpning (ikke gulv på begge sider), eller inntil en dør:
 * rutenettet ville fortsatt sagt at veien er åpen, men kroppen kommer ikke forbi.
 */
function inPassage(level, o) {
  const open = (x, z) => getTile(level, x, z) === TILE.FLOOR;
  for (const i of footprintCells({ ...level, objects: [o] })) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if ((!open(x - 1, z) && !open(x + 1, z)) || (!open(x, z - 1) && !open(x, z + 1))) return true;
    if (FACE.some(([dx, dz]) => getTile(level, x + dx, z + dz) === TILE.DOOR)) return true;
  }
  return false;
}

/** Setter inn gjenstanden der den passer, og (med start) bare om den ikke stenger veien. Returnerer den, eller null. */
function put(level, o, start) {
  if (!objectFits(level, o, [...level.objects, o])) return null;
  const before = start && reachableCells(level, start[0], start[1]);
  level.objects = [...level.objects, o];
  if (before && !keepsWay(level, start, before, [o])) {
    level.objects = level.objects.slice(0, -1); // står i veien: ikke her
    return null;
  }
  return o;
}

/**
 * Et helt rom til gjenstanden (de hundre brevene: «a room with a hundred letters on the floor»): et lite, avgrenset rom man når,
 * tømt for møbler, med gjenstanden midt i. Når det ikke er plass noe annet sted. Returnerer gjenstanden, eller null.
 */
function roomFor(level, id, start) {
  const reach = reachableCells(level, start[0], start[1]);
  for (const room of findRooms(level).filter((r) => r.area >= 12 && r.area <= 160 && r.rect >= 0.75 && r.cells.some((i) => reach[i]))) {
    const kept = level.objects;
    clearObjects(level, room.cells);
    const [x, z] = [Math.floor((room.x0 + room.x1) / 2), Math.floor((room.z0 + room.z1) / 2)];
    for (const rot of [0, 1]) {
      const o = put(level, { id, x, z, rot }, start);
      if (o) return o;
    }
    level.objects = kept;
  }
  return null;
}

/** Stolreiret (gen/chair-piles.js) i den første ruten der det får plass uten å stenge veien. Returnerer ruten, eller null. */
function nest(level, rand, cells, start) {
  const before = reachableCells(level, start[0], start[1]);
  for (const [x, z] of cells) {
    const count = level.objects.length;
    if (!chairPile(level, rand, x, z)) continue;
    const pile = level.objects.slice(count);
    if (!pile.some((o) => inPassage(level, o)) && keepsWay(level, start, before, pile)) return [x, z];
    level.objects = level.objects.slice(0, count);
  }
  return null;
}

/**
 * Den høye (brev 22, 45, 67, 84): langt inne (distant: lengst fra inngangen) eller like innenfor inngangen, til siden, så man ser den
 * først når man snur seg (behind). Med forsiden mot inngangen og `vanish`: borte når man har sett den og ser bort (view3d/tall-one.js).
 */
function placeTall(level, item, start, floorX) {
  for (const room of [TALL_ROOM, TALL_LOW]) { // helst der han får full høyde
    const o = placeTallUnder(level, item, start, floorX, room);
    if (o) return o;
  }
  return null;
}

function placeTallUnder(level, item, start, floorX, room) {
  const d = ([x, z]) => Math.hypot(x - start[0], z - start[1]);
  // Alt man når (også gjennom åpninger, som around ikke går gjennom): i de lave variantene er det bare noen få høye partier.
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const cells = [];
  for (let i = 0; i < reach.length; i++) {
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    // Ikke i gangene (de er like brede i begge ender, floorX): den i øst klippes bort bak skjøten.
    if (reach[i] && getTile(level, x, z) === TILE.FLOOR && x >= floorX && x < level.w - floorX && ceilingAt(level, x, z) >= room) cells.push([x, z]);
  }
  // Bak: til siden for inngangen, de nærmeste først – og ellers de nærmeste et stykke unna, i hvilken som helst retning.
  const near = (keep) => cells.filter(keep).sort((a, b) => d(a) - d(b));
  const list = item.behind
    ? [...near(([x, z]) => x <= floorX + 6 && Math.abs(z - start[1]) >= BEHIND), ...near((c) => d(c) >= BEHIND * 1.5)]
    : cells.sort((a, b) => d(b) - d(a));
  for (const [x, z] of list) {
    if (objectsAt(level, x, z).length) continue;
    // Forsiden mot inngangen: den av de fire retningene som peker mest mot den.
    const rot = FACE.map(([fx, fz], r) => [r, fx * (start[0] - x) + fz * (start[1] - z)]).sort((a, b) => b[1] - a[1])[0][0];
    const fit = Math.min(1, Math.round(((ceilingAt(level, x, z) - 0.1) / TALL) * 100) / 100); // under et lavt tak: litt mindre
    const o = { id: item.id, x, z, rot, vanish: true, ...(fit < 1 ? { scale: fit } : {}) };
    if (inPassage(level, o)) continue;
    const placed = put(level, o, start);
    if (placed) return placed;
  }
  return null;
}

/**
 * Legger tingene brev nr. n nevner inn i området (etter pinLetter): på veggene nærmest inngangen og på gulvet like innenfor.
 * start: [x, z] der man kommer inn i området (enden av gangen, eller der man står). minX: ikke vest for dette (skjøten: der
 * tegnes området før). floorX: det som står på gulvet, står øst for dette (ikke i gangen). letter: lappen (kvitteringen
 * ligger under den). Returnerer det som ble satt inn.
 */
export function placeStory(level, n, rand, { start, minX = 0, floorX = 0, letter = null } = {}) {
  const items = STORY[n];
  if (!items) return [];
  const cells = around(level, start).filter(([x]) => x >= minX);
  const floorCells = cells.filter(([x]) => x >= floorX);
  const out = [];
  for (const item of items) {
    // Det en håndbygd scene har satt selv (story: den høye på 45, skuffen på 64, gen/scene-middle.js), legges ikke en gang til.
    if (level.objects.some((o) => o.story && o.id === item.id)) continue;
    const floor = item.far ? around(level, start, FAR).filter(([x]) => x >= floorX) : floorCells;
    if (item.distant || item.behind) {
      const tall = placeTall(level, item, start, floorX);
      if (tall) out.push(tall);
      continue;
    }
    if (item.set === 'nest') {
      const spot = nest(level, rand, floorCells, start);
      if (spot) out.push({ set: 'nest', x: spot[0], z: spot[1] });
      continue;
    }
    if (item.under && letter) { // kvitteringen: på gulvet rett under lappen
      const o = put(level, { id: item.id, x: letter.x, z: letter.z, rot: letter.rot });
      if (o) { out.push(o); continue; }
    }
    // beside: ved det forrige (den høye ved firkanten, teppet og boksen ved stolreiret) – de nærmeste rutene til det først.
    const last = out[out.length - 1];
    const list = item.beside && last?.x !== undefined
      ? [...floor].sort((a, b) => Math.hypot(a[0] - last.x, a[1] - last.z) - Math.hypot(b[0] - last.x, b[1] - last.z))
      : WALL_IDS.has(item.id) ? cells : floor;
    let placed = null;
    // Pilen (CHALK med arrow) peker mot høyre for den som leser: på en vegg som vender mot +z (rot 0) er det videre innover
    // (+x, mot neste skjøt). Først bare slike vegger, så alle.
    const arrow = item.v !== undefined && CHALK[item.v]?.arrow;
    const order = arrow ? [...list.map((c) => [c, [0]]), ...list.map((c) => [c, [1, 2, 3]])] : list.map((c) => [c, [0, 1, 2, 3]]);
    for (const [[x, z], tryRots] of order) {
      if (objectsAt(level, x, z).length) continue;
      if (WALL_IDS.has(item.id)) {
        const side = Math.ceil((OBJECTS[item.id].size[0] - 1) / 2); // ruter på hver side det brede krittet rekker ut over
        for (const rot of tryRots) {
          const [fx, fz] = FACE[rot];
          // Vanlig vegg bak hele bredden (ikke en åpning eller et vindu), og gulv foran.
          const wallAt = (k) => {
            const [cx, cz] = [x - fz * k, z + fx * k];
            const [bx, bz] = [cx - fx, cz - fz];
            return getTile(level, cx, cz) === TILE.FLOOR && getTile(level, bx, bz) === TILE.WALL && !level.meta[bz * level.w + bx];
          };
          if (!Array.from({ length: side * 2 + 1 }, (_, k) => k - side).every(wallAt)) continue;
          if ((placed = put(level, { id: item.id, x, z, rot, ...(item.v !== undefined ? { v: item.v } : {}) }))) break;
        }
      } else {
        const rot = Math.floor(rand() * 4);
        for (const r of [rot, (rot + 1) % 4]) { // begge retninger: et avlangt rom får plass på tvers
          const o = { id: item.id, x, z, rot: r, ...(item.v !== undefined ? { v: item.v } : {}) };
          if (!OBJECTS[item.id].flat && inPassage(level, o)) continue; // flatt (kritt, papir) går man over
          if ((placed = put(level, o, start))) break;
        }
      }
      if (placed) break;
    }
    if (!placed && item.far) placed = roomFor(level, item.id, start);
    if (placed) out.push(placed);
  }
  return out;
}
