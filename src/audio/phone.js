// Telefonen i Noclip (view3d/noclip-things.js): den gamle ringelyden – to korte ring, en klokke slått raskt – og suset når man svarer.
// Syntetisert (buffers.js), spilt fra den siden telefonen er, dempet med avstanden.
import { make, decay, noise } from './buffers.js';

/** Ett ring: to støt på 0,4 s med en hammer som slår ~20 ganger i sekundet mot to klokker. */
export function ringBuffer(ctx) {
  return make(ctx, 1.25, (t) => {
    if (!(t < 0.4 || (t > 0.6 && t < 1.0))) return 0;
    const strike = decay(t % 0.05, 0.01);
    return (Math.sin(2 * Math.PI * 950 * t) + 0.6 * Math.sin(2 * Math.PI * 1185 * t)) * (0.55 + 0.45 * strike);
  }, 0.5);
}

/** Suset i røret: støy som kommer og går, og en svak tone langt borte. */
export function staticBuffer(ctx) {
  let lp = 0;
  return make(ctx, 4, (t) => {
    lp += 0.2 * (noise() - lp);
    const swell = 0.6 + 0.4 * Math.sin(t * 1.7) * Math.sin(t * 0.6);
    return lp * swell * Math.min(1, t * 6, (4 - t) * 2) + 0.05 * Math.sin(2 * Math.PI * 440 * t) * Math.sin(t * 0.9);
  }, 0.35);
}

/**
 * Spiller bufferen fra pan (−1 … 1) med gain og et lavpass (Hz) – bare når lyden er på og man går (som AudioEngine._oneShot). delay:
 * sekunder til den begynner (det man hører i røret kommer etter hverandre, audio/phone-calls.js).
 */
export function playPhone(engine, buffer, pan, gain, lowpass = 9000, delay = 0) {
  const { ctx, graph } = engine;
  if (!ctx || !graph || !engine.enabled || !engine.playing) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (p) p.pan.value = Math.max(-1, Math.min(1, pan));
  const out = src.connect(lp).connect(g);
  (p ? out.connect(p) : out).connect(graph.stepBus);
  src.onended = () => { // hele kjeden kobles fra, så nodene ikke blir hengende på bussen
    src.disconnect();
    (p ?? g).disconnect();
  };
  src.start(ctx.currentTime + delay);
}
