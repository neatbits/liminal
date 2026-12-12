// Feil proporsjoner i Noclip: på noen faste nivåer står det en dør i veggen som har feil størrelse – en bitte liten dør nede ved
// gulvet, eller en altfor høy dør i et høyt rom. Den går ikke opp (gjenstanden walldoor, world/props-rooms.js; o.scale:
// core/object-scale.js). Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { ceilingAt } from '../core/heights.js';
import { OBJECTS, objectFits } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';
import { reachableCells } from './tapes.js';

/** Størrelsene: en tredel (0,65 m høy) og 1,7 ganger (3,7 m høy, bare der taket er høyt nok). */
export const DOOR_SCALE = { tiny: 0.3, giant: 1.7 };

/** Nivå → hvilken dør. */
export const WRONG_DOORS = { 17: 'giant', 22: 'tiny', 38: 'tiny', 47: 'giant', 54: 'tiny', 69: 'giant', 85: 'tiny' };

/**
 * Setter døren mot en vegg man når (start: [x, z]), med gulv foran og høyt nok tak over hele bredden, nærmest midt i nivået.
 * Returnerer gjenstanden, eller null.
 */
export function placeWrongDoor(level, start, kind) {
  const scale = DOOR_SCALE[kind];
  const top = OBJECTS.walldoor.size[1] * scale + 0.15;
  const reach = reachableCells(level, start[0] + 0.5, start[1] + 0.5);
  const spots = [];
  for (let z = 1; z < level.h - 1; z++) {
    for (let x = 1; x < level.w - 1; x++) {
      if (!reach[z * level.w + x] || getTile(level, x, z) !== TILE.FLOOR || ceilingAt(level, x, z) < top) continue;
      FACING.forEach(([fx, fz], rot) => {
        if (getTile(level, x - fx, z - fz) !== TILE.WALL || getTile(level, x + fx, z + fz) !== TILE.FLOOR) return;
        // Den høye døren er nesten to ruter bred: taket må være høyt nok i ruten ved siden av også.
        if (kind === 'giant' && [[fz, fx], [-fz, -fx]].every(([sx, sz]) => getTile(level, x + sx, z + sz) !== TILE.FLOOR || ceilingAt(level, x + sx, z + sz) < top)) return;
        spots.push({ id: 'walldoor', x, z, rot, scale, wrongDoor: kind });
      });
    }
  }
  const mid = (o) => Math.hypot(o.x - level.w / 2, o.z - level.h / 2);
  spots.sort((a, b) => mid(a) - mid(b));
  const o = spots.find((s) => objectFits(level, s));
  if (!o) return null;
  level.objects = [...level.objects, o];
  return o;
}
