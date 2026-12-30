// Tolv skjulte lydkassetter fra Surveyoren (personen bak krittmerkene S-41, S-19) gjemt litt utenfor
// hovedruten på tolv ikoniske Noclip-nivåer. Valgfri utforskningsbelønning; lagres i loadRuns().facts.tapes.
// Ren data og logikk – ingen three.js eller lydmotor.
import { TILE, LIGHT, canHaveLight } from '../core/level.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { footprintCells } from '../core/object-pose.js';
import { findLoops } from '../world/anomalies.js';
import { walkReach } from './zone-paths.js';
import { SEAM } from './zone-corridor.js';

const LOOP_MARGIN = 1; // ruter rundt en uendelig gang (lyset over kassetten når ut i nabo-ruten)

/** Umerket intro-kassett i starten av første nivå (ikke fra Surveyoren): ligger rett i inngangspassasjen. */
export const INTRO_TAPE = Object.freeze({
  depth: 1,
  clip: 'intro_tape',
  code: 'SIDE A',
  title: 'Play Me',
  label: 'UNLABELLED CASSETTE · FOUND IN LEVEL 1',
  synth: true,
  text:
    'If you’re listening to this, you already stepped through the wall. One moment it’s an ordinary Saturday — a small store, the hum of a checkout, sunlight on the parking lot. And then the trapdoor beneath our feet swings open. We find ourselves in bottomless free fall. We are lost in a great darkness, and there’s no one to send out a search party. Given so harsh a reality, of course we’re tempted to shut our eyes and pretend that we’re safe and snug at home — that the endless corridors, the buzzing lights, the fall itself, is only a bad dream. You can stand still and wait for someone to call your name. Many have tried. The lights keep humming either way. So keep your eyes open. Keep walking. Look closely at the rooms that don’t quite belong — because somewhere far ahead, past all the empty halls, there is still a door back to Saturday.',
});

export const SURVEYOR_TAPES = Object.freeze([
  {
    depth: 6,
    code: 'S-01',
    title: 'Chalk Inventory',
    text: 'Surveyor log S-01: Two boxes of white chalk left. The rooms are shrinking room by room, and the pillars repeat every six metres — except the fourth one, which is seven.',
  },
  {
    depth: 10,
    code: 'S-02',
    title: 'Line 0',
    text: 'Surveyor log S-02: Another metro platform under the concrete towers. A train idles with its lights on, no driver, and the rails end dead ten metres past the tunnel mouth.',
  },
  {
    depth: 18,
    code: 'S-03',
    title: 'The Chlorine Count',
    text: 'Surveyor log S-03: Paced the racing lanes twice. Twenty-five metres heading east, twenty-seven coming back. The city stretches behind you so you stop trying to return.',
  },
  {
    depth: 21,
    code: 'S-04',
    title: 'Uncatalogued',
    text: 'Surveyor log S-04: Every volume in the reading hall is blank ruled paper. When the lamps cut out just now, something taller than the arches stood at the far end watching me.',
  },
  {
    depth: 28,
    code: 'S-05',
    title: 'Reel Four',
    text: 'Surveyor log S-05: Checked the projection booth — no film, just a white bulb spinning dust. Whoever is dreaming these rooms up remembers the light, not the movie.',
  },
  {
    depth: 35,
    code: 'S-06',
    title: 'The Cages',
    text: 'Surveyor log S-06: Padlocked storage cages, each box taped with a shopper’s name from the furniture store. Left an arrow toward the east seam so the next person doesn’t stall here.',
  },
  {
    depth: 42,
    code: 'S-07',
    title: 'Concrete Echo',
    text: 'Surveyor log S-07: Saw the scale model four rooms back. Every tower in this megacity rings one furniture store at the center. Clapped once here — the echo came back from the wrong corner.',
  },
  {
    depth: 47,
    code: 'S-08',
    title: 'Under the Dome',
    text: 'Surveyor log S-08: High tiled arches over warm dark water. If you stop moving for a full minute, the electrical hum turns into the store’s four-bar song.',
  },
  {
    depth: 50,
    code: 'S-09',
    title: 'Halfway Mark',
    text: 'Surveyor log S-09: Fifty seams crossed and running out of chalk. Found a handwritten letter pinned by the corridor — someone named Ellis came through the store after me. I’m leaving them a trail.',
  },
  {
    depth: 61,
    code: 'S-10',
    title: 'Under Glass',
    text: 'Surveyor log S-10: Real palms, wet moss, grey sky through iron glass. Sat on the pavilion bench for an hour and almost forgot what day I left the store. Don’t sit down.',
  },
  {
    depth: 71,
    code: 'S-11',
    title: 'The Crossing',
    text: 'Surveyor log S-11: Do not look back on the glass skybridge over the towers. The concrete city only holds what your eyes are anchored to — keep looking east.',
  },
  {
    depth: 97,
    code: 'S-12',
    title: 'Almost Saturday',
    text: 'Surveyor log S-12: Last tape. Looked down from the mezzanine and saw the cashier from the tills asleep on a bed, the tall one keeping watch. The city is his Saturday. Leaving this for Ellis — the door out is real.',
  },
]);

