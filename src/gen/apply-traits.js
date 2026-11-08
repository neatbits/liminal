// Egenskapene fra varianten og personligheten (gen/variants.js) lagt inn i et generert rom: lysene, utseendet,
// lysstyrken, tåka, lysfargen og himmelen. Kalles av generateLevel (gen/index.js). Ren logikk.
import { LIGHT } from '../core/level.js';
import { LOOKS } from '../core/looks.js';
import { LAYOUTS } from './layouts.js';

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
}
