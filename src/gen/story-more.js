// Flere ting fra brevene i Noclip (gen/story.js har de første): det som ikke bare legges ved inngangen. Utklippstavler på hver seng
// på sykehuset (41: «They're all blank except the last, which just says ELLIS – waiting» – den siste er nivåets ting, sperren),
// avgangstavlen der én gate ikke er forsinket (62: «BOARDING – gate 0»), det lille rommet med risten som puster inn (65), høyttaleren
// i taket over bassenget som sier navnet (26), navnene på eskene i bodene (35) og prislappen som fortsatt henger på lampen (48). Lappene fra andre (10, 23, 43) står i
// STORY (gen/story.js) med teksten her (NOTES), og leses med E (view3d/noclip-notes.js). Ren logikk.
import { TILE } from '../core/level.js';
import { objectFits } from '../core/objects.js';
import { objectPose, FACING } from '../core/object-pose.js';
import { findRooms } from './specials.js';
import { clearObjects } from './safe-change.js';
import { reachableCells } from './tapes.js';

/** Lappene fra andre (v i STORY): det man leser med E. hand: ukjent håndskrift, eller Ellis' egen (43). */
export const NOTES = [
  { text: "Don't take the stairs if they're warm.", hand: 'other' }, // 10
  { text: "If you're reading this, you came in through the store too. We all did. Saturday afternoons, apparently.", hand: 'round' }, // 23
  { text: "Don't trust number 41.", hand: 'ellis' }, // 43: samme håndskrift, de samme overstrekte sjuerne
  // 40: betongbyen utenfor vinduene i tårnet (gen/city-tower.js) – den runde håndskriften har vært her også.
  { text: "There is a whole concrete city outside these windows — towers as far as the haze reaches, and not one light moving. Every room we walked through is packed inside them.", hand: 'round' },
  { text: 'I rang the bell too.', hand: 'round' }, // 76: på disken ved billettluka, ved klokka (gen/scene-deep.js)
];

export const LETTER_THINGS = {
  BED_TOP: 0.86, // m: oppå dynen på sykehussengen (core/object-catalog-interiors.js hospitalbed)
  FOOT: 0.45, // m fra midten mot fotenden
  VENT_ROOM: [4, 24], // ruter: det lille rommet med risten
  TAG: { lift: 0.3, off: [0.13, 0.1] }, // prislappen henger fra skjermen på lampen (48)
  CAGE: [6, 9], // ruter: bodene i kjelleren (gen/basement-layouts.js storage: 3 dype, 2–3 brede)
  BOX_FRONT: 0.223, // m fra midten av pappesken til forsiden (core/object-catalog-props.js cardbox: 0,44 m)
  LABEL_Y: 0.24, // m: underkanten av navnelappen på esken
};

/**
 * Navnene på eskene i bodene (35), skrevet med tusj på maskeringstape. Aldri Ellis eller June: «I looked for mine. I'm glad I
 * didn't find it.» Den innerste esken har en tom lapp (v = BOX_NAMES.length).
 */
export const BOX_NAMES = [
  'M. HALVORSEN', 'DANA', 'R. OKAFOR', 'THE LINDQVISTS', 'PETER', 'NOOR', 'B. CASTELLANOS', 'WREN', 'K. MORROW', 'AUNTIE JO',
  'S. TANAKA', 'GUS', 'MARGIT', 'L. FERREIRA', 'THEO', 'H. ABERNATHY', 'IDA', 'C. NWOSU', 'ROSALIND', 'J. PARK', 'OLD TOM',
  'VERA', 'D. KOWALSKI', 'MO',
];

/** Hvilke nivåer som får hva (dybde → ting). */
const AT = { 10: metroSpeaker, 26: speaker, 35: cageBoxes, 41: wardFortyOne, 62: gateZero, 65: ventRoom };

/**
 * Legger tingene for nivå `depth` inn i området (før sperren, gen/noclip-gates.js: utklippstavlen på den siste sengen er tingen).
 * start: [x, z] der man kommer inn. Returnerer det som ble satt inn.
 */
export function placeLetterThings(level, depth, start) {
  return AT[depth]?.(level, start) ?? [];
}

const dist = (o, [x, z]) => Math.hypot(o.x - x, o.z - z);

