// Flere lyder i rykk og napp (eerie.js), fra bygningene: drypp, et plask, banking i rørene, tasting, en skriver, heisklokka, en
// dør som går igjen, et lysrør som tenner, en handlevogn og en høyttalerstemme ingen kan forstå. Hverdagslige hver for seg – det
// rare er at ingen er der. Alt syntetiseres (buffers.js); hvert tema velger sine i `sound.eerie` (core/themes*.js).
import { rand, make, decay, resonator, noise } from './buffers.js';

/** Drypp fra en kran eller et rør: «plopp» med tonehøyden som stiger brått, med ujevne mellomrom. */
function drip(ctx) {
  const at = [0];
  for (let n = 2 + Math.floor(Math.random() * 3); n > 0; n--) at.push(at.at(-1) + rand(0.45, 1.1));
  const f0 = rand(500, 800);
  return make(ctx, at.at(-1) + 0.4, (t) => {
    let v = 0;
    for (const a of at) {
      const u = t - a;
      if (u >= 0 && u < 0.25) v += Math.sin(2 * Math.PI * (f0 + 2600 * Math.min(u, 0.03)) * u) * decay(u, 0.045);
    }
    return v;
  }, 0.45);
}

/** Et plask langt borte: støy som mørkner, og noen drypp etterpå. */
function splash(ctx) {
  let lp = 0;
  return make(ctx, 1.8, (t) => {
    lp += (0.5 * decay(t, 0.3) + 0.03) * (noise() - lp);
    const drops = t > 0.5 ? Math.sin(2 * Math.PI * 900 * t) * decay((t - 0.5) % 0.27, 0.02) * 0.2 * decay(t - 0.5, 0.5) : 0;
    return lp * decay(t, 0.45) * Math.min(1, t * 200) + drops;
  }, 0.5);
}

/** Banking i varmtvannsrørene: metalliske slag som kommer tettere, og så stopper. */
function pipes(ctx) {
  const at = [0];
  let gap = rand(0.5, 0.8);
  for (let n = 4 + Math.floor(Math.random() * 4); n > 0; n--) at.push(at.at(-1) + (gap *= rand(0.7, 0.9)));
  return make(ctx, at.at(-1) + 0.6, (t) => {
    let v = 0;
    for (const a of at) {
      const u = t - a;
      if (u >= 0) v += (Math.sin(2 * Math.PI * 210 * u) + 0.6 * Math.sin(2 * Math.PI * 587 * u) * decay(u, 0.05)) * decay(u, 0.12);
    }
    return v;
  }, 0.5);
}

/** Noen som taster på et tastatur i et annet rom: klikk i ord, med pauser. */
function typing(ctx) {
  const at = [];
  let t0 = 0;
  for (let word = 2 + Math.floor(Math.random() * 2); word > 0; word--) {
    for (let k = 3 + Math.floor(Math.random() * 3); k > 0; k--) at.push((t0 += rand(0.07, 0.17)));
    t0 += rand(0.3, 0.6);
  }
  let hp = 0;
  return make(ctx, t0 + 0.2, (t) => {
    let v = 0;
    for (const a of at) if (t >= a && t - a < 0.03) v += decay(t - a, 0.006);
    const n = noise();
    hp = 0.6 * hp + 0.4 * n;
    return (n - hp) * v;
  }, 0.4);
}

/** En nålskriver: summende linjer med vognretur imellom. */
function printer(ctx) {
  const lines = 2 + Math.floor(Math.random() * 2);
  const line = rand(0.6, 0.9);
  let lp = 0;
  return make(ctx, lines * (line + 0.35), (t) => {
    const k = Math.floor(t / (line + 0.35));
    const u = t - k * (line + 0.35);
    const x = u < line ? (((t * 880) % 1) - 0.5) * (Math.sin(2 * Math.PI * 31 * t) > -0.2 ? 1 : 0.2) : noise() * 0.4 * Math.sin((Math.PI * (u - line)) / 0.35); // linjen, så vognen tilbake
    lp += 0.25 * (x - lp); // mørkere: gjennom en vegg
    return lp;
  }, 0.22);
}

