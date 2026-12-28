// Det man hører i telefonen i Noclip (view3d/noclip-things.js): en stemme, en som puster, en summetone. Stemmen er formantsyntese –
// en stemmebåndskilde (sagtann med litt skjelving) gjennom tre resonanser som glir mellom vokalene, i stavelser med tonefall og pauser,
// og så smalt og skurrete som i et telefonrør. Ingen ord man kan forstå: teksten på skjermen sier hva det er. Syntetisert (buffers.js).
import { make, decay, noise, resonator } from './buffers.js';

/** Formantene (Hz) til vokalene: F1, F2, F3. */
const VOWELS = {
  a: [730, 1090, 2440], e: [530, 1840, 2480], i: [300, 2250, 3000], o: [570, 840, 2410], u: [320, 870, 2240], y: [400, 1600, 2400],
};

/**
 * Stavelsene en stemme sier: [{ at, len, v, f0, to, s }] – start og lengde (s), vokal, tonehøyde (Hz) som glir til `to`, og s: en
 * hvesende konsonant først.
 */
export function phrase(words, { f0 = 125, from = 0.2, rand = Math.random, rise = 0 } = {}) {
  const out = [];
  let t = from;
  words.forEach((word, w) => {
    const last = w === words.length - 1;
    [...word].forEach((v, k) => {
      const len = 0.13 + rand() * 0.12 + (last && k === word.length - 1 ? 0.12 : 0);
      const fall = last ? (rise ? rise : -18) : -6 + rand() * 10; // setningen faller mot slutten (eller stiger: et spørsmål)
      const pitch = f0 * (1 + (rand() - 0.5) * 0.12);
      out.push({ at: t, len, v, f0: pitch, to: pitch + fall, s: rand() < 0.3 });
      t += len + 0.02;
    });
    t += 0.12 + rand() * 0.2; // pause mellom ordene
  });
  return out;
}

/** Stavelsene som lyd: kilden, formantene som glir fra vokal til vokal, konsonantene, og et telefonrør (smalt bånd, skurring). */
export function voiceBuffer(ctx, syllables, { crackle = 0.04 } = {}) {
  const sr = ctx.sampleRate;
  const end = syllables.length ? syllables.at(-1).at + syllables.at(-1).len + 0.4 : 0.5;
  const f = [resonator(sr, 700, 0.965), resonator(sr, 1200, 0.97), resonator(sr, 2400, 0.975)];
  const hiss = resonator(sr, 3200, 0.8);
  let phase = 0;
  let k = 0;
  let prev = 0;
  let lp = 0;
  let cur = VOWELS.a;
  return make(ctx, end, (t) => {
    while (k < syllables.length - 1 && t > syllables[k].at + syllables[k].len) k++;
    const s = syllables[k];
    const u = s ? (t - s.at) / s.len : 1;
    const on = s && u >= 0 && u <= 1;
    // Lyden: opp og ned i hver stavelse, med en liten skjelving.
    const env = on ? Math.min(1, u / 0.15) * Math.min(1, (1 - u) / 0.25) : 0;
    const pitch = on ? s.f0 + (s.to - s.f0) * u : 110;
    phase = (phase + (pitch * (1 + 0.01 * Math.sin(t * 31))) / sr) % 1;
    const source = (2 * phase - 1) * env;
    // Formantene glir mot stavelsens vokal (ikke hopp): munnen beveger seg.
    const target = VOWELS[s?.v] ?? VOWELS.a;
    cur = cur.map((c, j) => c + (target[j] - c) * 0.004);
    const vowel = f[0](source, cur[0]) + 0.6 * f[1](source, cur[1]) + 0.3 * f[2](source, cur[2]);
    const fric = s?.s && u >= -0.08 && u < 0.05 ? hiss(noise()) * 0.6 : 0;
    // Telefonrøret: bort med bassen (høypass) og toppen (lavpass), og litt skurring.
    const x = vowel + fric;
    const hp = x - prev;
    prev = x;
    lp += 0.45 * (hp - lp);
    return lp + noise() * crackle * (0.5 + 0.5 * Math.sin(t * 2.3));
  }, 0.6);
}

/** Noen som puster i røret: myk, nær pust gjennom to resonanser (inn og ut), tre ganger. */
export function breathBuffer(ctx) {
  const sr = ctx.sampleRate;
  const throat = resonator(sr, 680, 0.92);
  const air = resonator(sr, 1850, 0.86);
  return make(ctx, 6.2, (t) => {
    const cycle = (t % 2.05) / 2.05;
    const inhale = cycle < 0.36 ? Math.sin((cycle / 0.36) * Math.PI) : 0;
    const exhale = cycle >= 0.44 && cycle < 0.88 ? Math.sin(((cycle - 0.44) / 0.44) * Math.PI) : 0;
    const n = noise();
    const sig = throat(n) * (inhale * 0.55 + exhale * 0.95) + air(n) * (inhale * 0.45 + exhale * 0.32);
    return (sig + noise() * 0.015) * Math.min(1, t * 4, (6.2 - t) * 2);
  }, 0.45);
}

