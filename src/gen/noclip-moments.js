// Femten håndlagde, taktile interaksjoner spredt over Noclip-reisen (nivå 3, 4, 16, 23, 25, 28, 34, 38, 39, 48, 53, 62, 66, 78, 91):
// fysiske billetter som mates ut av automater, nøkkel fra resepsjonen, boardingkort ved gaten, kinoprojektor, viadukt-sikring,
// miniatyrlys i modellbyen, rullebanelys før avgang, kassaapparatet på nivå 48, operasjonslampe, samlebåndskontroll, havnelys og
// taubanepass. Ren logikk og data (ingen three.js) – 3D-effekter og tilstand ligger i view3d/noclip-moments.js og moment-fx.js.
import { TILE, getTile, inBounds } from '../core/level.js';
import { OBJECTS, objectFits, objectsAt } from '../core/objects.js';
import { floorAt } from '../core/heights.js';
import { walkReach } from './zone-paths.js';
import { gateDoor } from './noclip-gates.js';
import { SEAM } from './zone-corridor.js';

const DIRS = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]; // [dx, dz, rot med rygg mot veggen]

/** Nivåene der man må gjennom en naturlig handling før kjøretøyet går eller utgangsdøren åpnes. */
export const MOMENT_DOOR_LEVELS = new Set([23, 25, 62]);

/** Definisjonen av alle 15 interaksjonene, slått opp på nivånummer (depth). */
export const NOCLIP_MOMENTS = Object.freeze({
  3: {
    kind: 'metro',
    need: 'A ticket is needed before departure – use the ticket machine in the concourse.',
    roles: {
      ticket: { prompt: 'buy a subway ticket', done: 'Ticket printed · ZONE 0 — ONE WAY. The train is ready.', again: 'You already have a subway ticket. Board the train.' },
      gate: { prompt: 'validate your ticket', need: 'INSUFFICIENT FARE – buy a ticket at the machine first.', done: 'Ticket validated. Please board the train.' },
    },
  },
  4: {
    kind: 'carwash',
    roles: {
      wash: { prompt: 'start the car wash', done: 'PROGRAM 4 – ACTIVE. Brushes spinning, blank receipt printed.', again: 'The car wash brushes are already running.' },
    },
  },
  16: {
    kind: 'hotelbell',
    roles: {
      bell: { prompt: 'ring the service bell', done: 'A crisp ring. You wait in the quiet …', echo: 'Three rooms deeper in the dark, a second bell answers back.' },
    },
  },
  23: {
    kind: 'hotelkey',
    need: 'Locked. Take a room key from the rack behind reception.',
    roles: {
      key: { prompt: 'take room key 204 from the rack', done: 'Brass key #204. Somewhere ahead, the lobby door unlocks.', again: 'You already took room key #204.' },
    },
  },
  25: {
    kind: 'gate14',
    need: 'Gate 14 closed. Print your boarding pass at check-in and scan it at the gate desk.',
    roles: {
      pass: { prompt: 'print your boarding pass', done: 'BOARDING PASS · GATE 14 · SEAT 0A. Scan it at the gate desk.', again: 'You already have your Gate 14 boarding pass.' },
      scan: { prompt: 'scan boarding pass at Gate 14', need: 'Print your boarding pass at the check-in desks first.', done: 'GATE 14 — NOW BOARDING. The exit door unlocks.' },
    },
  },
  28: {
    kind: 'projector',
    roles: {
      projector: { prompt: 'switch on the cinema projector', offPrompt: 'switch off the cinema projector', done: 'The projector clatters to life. Archival slides flicker across the giant screen.', off: 'The projector clicks off. The screen fades to black.' },
    },
  },
  34: {
    kind: 'viaduct',
    roles: {
      breaker: { prompt: 'flip the viaduct breaker', done: 'A heavy clunk. Lights surge down the viaduct into the concrete haze.', again: 'The viaduct circuit is already live.' },
    },
  },
  38: {
    kind: 'modelcity',
    roles: {
      model: { prompt: 'switch on the model lighting', offPrompt: 'switch off the model lighting', done: 'Tiny warm lights glow inside the miniature furniture store at the center.', off: 'The miniature lights fade back out.' },
    },
  },
  39: {
    kind: 'preflight',
    need: 'Flip the hangar switch on the wall to power the runway lights before takeoff.',
    roles: {
      preflight: { prompt: 'power runway lights & start pre-flight', done: 'Runway beacons live. The propeller catches and settles into a steady idle.', again: 'Runway lights are on and the engine is idling. Climb into the plane.' },
    },
  },
  48: {
    kind: 'showroom',
    roles: {
      till: { prompt: 'ring up the $34 lamp', done: '1 × READING LAMP · $34.00 · SATURDAY. A warm glow fills the counter.', again: 'The receipt still reads $34.00 · SATURDAY.' },
    },
  },
  49: {
    kind: 'parking',
    roles: {
      meter: { prompt: 'print a parking ticket', done: 'LOT 49 · SAT 1991-09-01 · 15:00 · VALID INDEFINITELY.', again: 'The slot is warm. Your ticket still reads VALID INDEFINITELY.' },
    },
  },
  50: {
    kind: 'bookstacks',
    roles: {
      stacks: { prompt: 'switch on the stack reading lights', offPrompt: 'switch off the stack reading lights', done: 'Warm reading lamps bloom down the center aisle of the endless stacks.', off: 'The stack reading lamps click off.' },
    },
  },
  53: {
    kind: 'theatre',
    roles: {
      surgical: { prompt: 'switch on the surgical lamp', offPrompt: 'switch off the surgical lamp', done: 'The surgical lamp blazes down onto the empty operating table.', off: 'The surgical lamp clicks off.' },
    },
  },
  59: {
    kind: 'lamproom',
    roles: {
      lamp: { prompt: 'switch off the lamp', offPrompt: 'switch on the lamp', done: 'Click. Outside the little house, all at once, the day goes out.', off: 'Click. Daylight washes back over the meadow outside.' },
    },
  },
  62: {
    kind: 'gate0',
    need: 'Gate 0 sealed. Print the Gate 0 pass at the desk and scan it at the gate.',
    roles: {
      pass: { prompt: 'print the Gate 0 boarding pass', done: 'GATE 0 · DESTINATION: ——— · BOARDING: NOW. Scan it by the gate door.', again: 'You already hold the Gate 0 pass.' },
      scan: { prompt: 'scan the Gate 0 pass', need: 'Print the Gate 0 pass at the check-in desk first.', done: 'BOARDING ACCEPTED · GATE 0. The corridor ahead unlocks.' },
    },
  },
  66: {
    kind: 'conveyors',
    roles: {
      belts: { prompt: 'toggle the conveyor belts', states: ['Conveyor belts reversed.', 'Conveyor belts stopped.', 'Conveyor belts running forward.'] },
    },
  },
  78: {
    kind: 'harbour',
    need: 'Flip the pier switch to light the harbour beacon and cast off first.',
    roles: {
      beacon: { prompt: 'light the harbour beacon & cast off', done: 'Across the mist, the harbour light flares up. Mooring lines cast off.', again: 'The harbour beacon is lit and the boat is ready to sail.' },
    },
  },
  83: {
    kind: 'floodlight',
    roles: {
      floodlight: { prompt: 'switch on the gallery floodlights', offPrompt: 'switch off the gallery floodlights', done: 'Heavy sodium floodlights wake up, sweeping across the pink concrete hall.', off: 'The concrete hall settles back into dusk.' },
    },
  },
  91: {
    kind: 'cablepass',
    need: 'Pick up a cable car pass at the check-in desk before boarding.',
    roles: {
      pass: { prompt: 'print a cable car pass', done: 'CANYON LINE · TOWER TO TOWER. The cable car is cleared for boarding.', again: 'You already have a cable car pass. Head to the platform.' },
      gate: { prompt: 'scan your cable car pass', need: 'Print a cable car pass at the check-in desk first.', done: 'Pass accepted. The overhead wheels hum to life.' },
    },
  },
});