/** Heisklokka: ett mykt pling (opp) eller to (ned) – heisen kommer, men ingen går av. */
function liftding(ctx) {
  const dings = Math.random() < 0.5 ? [0] : [0, 0.45];
  const f = rand(980, 1120);
  return make(ctx, 2.6, (t) => {
    let v = 0;
    for (const a of dings) {
      const u = t - a;
      if (u >= 0) v += (Math.sin(2 * Math.PI * f * u) + 0.3 * Math.sin(2 * Math.PI * f * 2.01 * u) * decay(u, 0.3)) * decay(u, 0.9) * Math.min(1, u * 300);
    }
    return v;
  }, 0.35);
}

/** En dør som går igjen langt borte: et dumpt slag og låsen som klikker. */
function doorclose(ctx) {
  let lp = 0;
  return make(ctx, 1, (t) => {
    lp += 0.08 * (noise() - lp);
    const thump = (Math.sin(2 * Math.PI * 62 * t) + lp * 3) * decay(t, 0.13);
    const latch = noise() * decay(t - 0.06, 0.004) * 0.6;
    return (thump + latch) * Math.min(1, t * 400);
  }, 0.55);
}

/** Et lysrør som tenner: tennerens tikk, så surret som svulmer opp og blir stående litt. */
function tubestart(ctx) {
  const ticks = 2 + Math.floor(Math.random() * 3);
  const on = ticks * 0.35;
  return make(ctx, on + 1.8, (t) => {
    let v = 0;
    for (let k = 0; k < ticks; k++) v += noise() * decay(t - k * 0.35, 0.003);
    if (t > on) v += (Math.sin(2 * Math.PI * 100 * t) * 0.6 + Math.sin(2 * Math.PI * 200 * t) * 0.3) * Math.min(1, (t - on) * 3) * Math.min(1, (on + 1.8 - t) * 2);
    return v;
  }, 0.4);
}

/** En handlevogn som trilles forbi: rulling, og et hjul som piper. */
function trolley(ctx) {
  const len = rand(2.4, 3.6);
  const squeak = rand(2000, 2600);
  let lp = 0;
  return make(ctx, len, (t) => {
    lp += 0.03 * (noise() - lp);
    const env = Math.sin((Math.PI * t) / len);
    const wheel = (t * 2.6) % 1 < 0.12 ? Math.sin(2 * Math.PI * squeak * (1 + 0.02 * Math.sin(t * 60)) * t) * 0.35 : 0;
    return (lp * 4 + wheel) * env;
  }, 0.4);
}

/** En høyttalerstemme for dempet til å forstå: stavelser med vandrende formanter, som gjennom en telefon. */
function announce(ctx) {
  const len = rand(2.2, 3.6);
  const [f1, f2] = [resonator(ctx.sampleRate, 600, 0.985), resonator(ctx.sampleRate, 1500, 0.98)];
  const syllable = rand(4, 5.5);
  let phase = 0;
  return make(ctx, len, (t) => {
    const f0 = 135 + 25 * Math.sin(t * 2.3) - 15 * (t / len);
    phase += f0 / ctx.sampleRate;
    const pulse = phase % 1 < 0.08 ? 1 : 0;
    const s = Math.sin(Math.PI * ((t * syllable) % 1)) ** 2 * (Math.sin(t * 1.7) > -0.6 ? 1 : 0.1); // pauser mellom ordene
    const y = f1(pulse, 500 + 300 * Math.sin(t * 9.1)) + f2(pulse, 1300 + 500 * Math.sin(t * 6.7 + 1));
    return y * s * Math.min(1, t * 4, (len - t) * 4);
  }, 0.35);
}

export const ROOM_SOUNDS = { drip, splash, pipes, typing, printer, liftding, doorclose, tubestart, trolley, announce };
