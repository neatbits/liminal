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

export const SURVEYOR_TAPES = Object.freeze([
  {
    depth: 6,
    code: 'S-01',
    title: 'Chalk Inventory',
    text: 'Surveyor log S-01: Two boxes of white chalk left. The pillars repeat every six metres, except the fourth one, which is seven.',
  },
  {
    depth: 10,
    code: 'S-02',
    title: 'Line 0',
    text: 'Surveyor log S-02: A train sits on the track with its interior lights on. No timetable, no driver, and the rails end ten metres past the tunnel mouth.',
  },
  {
    depth: 18,
    code: 'S-03',
    title: 'The Chlorine Count',
    text: 'Surveyor log S-03: Measured the competition lanes twice. Both times I got twenty-five metres going east and twenty-seven coming back.',
  },
  {
    depth: 21,
    code: 'S-04',
    title: 'Uncatalogued',
    text: 'Surveyor log S-04: Every spine in the reading hall is bound in the same cloth. Opened three at random: blank paper, ruled in faint pencil.',
  },
  {
    depth: 28,
    code: 'S-05',
    title: 'Reel Four',
    text: 'Surveyor log S-05: The projector has been running since I arrived. Looked up at the booth — just a bright white lamp and dust turning slowly.',
  },
  {
    depth: 35,
    code: 'S-06',
    title: 'The Cages',
    text: 'Surveyor log S-06: Someone wrote names on the boxes before I got here. Left a spare chalk arrow near the exit so the next person does not circle back.',
  },
  {
    depth: 42,
    code: 'S-07',
    title: 'Concrete Echo',
    text: 'Surveyor log S-07: Clapped once in the centre hall. The echo came back half a second too late, and from the wrong corner.',
  },
  {
    depth: 47,
    code: 'S-08',
    title: 'Under the Dome',
    text: 'Surveyor log S-08: Water under the high tiles is warmer than the air. If you stay still for a minute, the hum almost sounds like a choir.',
  },
  {
    depth: 50,
    code: 'S-09',
    title: 'Halfway Mark',
    text: 'Surveyor log S-09: Fifty seams crossed. Found a handwritten letter pinned by the corridor — someone named Ellis is walking the same direction.',
  },
  {
    depth: 61,
    code: 'S-10',
    title: 'Under Glass',
    text: 'Surveyor log S-10: Real palms, real moss, overcast sky above the iron arches. Sat on the bench by the pavilion for an hour and almost forgot the store.',
  },
  {
    depth: 71,
    code: 'S-11',
    title: 'The Crossing',
    text: 'Surveyor log S-11: Do not look back on the glass bridge. The railing behind you shortens while the mist ahead stays the same length.',
  },
  {
    depth: 97,
    code: 'S-12',
    title: 'Almost Saturday',
    text: 'Surveyor log S-12: Last tape. From the mezzanine you can almost hear the checkout bell again. Leaving this here in case Ellis still needs proof the way out is real.',
  },
]);

export const SURVEYOR_BY_DEPTH = new Map(SURVEYOR_TAPES.map((t) => [t.depth, t]));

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
  const score = (x, z) => Math.abs(z - midZ) * 1.4 - Math.abs(x - (minX + maxX) * 0.5) * 0.25;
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
