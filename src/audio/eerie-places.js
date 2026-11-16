// Flere lyder i rykk og napp (eerie.js), fra stedene: en ventilasjonskanal som rasler, en klokke som tikker, en ball som spretter
// og ruller bort, et pipeleketøy, en huske som knirker, en bildør, nøkler som klirrer, en transformator som brummer, vinden og
// fugler. Alt syntetiseres (buffers.js); hvert tema velger sine i `sound.eerie` (core/themes*.js).
import { rand, make, decay, resonator, noise } from './buffers.js';

/** En ventilasjonskanal som rasler: støy som hakkes ujevnt, rundt et metallisk bånd. */
function rattle(ctx) {
  const len = rand(1.5, 2.6);
  const band = resonator(ctx.sampleRate, rand(350, 520), 0.95);
  const rate = rand(15, 24);
  return make(ctx, len, (t) => band(noise()) * ((t * rate + Math.sin(t * 7)) % 1 < 0.35 ? 1 : 0.15) * Math.sin((Math.PI * t) / len), 0.4);
}

/** En veggklokke som tikker: tikk og takk, et sekund imellom. */
function tick(ctx) {
  const n = 3 + Math.floor(Math.random() * 2);
  return make(ctx, n + 0.2, (t) => {
    const k = Math.floor(t);
    const u = t - k;
    return k < n ? (Math.sin(2 * Math.PI * (k % 2 ? 2100 : 2600) * u) * decay(u, 0.004) + 0.5 * Math.sin(2 * Math.PI * 780 * u) * decay(u, 0.012)) : 0; // klikket og kassen
  }, 0.3);
}

/** En ball som spretter (stadig tettere) og ruller bort. */
function ball(ctx) {
  const at = [0];
  let gap = rand(0.45, 0.6);
  for (let n = 0; n < 7 && gap > 0.05; n++) at.push(at.at(-1) + (gap *= 0.72));
  const end = at.at(-1);
  let lp = 0;
  return make(ctx, end + 1.4, (t) => {
    let v = 0;
    at.forEach((a, k) => {
      const u = t - a;
      if (u >= 0) v += (Math.sin(2 * Math.PI * 170 * u) + noise() * 0.3 * decay(u, 0.004)) * decay(u, 0.05) * 0.8 ** k;
    });
    lp += 0.02 * (noise() - lp);
    return v + (t > end ? lp * 3 * decay(t - end, 0.5) : 0);
  }, 0.5);
}

/** Et gummileketøy som piper, to ganger – noen satt på det. */
function squeak(ctx) {
  const squeaks = Math.random() < 0.6 ? [0, 0.45] : [0];
  return make(ctx, 1.1, (t) => {
    let v = 0;
    for (const a of squeaks) {
      const u = t - a;
      if (u < 0 || u > 0.28) continue;
      const f = 950 + 500 * Math.sin((Math.PI * u) / 0.28);
      v += (Math.sin(2 * Math.PI * f * u) + 0.4 * Math.sin(4 * Math.PI * f * u)) * Math.sin((Math.PI * u) / 0.28);
    }
    return v;
  }, 0.35);
}

/** En huske eller gyngehest som knirker fram og tilbake, et par ganger. */
function swing(ctx) {
  const period = rand(1.6, 2.2);
  const len = period * 2;
  let phase = 0;
  let lp = 0;
  return make(ctx, len, (t) => {
    const s = Math.sin((2 * Math.PI * t) / period);
    const f = 260 + 180 * s;
    phase += f / ctx.sampleRate;
    lp += 0.3 * ((phase % 1 < 0.07 ? 1 : 0) - lp);
    return lp * Math.abs(s) ** 2 * Math.min(1, (len - t) * 2);
  }, 0.4);
}

/** En bildør som smelles igjen i parkeringshuset, og av og til en til. */
function cardoor(ctx) {
  const doors = Math.random() < 0.4 ? [0, rand(0.8, 1.4)] : [0];
  return make(ctx, doors.at(-1) + 0.9, (t) => {
    let v = 0;
    for (const a of doors) {
      const u = t - a;
      if (u >= 0) v += (Math.sin(2 * Math.PI * 78 * u) * decay(u, 0.12) + (Math.sin(2 * Math.PI * 410 * u) + Math.sin(2 * Math.PI * 960 * u)) * 0.25 * decay(u, 0.18)) * Math.min(1, u * 500);
    }
    return v;
  }, 0.55);
}

/** Nøkler som klirrer: mange korte, høye klang i små klaser. */
function keys(ctx) {
  const hits = Array.from({ length: 10 + Math.floor(Math.random() * 10) }, () => [rand(0, 0.9), rand(3000, 7000)]);
  return make(ctx, 1.3, (t) => {
    let v = 0;
    for (const [a, f] of hits) if (t >= a) v += Math.sin(2 * Math.PI * f * (t - a)) * decay(t - a, 0.06);
    return v;
  }, 0.3);
}

/** En transformator som brummer seg opp og ned igjen, med et knitter. */
function transformer(ctx) {
  const len = rand(2.5, 4);
  return make(ctx, len, (t) => {
    const env = Math.sin((Math.PI * t) / len) ** 2;
    const hum = Math.sin(2 * Math.PI * 50 * t) + 0.6 * Math.sin(2 * Math.PI * 100 * t) + 0.3 * Math.sin(2 * Math.PI * 150 * t);
    return hum * env + (Math.random() < 0.0015 ? noise() * 2 : 0);
  }, 0.4);
}

/** Et vindkast som plystrer i en sprekk. */
function wind(ctx) {
  const len = rand(2.5, 4);
  const whistle = resonator(ctx.sampleRate, 700, 0.992);
  return make(ctx, len, (t) => {
    const env = Math.sin((Math.PI * t) / len) ** 2;
    return whistle(noise(), 600 + 350 * Math.sin(t * 1.3) + 150 * Math.sin(t * 3.1)) * env;
  }, 0.35);
}

/** Fugler utenfor: små kvitter i en frase, langt borte. */
function birds(ctx) {
  const at = [];
  let t0 = 0;
  for (let n = 3 + Math.floor(Math.random() * 4); n > 0; n--) at.push((t0 += rand(0.12, 0.35)));
  const top = rand(3500, 4500);
  return make(ctx, t0 + 0.4, (t) => {
    let v = 0;
    for (const a of at) {
      const u = t - a;
      if (u >= 0 && u < 0.07) v += Math.sin(2 * Math.PI * (top - 14000 * u) * u) * Math.sin((Math.PI * u) / 0.07);
    }
    return v;
  }, 0.3);
}

export const PLACE_SOUNDS = { rattle, tick, ball, squeak, swing, cardoor, keys, transformer, wind, birds };