/** Plasserer én takhøyttaler (speak: klippnavn) sentralt over et åpent, tilgjengelig gulvfelt. */
function ceilingSpeaker(level, start, clip, target = null, allow = null) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const [tx, tz] = target ?? [level.w / 2, level.h / 2];
  const cells = [];
  for (let i = 0; i < reach.length; i++) {
    if (!reach[i] || level.tiles[i] !== TILE.FLOOR) continue;
    const [x, z] = [i % level.w, Math.floor(i / level.w)];
    if (allow && !allow(x, z, i)) continue;
    cells.push([x, z]);
  }
  cells.sort((a, b) => Math.hypot(a[0] - tx, a[1] - tz) - Math.hypot(b[0] - tx, b[1] - tz));
  for (const [x, z] of cells) {
    const o = { id: 'speaker', x, z, rot: 0, speak: clip };
    if (!objectFits(level, o, [...level.objects, o])) continue;
    level.objects = [...level.objects, o];
    return o;
  }
  return null;
}

/** 10: T-bane-takhøyttaler over selve perrongen (aldri over sporet/togvogna!). */
function metroSpeaker(level, start) {
  const bench = level.objects.find((o) => o.id === 'indoorbench' || o.id === 'mallbench');
  const target = bench ? [bench.x, bench.z] : [level.w / 2, 4];
  const sp = ceilingSpeaker(level, start, 'pa_metro', target, (_x, _z, i) => (level.floors?.[i] ?? 0) > 0);
  return sp ? [sp] : [];
}

/** 41: utklippstavler på sengene + sykehus-intercom i taket midt i posten («Ellis… room forty-one.»). */
function wardFortyOne(level, start) {
  const out = clipboards(level, start);
  const beds = level.objects.filter((o) => o.id === 'hospitalbed');
  const mid = beds.length
    ? [beds.reduce((s, b) => s + b.x, 0) / beds.length, beds.reduce((s, b) => s + b.z, 0) / beds.length]
    : null;
  const sp = ceilingSpeaker(level, start, 'pa_ward41', mid);
  return sp ? [...out, sp] : out;
}

/** 41: en utklippstavle på hver seng, blanke – den lengst inne sier «ELLIS – waiting» og er nivåets ting. */
function clipboards(level, start) {
  const beds = level.objects.filter((o) => o.id === 'hospitalbed').sort((a, b) => dist(a, start) - dist(b, start));
  // Midt på sengen, litt mot fotenden (forsiden: FACING), ikke ved ruten sengen står i (der er puten). off er i verden
  // (core/object-pose.js). inBed: ligger i senga, ikke «i» den (core/objects.js objectFits, som ekspeditøren på mezzaninen).
  const boards = beds.map((bed, k) => {
    const p = objectPose(level, bed);
    const [fx, fz] = FACING[bed.rot & 3];
    const off = [p.x + fx * LETTER_THINGS.FOOT - (bed.x + 0.5), p.z + fz * LETTER_THINGS.FOOT - (bed.z + 0.5)];
    return { id: 'clipboard', x: bed.x, z: bed.z, rot: bed.rot, lift: LETTER_THINGS.BED_TOP, off, inBed: 'hospitalbed',
      ...(k === beds.length - 1 ? { v: 1, gateSpot: true } : { v: 0 }) };
  });
  level.objects = [...level.objects, ...boards];
  return boards;
}

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Rotasjonen som får forsiden (FACING) til å peke mest mot (dx, dz). */
const rotToward = (dx, dz) => [0, 1, 2, 3].reduce((best, r) => (FACING[r][0] * dx + FACING[r][1] * dz > FACING[best][0] * dx + FACING[best][1] * dz ? r : best), 0);

/** En bod: et lite rom av bare gulv med én dør. Gir døren (indeks), eller null. */
function cageDoor(level, room) {
  const [lo, hi] = LETTER_THINGS.CAGE;
  if (room.area < lo || room.area > hi || !room.cells.every((i) => level.tiles[i] === TILE.FLOOR)) return null;
  const doors = new Set();
  for (const i of room.cells) for (const [dx, dz] of SIDES) if (level.tiles[i + dz * level.w + dx] === TILE.DOOR) doors.add(i + dz * level.w + dx);
  return doors.size === 1 ? [...doors][0] : null;
}

/** Pappesken i boden: den som står der fra før, ellers en ny så langt inn som den får plass, med forsiden mot døren. */
function cageBox(level, room, door) {
  const { w } = level;
  const inside = new Set(room.cells);
  const old = level.objects.find((o) => o.id === 'cardbox' && inside.has(o.z * w + o.x));
  if (old) return old;
  const [dx, dz] = [door % w, Math.floor(door / w)];
  const far = room.cells.map((i) => [i % w, Math.floor(i / w)]).filter(([x, z]) => Math.abs(x - dx) + Math.abs(z - dz) > 1)
    .sort((a, b) => Math.hypot(b[0] - dx, b[1] - dz) - Math.hypot(a[0] - dx, a[1] - dz));
  for (const [x, z] of far) {
    const o = { id: 'cardbox', x, z, rot: rotToward(dx - x, dz - z) };
    if (!objectFits(level, o, [...level.objects, o])) continue;
    level.objects = [...level.objects, o];
    return o;
  }
  return null;
}