export const MOMENT_DEPTHS = Object.freeze(Object.keys(NOCLIP_MOMENTS).map(Number).sort((a, b) => a - b));

/** Plasserer en gjenstand nær (tx, tz) i en gangbar rute i samme høyde, gjerne med ryggen mot vegg (`wall`). */
function placeNear(level, id, [tx, tz], reach, { wall = false, floor = null, surface = false } = {}) {
  const cands = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = SEAM.S; x < level.w - SEAM.S; x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR || level.below?.[i]) continue;
      if (floor !== null && Math.abs(floorAt(level, x, z) - floor) > 0.4) continue;
      const existing = objectsAt(level, x, z);
      if (surface) {
        if (existing.length !== 1 || !OBJECTS[level.objects[existing[0]].id]?.surface) continue;
        cands.push([x, z, level.objects[existing[0]].rot, Math.hypot(x - tx, z - tz)]);
        continue;
      }
      if (existing.length) continue;
      if (wall) {
        const hit = DIRS.find(([dx, dz]) => inBounds(level, x + dx, z + dz) && getTile(level, x + dx, z + dz) === TILE.WALL);
        if (!hit) continue;
        cands.push([x, z, hit[2], Math.hypot(x - tx, z - tz)]);
      } else {
        cands.push([x, z, 0, Math.hypot(x - tx, z - tz)]);
      }
    }
  }
  cands.sort((a, b) => a[3] - b[3]);
  for (const [x, z, rot] of cands) {
    const o = { id, x, z, rot };
    const next = [...level.objects, o];
    if (objectFits({ ...level, objects: next }, o, next)) {
      level.objects = next;
      return o;
    }
  }
  return null;
}

