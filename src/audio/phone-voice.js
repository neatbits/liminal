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

/** Noen som puster i røret: sakte inn og ut (filtrert støy), tre ganger. */
export function breathBuffer(ctx) {
  const body = resonator(ctx.sampleRate, 900, 0.9);
  return make(ctx, 6.5, (t) => {
    const cycle = (t % 2.1) / 2.1;
    const out = cycle < 0.4 ? Math.sin((cycle / 0.4) * Math.PI) : cycle < 0.85 ? 0.7 * Math.sin(((cycle - 0.4) / 0.45) * Math.PI) : 0;
    return body(noise()) * out * Math.min(1, (6.5 - t) * 2) + noise() * 0.02;
  }, 0.4);
}

/** Summetonen (425 Hz, som her i landet): jevn, og et klikk først når linjen blir brutt. */
export function dialToneBuffer(ctx) {
  return make(ctx, 4.5, (t) => (t < 0.05 ? noise() * decay(t, 0.008) * 2 : Math.sin(2 * Math.PI * 425 * t) * 0.5 * Math.min(1, (4.5 - t) * 3)), 0.4);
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
