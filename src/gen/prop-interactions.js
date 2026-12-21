// Interaktive hverdagsgjenstander i verdenen (E) og ikke-evklidske «bak ryggen din»-skift i Noclip.
// Ren data og logikk – ingen three.js eller lydmotor.
import { TILE } from '../core/level.js';
import { objectFits, objectsAt } from '../core/objects.js';
import { walkReach } from './zone-paths.js';
import { SEAM } from './zone-corridor.js';

/** Gjenstander man kan bruke med E for en liten lyd og en tørr, stemningsfull observasjon. */
export const PROP_INTERACTIONS = Object.freeze({
  clawmachine: {
    prompt: 'try the claw machine',
    sound: 'click',
    lines: ['The claw twitches two centimetres and stops.', 'A faint chime. The plushies inside do not move.'],
  },
  arcade2: {
    prompt: 'try the arcade machine',
    sound: 'click',
    lines: ['INSERT COIN. The coin slot is full of dust.', 'HIGH SCORE: 012500 · ELS.'],
  },
  cardmachine: {
    prompt: 'check the ticket machine',
    sound: 'beep',
    lines: ['INSUFFICIENT FARE · ZONE 0.', 'The screen asks for a station name you do not recognise.'],
  },
  turnstile: {
    prompt: 'push the turnstile',
    sound: 'click',
    lines: ['The steel bar clicks freely. Nobody is counting.', 'A soft green light blinks, as if you already paid.'],
  },
  oldmetrocar: {
    prompt: 'knock on the old carriage',
    sound: 'knock',
    lines: ['Green paint, worn through to the metal at the handles. Nothing moves inside.', 'The knock goes the whole length of the carriage and comes back.'],
  },
  subwaycar: {
    prompt: 'knock on the train door',
    sound: 'knock',
    lines: ['The doors do not open. The orange seats inside are dry and warm.', 'A hollow metal thud. The destination sign is blank.'],
  },
  popcorn: {
    prompt: 'check the popcorn machine',
    sound: 'click',
    lines: ['Still warm. The kettle has been empty for hours.', 'A faint smell of butter, and then nothing.'],
  },
  soda: {
    prompt: 'press a button',
    sound: 'knock',
    lines: ['A cold hum. Every button is unlabelled.', 'Something shifts inside the machine, and settles back.'],
  },
  register: {
    prompt: 'try the cash register',
    sound: 'bell',
    lines: ['The drawer springs open. Empty, except for a blank receipt.', 'The display reads 0.00.'],
  },
  boombox: {
    prompt: 'press play',
    sound: 'click',
    lines: ['The reels turn once, slow and dry, with no tape inside.', 'Soft hiss, like rain on an empty car park.'],
  },
  fountain: {
    prompt: 'look into the fountain',
    sound: 'splash',
    lines: ['Cold, clear water. No coins at the bottom.', 'The trickle echoes further than the glass roof.'],
  },
});

/**
 * Nivåene der en gjenstand stille dukker opp bak ryggen din etter at du har gått forbi og ser bort (på 40: en stol i
 * en av de tomme etasjene i tårnet, gen/city-tower.js).
 */
export const SHIFT_LEVELS = Object.freeze({
  23: 'woodenchair',
  40: 'woodenchair',
  51: 'dryduck', // 48 og 64 er håndbygde scener nå (gen/noclip-scenes.js), der den ikke legges
  56: 'woodenchair',
  66: 'tv',
  73: 'dryduck',
  85: 'woodenchair',
  92: 'dryduck',
});

/** Plasserer en opprinnelig skjult gjenstand (`shiftHidden: true`) i første tredjedel av hovedrommet. */
export function placeShiftProp(level, depth, start) {
  const id = SHIFT_LEVELS[depth];
  // Ikke i brev-scenene (scene-…, gen/noclip-scenes.js) eller der nivået har satt sin egen (tårnet på 40, gen/city-tower.js),
  // men i de skreddersydde rommene (gen/craft-kit.js) og de andre byggene i byen.
  if (!id || level.scene?.startsWith('scene-') || level.objects.some((o) => o.shiftHidden)) return null;
  const reach = walkReach(level, start[0] + 0.5, start[1] + 0.5);
  const lo = SEAM.S + 3;
  const hi = Math.max(lo + 4, Math.floor(level.w * 0.42));
  const target = [Math.floor((lo + hi) / 2), start[1]];
  // De nærmeste rutene først; den første der den får plass (den nærmeste kunne stå inntil en søyle eller et møbel).
  const cells = [];
  for (let z = 2; z < level.h - 2; z++) {
    for (let x = lo; x <= Math.min(level.w - SEAM.S - 3, hi); x++) {
      const i = z * level.w + x;
      if (!reach[i] || level.tiles[i] !== TILE.FLOOR || objectsAt(level, x, z).length) continue;
      cells.push([x, z, Math.hypot(x - target[0], z - target[1])]);
    }
  }
  cells.sort((p, q) => p[2] - q[2]);
  for (const [x, z] of cells) {
    const o = { id, x, z, rot: 3, shiftHidden: true };
    const next = [...level.objects, o];
    if (!objectFits({ ...level, objects: next }, o, next)) continue;
    level.objects = next;
    return o;
  }
  return null;
}