/** Summetone (350 + 440 Hz fasttelefon-klang): jevn og varm etter et skarpt reléklikk. */
export function dialToneBuffer(ctx) {
  return make(ctx, 4.4, (t) => {
    if (t < 0.04) return noise() * decay(t, 0.006) * 1.8;
    const tone = 0.5 * Math.sin(2 * Math.PI * 350 * t) + 0.5 * Math.sin(2 * Math.PI * 440 * t);
    return tone * 0.45 * Math.min(1, (t - 0.04) * 30, (4.4 - t) * 3);
  }, 0.38);
}

/** Taktilt klikk når man løfter av et gammelt plast-telefonrør (fjær + bryter). */
export function pickupBuffer(ctx) {
  const body = resonator(ctx.sampleRate, 520, 0.88);
  return make(ctx, 0.24, (t) => {
    const clack = body(noise()) * decay(t, 0.022) * 1.6;
    const spring = t > 0.045 ? Math.sin(2 * Math.PI * 1650 * (t - 0.045)) * decay(t - 0.045, 0.012) * 0.55 : 0;
    return clack + spring;
  }, 0.5);
}

/** Skarpt reléklikk når linjen i andre enden legges på. */
export function hangupBuffer(ctx) {
  const thud = resonator(ctx.sampleRate, 380, 0.85);
  return make(ctx, 0.28, (t) => {
    const click = noise() * decay(t, 0.005) * 1.9 + thud(noise()) * decay(t, 0.03) * 0.9;
    const ping = Math.sin(2 * Math.PI * 1120 * t) * decay(t, 0.018) * 0.35;
    return click + ping;
  }, 0.48);
}

/** Flyplass-klokkespill (tre toner) som gradvis sakker ned i hastighet som et bånd som dør. */
export function chimeSlowBuffer(ctx) {
  const notes = [[0.0, 659.25], [0.55, 523.25], [1.15, 392.0], [2.1, 620.0], [2.85, 465.0], [3.75, 318.0]];
  return make(ctx, 5.4, (t) => {
    let sum = 0;
    for (const [at, f] of notes) {
      const u = t - at;
      if (u < 0 || u > 1.8) continue;
      const sag = f * (1 - 0.14 * Math.min(1, u / 1.5) * (at > 1.8 ? 1.6 : 0.4));
      const env = Math.min(1, u * 80) * decay(u, 0.48);
      sum += (Math.sin(2 * Math.PI * sag * u) + 0.32 * Math.sin(2 * Math.PI * sag * 2.01 * u)) * env;
    }
    return sum * 0.42 + noise() * 0.015;
  }, 0.45);
}

/** Mekanisk nummerskive-puls fulgt av to fjerne slag på en messing-hotellbjelle. */
export function rotaryBellBuffer(ctx) {
  return make(ctx, 4.2, (t) => {
    let out = 0;
    // Fem jevne nummerskive-klikk (10 pulser/s)
    if (t >= 0.1 && t < 0.62) {
      const u = (t - 0.1) % 0.1;
      out += (noise() * decay(u, 0.004) + Math.sin(2 * Math.PI * 1900 * u) * decay(u, 0.007) * 0.5) * 0.7;
    }
    // To fjerne slag på bordbjelle (ved 1.45 s og 2.45 s)
    for (const at of [1.45, 2.45]) {
      const u = t - at;
      if (u < 0 || u > 1.6) continue;
      const bell = Math.sin(2 * Math.PI * 1480 * u) + 0.55 * Math.sin(2 * Math.PI * 2975 * u) + 0.25 * Math.sin(2 * Math.PI * 4120 * u);
      out += bell * decay(u, 0.42) * 0.36;
    }
    return out + noise() * 0.012;
  }, 0.45);
}

/** Svak, lys butikkdørbjelle hørt langt borte gjennom linjen. */
export function shopBellBuffer(ctx) {
  return make(ctx, 3.2, (t) => {
    let out = 0;
    for (const [at, f] of [[0.3, 1760], [0.52, 2217]]) {
      const u = t - at;
      if (u < 0) continue;
      out += (Math.sin(2 * Math.PI * f * u) + 0.35 * Math.sin(2 * Math.PI * f * 2.02 * u)) * decay(u, 0.55) * 0.45;
    }
    return out;
  }, 0.42);
}

/** «…June?» – ett ord med stigende tone, langt borte. */
export function juneBuffer(ctx) {
  return voiceBuffer(ctx, phrase(['uu'], { f0: 150, rise: 40, from: 0.3 }), { crackle: 0.08 });
}

/** En stemme langt borte som snakker med noen andre: flere setninger, så stopper den midt i et ord. */
export function murmurBuffer(ctx) {
  const words = ['ao', 'ei', 'a', 'oue', 'ia', 'o', 'ea', 'ui', 'a', 'eo'];
  const syllables = phrase(words, { f0: 118 });
  syllables.at(-1).len *= 0.4; // brutt av
  return voiceBuffer(ctx, syllables, { crackle: 0.06 });
}

/** Noen som teller sakte, tett inntil røret: like ord, samme tone, og de begynner på nytt. */
export function countingBuffer(ctx) {
  const syllables = phrase(['oa', 'u', 'ie', 'oa', 'ai', 'i', 'e', 'ei', 'ai', 'e', 'oa', 'u'], { f0: 105 });
  return voiceBuffer(ctx, syllables, { crackle: 0.03 });
}