export const SURVEYOR_BY_DEPTH = new Map(SURVEYOR_TAPES.map((t) => [t.depth, t]));

/**
 * Plasserer den umerkede intro-kassetten i en smal 1-rute bred inngangspassasje rett foran start i første nivå,
 * slik at spilleren er nødt til å gå rett forbi den.
 */
export function placeIntroTape(level, start) {
  const [sx, sz] = start;
  // Bygg en kort, smal passasje (3 m) rett østover fra start med vegger på begge sider der gulvet er ledig.
  for (let dx = 2; dx <= 4; dx++) {
    const x = sx + dx;
    if (x >= level.w - 2) continue;
    for (const dz of [-1, 1]) {
      const z = sz + dz;
      const i = z * level.w + x;
      if (z <= 1 || z >= level.h - 2 || level.tiles[i] !== TILE.FLOOR) continue;
      if (level.objects.some((o) => o.x === x && o.z === z)) continue;
      level.tiles[i] = TILE.WALL;
      level.lights[i] = LIGHT.NONE;
    }
  }
  const tx = sx + 3;
  const o = { id: 'cassette', x: tx, z: sz, rot: 3, introTape: true };
  const next = [...level.objects, o];
  if (objectFits({ ...level, objects: next }, o, next)) {
    level.objects = next;
    const c = sz * level.w + tx;
    if (canHaveLight(level.tiles[c])) level.lights[c] = LIGHT.ON;
    return o;
  }
  return null;
}

/** Plasserer Surveyorens kassett på et rolig sted litt til side for hovedveien på de 12 utvalgte nivåene. */
export function placeSurveyorTape(level, depth, start, exitRow) {
  const tape = SURVEYOR_BY_DEPTH.get(depth);
  if (!tape) return null;
  const reach = walkReach(level, start[0] + 0.5, start[1] + 0.5);
  const taken = footprintCells(level);
  const counts = new Map();
  for (const o of level.objects) {
    const k = o.z * level.w + o.x;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  // På et uendelig nivå (glassbroen, nivå 71) gjentar gangen seg bare så lenge alt i den er likt: kassetten og lyset over den
  // må ligge utenfor løkkene (world/anomalies.js), ellers krymper løkken eller blir borte, og broen blir en vanlig gang.
  const loops = level.endless ? findLoops(level) : [];
  const inLoop = (x, z) => loops.some((l) => {
    const [u, v] = l.axis === 'x' ? [x, z] : [z, x];
    return u >= l.u0 - LOOP_MARGIN && u <= l.u1 + LOOP_MARGIN && v >= l.v0 - LOOP_MARGIN && v <= l.v1 + LOOP_MARGIN;
  });
  const minX = SEAM.S + 3;
  const maxX = level.w - SEAM.S - 4;
  const midZ = exitRow !== undefined ? (start[1] + exitRow + 1) / 2 : level.h / 2;
  // Foretrekk bord/pult eller stille hjørner litt unna midtlinjen (utforskningsbelønning).
  const surfaces = level.objects.filter(
    (o) => OBJECTS[o.id]?.surface && o.x >= minX && o.x <= maxX && reach[o.z * level.w + o.x] && counts.get(o.z * level.w + o.x) === 1 && !inLoop(o.x, o.z),
  );
  // S-01 (nivå 6): legg den første Surveyor-kassetten tydelig langs hovedruten rett innenfor inngangen,
  // så spilleren oppdager at Surveyor-kassettene finnes. S-02–S-12 gjemmes lenger ut til siden som utforskningsbelønning.
  const first = depth === SURVEYOR_TAPES[0].depth;
  const score = first
    ? (x, z) => -Math.abs(z - start[1]) * 3.0 - Math.abs(x - (minX + 6)) * 0.9
    : (x, z) => Math.abs(z - midZ) * 1.4 - Math.abs(x - (minX + maxX) * 0.5) * 0.25;
  const candidates = surfaces
    .sort((a, b) => score(b.x, b.z) - score(a.x, a.z))
    .map((s) => ({ id: 'cassette', x: s.x, z: s.z, rot: s.rot, surveyor: depth }));
  const floorSpots = [];
  for (let z = 2; z < level.h - 2; z++) {
    for (let x = minX; x <= maxX; x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR || taken.has(i) || inLoop(x, z)) continue;
      floorSpots.push([x, z]);
    }
  }
  floorSpots.sort((a, b) => score(b[0], b[1]) - score(a[0], a[1]));
  for (const [x, z] of floorSpots.slice(0, 60)) candidates.push({ id: 'cassette', x, z, rot: (x + z) % 4, surveyor: depth });
  for (const o of candidates) {
    const next = [...level.objects, o];
    if (objectFits({ ...level, objects: next }, o, next)) {
      level.objects = next;
      const c = o.z * level.w + o.x;
      if (canHaveLight(level.tiles[c])) level.lights[c] = LIGHT.ON;
      return o;
    }
  }
  return null;
}
