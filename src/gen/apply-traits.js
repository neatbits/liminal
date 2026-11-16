// Egenskapene fra varianten og personligheten (gen/variants.js) lagt inn i et generert rom: lysene, utseendet,
// lysstyrken, tåka, lysfargen og himmelen. Kalles av generateLevel (gen/index.js). Ren logikk.
import { LIGHT, TILE } from '../core/level.js';
import { LOOKS } from '../core/looks.js';
import { LAYOUTS } from './layouts.js';
import { paintLeds } from '../core/leds.js';

export const NEON = { EVERY: 3, MAX: 260, COLORS: [1, 2, 4, 5, 8], ZONE: 12 }; // ruter mellom stripene, høyst så mange, fargene, ruter per fargesone

/** Fjerner, slukker og får lysene til å blinke etter andelene i traits.lights. Returnerer hvor mange som ble endret. */
export function applyLights(level, { thin = 0, broken = 0, flicker = 0 } = {}, rand) {
  if (!thin && !broken && !flicker) return 0;
  let n = 0;
  for (let i = 0; i < level.lights.length; i++) {
    if (level.lights[i] !== LIGHT.ON) continue;
    const r = rand();
    if (r < thin) level.lights[i] = LIGHT.NONE;
    else if (r < thin + broken) level.lights[i] = LIGHT.BROKEN;
    else if (r < thin + broken + flicker) level.lights[i] = LIGHT.FLICKER;
    else continue;
    n++;
  }
  return n;
}

/** Planløsningen bestemmer selv utseendet (de svarte flisene i avgrunnen, det bleke tapetet i hallene). */
function lookFixed(level) {
  return !!LAYOUTS[level.theme]?.[level.layout]?.look;
}

/** Utseende, lysstyrke, tåke, lysfarge og himmel. Rommets egne verdier (fra planløsningen) ganges, ikke byttes ut. */
export function applyAtmosphere(level, traits, rand) {
  const looks = LOOKS[level.theme];
  if (traits.looks && looks && !lookFixed(level)) {
    const options = traits.looks.map((label) => looks.findIndex((l) => l.label === label)).filter((i) => i >= 0);
    if (options.length) level.look = options[Math.floor(rand() * options.length)];
  }
  level.bright = Math.round(Math.max(0.3, Math.min(2.5, (level.bright ?? 1) * traits.bright)) * 100) / 100;
  level.fog = Math.round(Math.max(0.2, Math.min(2.5, (level.fog ?? 1) * traits.fog)) * 100) / 100;
  if (traits.tint && !level.tint) level.tint = traits.tint;
  if (traits.sky) level.sky = traits.sky;
  if (traits.neon) paintNeon(level);
  if (traits.hang) level.hang = traits.hang;
}

/**
 * Neon (varianten Neon Nights): fargede lysstriper på veggene mot gulv, hver EVERY. rute, i én farge per sone på ZONE × ZONE ruter,
 * høyst MAX (hver er en lyskilde bakingen regner på). Ikke på vinduer. Returnerer hvor mange.
 */
export function paintNeon(level) {
  const { w, h, tiles } = level;
  const byColor = new Map();
  let n = 0;
  for (let z = 1; z < h - 1 && n < NEON.MAX; z++) {
    for (let x = 1; x < w - 1 && n < NEON.MAX; x++) {
      const i = z * w + x;
      if (tiles[i] !== TILE.WALL || level.meta[i] & 1 || (x + z) % NEON.EVERY) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => tiles[(z + dz) * w + x + dx] === TILE.FLOOR)) continue;
      const color = NEON.COLORS[(Math.floor(x / NEON.ZONE) * 7 + Math.floor(z / NEON.ZONE) * 3) % NEON.COLORS.length];
      if (!byColor.has(color)) byColor.set(color, []);
      byColor.get(color).push(i);
      n++;
    }
  }
  for (const [color, cells] of byColor) paintLeds(level, cells, color);
  return n;
}
