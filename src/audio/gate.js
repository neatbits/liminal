// Lydene til sperren i Noclip (view3d/noclip-gate.js): tingene lager en svak lyd av og til, så man kan lete etter dem, og når man har
// brukt tingen, går låsen i døren ut opp – en tung slå som skyves tilbake og et dunk. Bufferne lages én gang per økt og gjenbrukes;
// de skumle lydene kommer fra bakgrunnen (audio/eerie-pool.js) og er kanskje ikke klare ennå (da null, og man prøver igjen).
import { make, decay, noise } from './buffers.js';
import { eerieBuffer } from './eerie.js';
import { ringBuffer, staticBuffer } from './phone.js';
import { radioBuffer } from './radio.js';
import { dingBuffer, tillBuffer, typewriterBuffer, riffleBuffer, clunkBuffer, blipBuffer, knockBuffer } from './gate-sounds.js';

/** Slåen: metall som skraper (filtrert støy), et klikk og et lavt dunk når den går i bunn. */
function unlockBuffer(ctx) {
  let lp = 0;
  return make(ctx, 1.1, (t) => {
    lp += 0.25 * (noise() - lp);
    const scrape = t < 0.32 ? lp * (0.4 + 0.6 * Math.sin((t / 0.32) * Math.PI)) * (1 + 0.5 * Math.sin(t * 310)) : 0;
    const click = noise() * decay(t - 0.34, 0.006) * (t >= 0.34 ? 1.6 : 0);
    const thud = t >= 0.36 ? Math.sin(2 * Math.PI * 62 * (t - 0.36)) * decay(t - 0.36, 0.12) * 1.4 : 0;
    return scrape * 0.7 + click + thud;
  }, 0.7);
}

// Egne lyder (ikke fra de skumle bakgrunnslydene): telefonen, låsen og tingene der ingen av de skumle passet (audio/gate-sounds.js).
const OWN = {
  ring: ringBuffer, static: staticBuffer, unlock: unlockBuffer,
  ding: (ctx) => dingBuffer(ctx), ding2: (ctx) => dingBuffer(ctx, { times: 2 }), dingsoft: (ctx) => dingBuffer(ctx, { soft: true }),
  till: tillBuffer, typewriter: typewriterBuffer, riffle: riffleBuffer, clunk: clunkBuffer, blip: blipBuffer, knock: knockBuffer,
};

/** Lydene sperren har selv, i tillegg til de skumle (audio/eerie.js EERIE_SOUNDS): navnene tingene kan bruke (gen/gate-items.js). */
export const GATE_SOUNDS = [...Object.keys(OWN), 'radio'];

/** Bufferen til lyden `name` (en skummel lyd, radioen, telefonen eller låsen), eller null om den ikke er klar ennå. */
export function gateBuffer(engine, name) {
  const cache = (engine.gateBuffers ??= new Map());
  if (cache.has(name)) return cache.get(name);
  if (!engine.ctx) return null;
  const b = OWN[name] ? OWN[name](engine.ctx) : engine.eerie ? engine.eerie.take(name) : name === 'radio' ? radioBuffer(engine.ctx) : eerieBuffer(engine.ctx, name);
  if (b) cache.set(name, b);
  return b;
}

/** Ber bakgrunnen lage lydene før de trengs. */
export function prepareGate(engine, names) {
  engine.eerie?.prepare(names.filter((n) => !OWN[n]));
}