const tagAll = (level, id, depth, role) => {
  let n = 0;
  for (const o of level.objects) if (o.id === id) { o.moment = { depth, role }; n++; }
  return n;
};

/** Merker og (ved behov) plasserer de interaktive gjenstandene for nivå `depth`. Kalles fra gen/zones.js. */
export function placeMomentProps(level, depth, start, exit, outSpec) {
  const spec = NOCLIP_MOMENTS[depth];
  if (!spec) return null;
  const reach = walkReach(level, start[0] + 0.5, start[1] + 0.5);
  const fy = floorAt(level, start[0], start[1]);

  if (depth === 3) {
    tagAll(level, 'cardmachine', 3, 'ticket');
    tagAll(level, 'turnstile', 3, 'gate');
  } else if (depth === 4) {
    if (!tagAll(level, 'cardmachine', 4, 'wash')) {
      const o = placeNear(level, 'cardmachine', [60, 12], reach, { floor: 0 });
      if (o) o.moment = { depth: 4, role: 'wash' };
    }
  } else if (depth === 16) {
    if (!tagAll(level, 'deskbell', 16, 'bell')) {
      const o = placeNear(level, 'deskbell', [Math.floor(level.w * 0.42), start[1]], reach, { surface: true })
        ?? placeNear(level, 'deskbell', [Math.floor(level.w * 0.42), start[1]], reach);
      if (o) o.moment = { depth: 16, role: 'bell' };
    }
  } else if (depth === 23) {
    tagAll(level, 'keyrack', 23, 'key');
  } else if (depth === 25) {
    tagAll(level, 'checkin', 25, 'pass');
    tagAll(level, 'gatedesk', 25, 'scan');
  } else if (depth === 28) {
    const o = placeNear(level, 'fusebox', [SEAM.S + 9, Math.floor(level.h / 2)], reach, { wall: true });
    if (o) o.moment = { depth: 28, role: 'projector' };
  } else if (depth === 34) {
    const o = placeNear(level, 'fusebox', [18, 28], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 34, role: 'breaker' };
  } else if (depth === 38) {
    if (!tagAll(level, 'deskbell', 38, 'model')) tagAll(level, 'receptiondesk', 38, 'model');
  } else if (depth === 39) {
    const o = placeNear(level, 'fusebox', [24, 28], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 39, role: 'preflight' };
  } else if (depth === 48) {
    const lamp = level.objects.find((o) => o.id === 'tablelamp');
    const target = lamp ? [lamp.x - 1, lamp.z] : [Math.floor(level.w / 2), Math.floor(level.h * 0.7)];
    const reg = placeNear(level, 'register', target, reach, { surface: true }) ?? placeNear(level, 'register', target, reach);
    if (reg) reg.moment = { depth: 48, role: 'till' };
    if (lamp) lamp.moment = { depth: 48, role: 'till' };
  } else if (depth === 49) {
    const o = placeNear(level, 'cardmachine', [Math.floor(level.w * 0.42), Math.floor(level.h / 2)], reach, { floor: fy });
    if (o) o.moment = { depth: 49, role: 'meter' };
  } else if (depth === 50) {
    const o = placeNear(level, 'fusebox', [SEAM.S + 6, Math.floor(level.h / 2)], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 50, role: 'stacks' };
  } else if (depth === 53) {
    const o = placeNear(level, 'fusebox', [Math.floor(level.w / 2), 2], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 53, role: 'surgical' };
  } else if (depth === 59) {
    tagAll(level, 'tablelamplit', 59, 'lamp');
  } else if (depth === 62) {
    tagAll(level, 'checkin', 62, 'pass');
    const door = level.objects.find((o) => o.id === 'walldoor') ?? level.objects.find((o) => o.id === 'luggage');
    if (door) door.moment = { depth: 62, role: 'scan' };
  } else if (depth === 66) {
    const o = placeNear(level, 'fusebox', [SEAM.S + 1, 29], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 66, role: 'belts' };
  } else if (depth === 78) {
    const o = placeNear(level, 'fusebox', [SEAM.S + 1, Math.floor(level.h / 2)], reach, { wall: true, floor: 0 });
    if (o) o.moment = { depth: 78, role: 'beacon' };
  } else if (depth === 83) {
    const o = placeNear(level, 'fusebox', [SEAM.S + 8, Math.floor(level.h / 2)], reach, { wall: true, floor: fy });
    if (o) o.moment = { depth: 83, role: 'floodlight' };
  } else if (depth === 91) {
    tagAll(level, 'checkin', 91, 'pass');
    tagAll(level, 'turnstile', 91, 'gate');
  }

  // Nivå 23, 25 og 62 får en lukket utgangsdør som åpnes av nivåets taktile handling (ikke i level.locks, så roboten går rett gjennom).
  if (MOMENT_DOOR_LEVELS.has(depth) && outSpec) {
    const d = gateDoor(level, exit, outSpec);
    if (d !== null) level.momentDoor = d;
  }
  return spec;
}
