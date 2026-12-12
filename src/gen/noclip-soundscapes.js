// Egne lydlandskap per Noclip-nivå (gen/zones.js): legger inn 2–3 romlige `level.soundSpots` som spilles
// av audio/placed-sources.js + audio/placed-buffers.js (regn mot vinduer/tak, fjern heismusikk fra takhøyttalere,
// tung maskinromsdur og hul hallvind) slik at gjentatte biomer skiller seg tydelig fra hverandre også på lyd. Ren logikk.
import { SEAM } from './zone-corridor.js';

/** Nivå → lydlandskap (spiller ikke i dødsstille nivåer med `level.silentRoom`). */
export const SOUNDSCAPE_PLAN = Object.freeze({
  8: 'mallmuzak',
  14: 'rain',
  17: 'hallwind',
  19: 'mallmuzak',
  22: 'machinery',
  24: 'rain',
  31: 'mallmuzak',
  35: 'machinery',
  37: 'rain',
  39: 'rain',
  40: 'rain',
  42: 'hallwind',
  48: 'mallmuzak',
  57: 'hallwind',
  61: 'rain',
  64: 'machinery',
  68: 'rain',
  69: 'hallwind',
  71: 'hallwind',
  79: 'machinery',
  83: 'hallwind',
  87: 'mallmuzak',
  88: 'machinery',
  98: 'machinery',
});

/** Legger inn 3 jevnt fordelte lydpunkter langs hovedaksen i nivået (i takhøyde). Returnerer antall lagt til. */
export function placeSoundscape(level, depth) {
  if (level.silentRoom) return 0;
  const kind = SOUNDSCAPE_PLAN[depth];
  if (!kind) return 0;
  const x0 = SEAM.S + 4;
  const x1 = Math.max(x0 + 4, level.w - SEAM.S - 4);
  const z = level.h / 2;
  const y = Math.min(4.2, Math.max(2.2, (level.height ?? 3) - 0.3));
  const spots = [0.25, 0.5, 0.75].map((u) => ({ kind, x: x0 + (x1 - x0) * u, y, z, level: 0.85 }));
  level.soundSpots = [...(level.soundSpots ?? []), ...spots];
  return spots.length;
}