/**
 * 35: en pappeske i hver bod, med et navn på (BOX_NAMES); den innerste har en tom lapp. Lappen er maskeringstape på forsiden
 * (off i verden, core/object-pose.js; inBed: sitter på esken, ikke i den, core/objects.js objectFits).
 */
function cageBoxes(level, start) {
  const cages = findRooms(level).map((room) => ({ room, door: cageDoor(level, room) })).filter((c) => c.door !== null)
    .sort((a, b) => dist({ x: a.room.x0, z: a.room.z0 }, start) - dist({ x: b.room.x0, z: b.room.z0 }, start));
  const boxes = cages.map(({ room, door }) => cageBox(level, room, door)).filter(Boolean);
  const { BOX_FRONT, LABEL_Y } = LETTER_THINGS;
  const labels = boxes.map((box, k) => {
    const p = objectPose(level, box);
    const [fx, fz] = FACING[box.rot & 3];
    const v = k === boxes.length - 1 ? BOX_NAMES.length : (k * 7) % BOX_NAMES.length; // naboboder får ulike navn
    return { id: 'boxname', x: box.x, z: box.z, rot: box.rot & 3, v, lift: LABEL_Y, inBed: 'cardbox',
      off: [p.x + fx * BOX_FRONT - (box.x + 0.5), p.z + fz * BOX_FRONT - (box.z + 0.5)] };
  });
  level.objects = [...level.objects, ...labels];
  return labels;
}

/** 62: én av avgangstavlene viser BOARDING – gate 0 (den nærmest inngangen, så man ser den). */
function gateZero(level, start) {
  const board = level.objects.filter((o) => o.id === 'fids').sort((a, b) => dist(a, start) - dist(b, start))[0];
  if (!board) return [];
  const swapped = { ...board, id: 'fidsgate0' };
  level.objects = level.objects.map((o) => (o === board ? swapped : o));
  return [swapped];
}

/** 65: et lite rom man når, tømt, med en rist midt i gulvet som puster inn (breath: audio/placed-sources.js). */
function ventRoom(level, start) {
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const [lo, hi] = LETTER_THINGS.VENT_ROOM;
  const rooms = findRooms(level).filter((r) => r.area >= lo && r.area <= hi && r.cells.some((i) => reach[i]) && r.cells.every((i) => level.tiles[i] === TILE.FLOOR))
    .sort((a, b) => a.area - b.area);
  const room = rooms[0];
  if (!room) return [];
  clearObjects(level, room.cells);
  const [x, z] = [Math.floor((room.x0 + room.x1) / 2), Math.floor((room.z0 + room.z1) / 2)];
  const vent = { id: 'floorvent', x, z, rot: 0, breath: true };
  level.objects = [...level.objects, vent];
  return [vent];
}

/**
 * 26: en høyttaler i taket over bassengkanten, der den er nærmest midten av vannet (speak: view3d/noclip-notes.js spiller
 * navnet derfra). Over gulv: det som henger i taket, må ha gulv under seg som alt annet (core/objects.js objectFits).
 */
function speaker(level) {
  const { w } = level;
  const water = [];
  const edge = [];
  for (let i = 0; i < level.tiles.length; i++) {
    const [x, z] = [i % w, Math.floor(i / w)];
    if (level.tiles[i] === TILE.WATER) water.push([x, z]);
    else if (level.tiles[i] === TILE.FLOOR && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => level.tiles[(z + dz) * w + x + dx] === TILE.WATER)) edge.push([x, z]);
  }
  if (!water.length || !edge.length) return [];
  const [cx, cz] = water.reduce(([a, b], [x, z]) => [a + x / water.length, b + z / water.length], [0, 0]);
  for (const [x, z] of edge.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz))) {
    const o = { id: 'speaker', x, z, rot: 0, speak: true };
    if (!objectFits(level, o, [...level.objects, o])) continue;
    level.objects = [...level.objects, o];
    return [o];
  }
  return [];
}

/** Det som hører til nivåets ting (gate-items.js dress): prislappen henger fra lampen på nivå 48. */
export function dressGate(level, token, dress) {
  if (dress !== 'pricetag' || !token) return null;
  const { lift, off } = LETTER_THINGS.TAG;
  // inBed: henger på lampen, ikke i den (core/objects.js objectFits).
  const tag = { id: 'pricetag', x: token.x, z: token.z, rot: token.rot, lift: (token.lift ?? 0) + lift, off: [(token.off?.[0] ?? 0) + off[0], (token.off?.[1] ?? 0) + off[1]], inBed: token.id };
  level.objects = [...level.objects, tag];
  return tag;
}
