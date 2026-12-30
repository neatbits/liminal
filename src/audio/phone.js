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

/** Suset i røret: varm linjestøy med små analoge knepp og svak 50/60 Hz nettsumming. */
export function staticBuffer(ctx) {
  let lp = 0;
  let pop = 0;
  return make(ctx, 4.2, (t) => {
    lp += 0.16 * (noise() - lp);
    if (Math.random() < 0.00055) pop = (Math.random() - 0.5) * 2.2;
    pop *= 0.88;
    const swell = 0.55 + 0.45 * Math.sin(t * 1.4) * Math.sin(t * 0.55);
    const env = Math.min(1, t * 8, (4.2 - t) * 2.5);
    const hum = 0.04 * Math.sin(2 * Math.PI * 100 * t) + 0.025 * Math.sin(2 * Math.PI * 200 * t);
    return (lp * swell * 0.75 + pop * 0.35 + hum) * env;
  }, 0.32);
}

/**
 * Spiller bufferen fra pan (−1 … 1) med gain og et lavpass (Hz) – bare når lyden er på og man går (som AudioEngine._oneShot).
 * Når `handset` er sann, legges ekte telefonrør-båndpass (320–2900 Hz + karbonmikrofon-resonans ved 1400 Hz) på.
 */
export function playPhone(engine, buffer, pan, gain, lowpass = 9000, delay = 0, handset = false, maxDuration = 0) {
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
  let head = src;
  let hp = null;
  let mid = null;
  if (handset) {
    hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 320;
    mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1450;
    mid.Q.value = 1.4;
    mid.gain.value = 5.5;
    head = src.connect(hp).connect(mid);
  }
  const out = head.connect(lp).connect(g);
  (p ? out.connect(p) : out).connect(graph.stepBus);
  src.onended = () => {
    src.disconnect();
    hp?.disconnect();
    mid?.disconnect();
    lp.disconnect();
    (p ?? g).disconnect();
  };
  const startAt = ctx.currentTime + delay;
  src.start(startAt);
  if (maxDuration > 0 && maxDuration < buffer.duration) {
    const endAt = startAt + maxDuration;
    g.gain.setValueAtTime(gain, Math.max(startAt, endAt - 0.03));
    g.gain.linearRampToValueAtTime(0, endAt);
    src.stop(endAt + 0.01);
  }
}
