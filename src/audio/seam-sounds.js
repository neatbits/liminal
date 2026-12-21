// Lydene i overgangene med en scene i Noclip (view3d/seam-pieces.js): heisen (dørene, turen, plinget), toget (signalet og et tog som
// går forbi ute i tunnelen), kassa, portalen, fotoautomaten, klappingen i et tomt teater, rulleporten og strimlene. Syntetisert.
import { make, decay, noise } from './buffers.js';

const TAU = Math.PI * 2;
const tone = (t, f) => Math.sin(TAU * f * t);

/** Et pling: to sinustoner med en lys overtone, som klinger ut. */
const bell = (f, len = 1.6) => (ctx) => make(ctx, len, (t) => (tone(t, f) + 0.35 * tone(t, f * 2.76) * decay(t, 0.25)) * decay(t, 0.55) * Math.min(1, t * 400), 0.5);

/** Dørene som glir: et dempet sus med et dunk når de møtes. */
function slide(ctx) {
  let lp = 0;
  return make(ctx, 1.2, (t) => {
    lp += 0.05 * (noise() - lp);
    const run = t < 0.9 ? Math.sin((t / 0.9) * Math.PI) : 0;
    const thud = t > 0.9 ? tone(t, 70) * decay(t - 0.9, 0.06) * 2 : 0;
    return lp * run * 2 + thud;
  }, 0.4);
}

/** Turen: motoren som drar opp og stopper, et lavt brum og en sus i sjakten. */
function ride(ctx) {
  let lp = 0;
  return make(ctx, 4.4, (t) => {
    const env = Math.min(1, t / 0.8) * Math.min(1, (4.4 - t) / 0.9);
    const speed = Math.sin(Math.min(1, t / 4.2) * Math.PI);
    lp += 0.02 * (noise() - lp);
    return (0.5 * tone(t, 55 + speed * 8) + 0.25 * tone(t, 110 + speed * 16) + 0.15 * tone(t, 330 + speed * 90) + lp * 3 * speed) * env;
  }, 0.45);
}

/** Toget som går forbi ute: rumling som vokser og forsvinner, med skinneskjøtene. */
function rumble(ctx) {
  let lp = 0, lp2 = 0;
  return make(ctx, 3.2, (t) => {
    lp += 0.03 * (noise() - lp);
    lp2 += 0.2 * (noise() - lp2);
    const env = Math.exp(-(((t - 1.3) / 0.8) ** 2));
    const clack = [0.9, 1.05, 1.5, 1.65].reduce((s, b) => s + lp2 * decay(t - b, 0.03) * (t >= b ? 1 : 0), 0);
    return (lp * 4 + 0.3 * tone(t, 48)) * env + clack * 1.5;
  }, 0.5);
}

/** Signalet før dørene: to toner ned. */
function chime(ctx) {
  return make(ctx, 1.4, (t) => {
    const a = t < 0.45 ? tone(t, 784) * decay(t, 0.3) : 0;
    const b = t >= 0.45 ? tone(t, 622) * decay(t - 0.45, 0.4) : 0;
    return (a + b) * Math.min(1, t * 300);
  }, 0.4);
}

/** Pip fra skanneren eller nedtellingen. */
const beep = (f, len) => (ctx) => make(ctx, len + 0.02, (t) => tone(t, f) * (t < len ? 1 : 0) * Math.min(1, t * 600, (len - t) * 600 + 0.001), 0.35);

/** Lukkeren og blitsen: et tørt klikk og et svakt hvin fra blitsen som lader. */
function shutter(ctx) {
  return make(ctx, 0.9, (t) => noise() * decay(t, 0.008) + noise() * decay(t - 0.05, 0.01) * (t > 0.05 ? 1 : 0) + 0.06 * tone(t, 3000 + t * 3000) * (t > 0.2 ? 1 : 0) * decay(t - 0.2, 0.3), 0.45);
}

/** Én person som klapper tre ganger, langt borte i en tom sal (lang romklang). */
function claps(ctx) {
  const hits = [0.2, 1.1, 2.1];
  let hp = 0, prev = 0, tail = 0;
  return make(ctx, 4.6, (t) => {
    const n = noise();
    hp = n - prev;
    prev = n;
    let s = 0;
    for (const h of hits) s += t >= h ? hp * decay(t - h, 0.012) : 0;
    tail += 0.02 * (s - tail);
    const room = hits.reduce((r, h) => r + (t >= h ? noise() * decay(t - h, 0.7) * 0.05 : 0), 0);
    return s * 0.6 + tail * 2 + room;
  }, 0.3);
}

/** Lamellene som rasler når man kryper under porten. */
function rattle(ctx) {
  return make(ctx, 0.8, (t) => {
    let s = 0;
    for (const b of [0, 0.07, 0.16, 0.3]) s += t >= b ? (tone(t, 900 + b * 800) + noise() * 0.6) * decay(t - b, 0.05) : 0;
    return s;
  }, 0.35);
}

/** Luft: strimlene, svingdøra. */
function whoosh(ctx) {
  let lp = 0;
  return make(ctx, 1.0, (t) => {
    lp += 0.08 * (noise() - lp);
    return lp * Math.sin(Math.min(1, t / 1.0) * Math.PI) ** 2;
  }, 0.35);
}

const MAKE = { ding: bell(1046), okchime: bell(880, 1.2), slide, ride, rumble, chime, scan: beep(2400, 0.12), count: beep(1300, 0.09), shutter, claps, rattle, whoosh };

/** Spiller lyden name med styrken gain (litt ulik tonehøyde hver gang, så den ikke blir mekanisk). */
export function seamSound(engine, name, gain = 0.5, rate = 1) {
  if (!engine?.ctx || !engine.graph || !MAKE[name]) return;
  const key = `seam_${name}`;
  engine[key] ??= MAKE[name](engine.ctx);
  engine._oneShot(engine[key], gain, rate * (0.98 + Math.random() * 0.04));
}
