// Egne lyder til tingene ved sperren i Noclip (gen/gate-items.js, audio/gate.js), der en skummel bakgrunnslyd ikke passet: en
// resepsjonsklokke som plinger (ikke en skoleklokke), en kasse som slår inn, en skrivemaskin med vognklokke, et kortregister som
// blas i, en brusboks som faller ned i automaten og en håndkontroll som piper. Alt syntetiseres, som de andre lydene (buffers.js).
import { make, decay, noise, resonator } from './buffers.js';

/** Én klang fra en liten metallklokke: grunntonen og to inharmoniske overtoner (som en bjelle), med et lite klikk først. */
function strike(t, f, tau) {
  if (t < 0) return 0;
  const tone = Math.sin(2 * Math.PI * f * t) + 0.45 * Math.sin(2 * Math.PI * f * 2.76 * t) * decay(t, tau * 0.4)
    + 0.2 * Math.sin(2 * Math.PI * f * 5.4 * t) * decay(t, tau * 0.18);
  return tone * decay(t, tau) + noise() * decay(t, 0.002) * 0.4;
}

/**
 * Resepsjonsklokken: ett lyst «pling» som klinger ut. times: hvor mange slag (0,32 s imellom); soft: et forsiktig trykk – kortere
 * og mørkere.
 */
export function dingBuffer(ctx, { times = 1, soft = false } = {}) {
  const [f, tau] = soft ? [2150, 0.45] : [2350, 0.9];
  return make(ctx, 0.32 * (times - 1) + tau * 2.4, (t) => {
    let s = 0;
    for (let k = 0; k < times; k++) s += strike(t - k * 0.32, f, tau);
    return s;
  }, soft ? 0.45 : 0.75);
}

/** Kassen slår inn: tre tasteklakk, en kort, lys klokke og skuffen som glir ut med et dunk. */
export function tillBuffer(ctx) {
  const keys = [0, 0.11, 0.2];
  let lp = 0;
  return make(ctx, 1.4, (t) => {
    let s = 0;
    for (const k of keys) s += noise() * decay(t - k, 0.006) * (t >= k ? 0.9 : 0) + Math.sin(2 * Math.PI * 900 * (t - k)) * decay(t - k, 0.01) * (t >= k ? 0.4 : 0);
    s += strike(t - 0.32, 3150, 0.35) * 0.8;
    lp += 0.08 * (noise() - lp);
    const slide = t > 0.5 && t < 0.78 ? lp * Math.sin(((t - 0.5) / 0.28) * Math.PI) * 2.2 : 0;
    const thud = t >= 0.78 ? Math.sin(2 * Math.PI * 85 * (t - 0.78)) * decay(t - 0.78, 0.07) * 1.2 : 0;
    return s + slide + thud;
  }, 0.7);
}

/** En skrivemaskin: tunge typeslag i ord, så vognklokken og vognen som skyves tilbake (en skrallende ratsj). */
export function typewriterBuffer(ctx) {
  const hits = [];
  let t = 0.05;
  for (let w = 0; w < 3; w++) { // tre korte ord: alltid under 4 s med vognklokken
    for (let c = 2 + Math.floor(Math.random() * 3); c > 0; c--) hits.push((t += 0.09 + Math.random() * 0.06));
    t += 0.22;
  }
  const bell = t + 0.05;
  const body = resonator(ctx.sampleRate, 420, 0.9);
  return make(ctx, bell + 1.3, (x) => {
    let click = 0;
    let thump = 0;
    for (const h of hits) {
      if (x < h || x - h >= 0.05) continue;
      click += noise() * decay(x - h, 0.004);
      thump += noise() * decay(x - h, 0.012);
    }
    let s = click + body(thump) * 3; // kroppen i maskinen: ett filter, én inngang per prøve
    s += strike(x - bell, 2600, 0.4) * 0.5;
    const r = x - bell - 0.25;
    if (r > 0 && r < 0.55) s += noise() * (Math.sin(r * 2 * Math.PI * 38) > 0.6 ? 0.5 : 0.05) * (1 - r / 0.55);
    return s;
  }, 0.7);
}

/** Et kortregister som blas i: mange korte papirknepp, først fort og så saktere, som når det spinner ut. */
export function riffleBuffer(ctx) {
  const flicks = [];
  for (let t = 0.02, gap = 0.025; t < 1.1; t += gap, gap *= 1.07) flicks.push(t);
  let prev = 0;
  return make(ctx, 1.3, (t) => {
    const n = noise();
    const hp = n - prev; // papir: lyst og tørt
    prev = n;
    let s = 0;
    for (const f of flicks) if (t >= f && t - f < 0.02) s += hp * decay(t - f, 0.004);
    return s;
  }, 0.55);
}

/** En boks som faller ned i automaten: et tungt metalldunk, et lite sprett og så rulling som stopper. */
export function clunkBuffer(ctx) {
  const can = resonator(ctx.sampleRate, 1250, 0.985);
  return make(ctx, 1.4, (t) => {
    const thud = (t0, g) => (t >= t0 ? Math.sin(2 * Math.PI * 70 * (t - t0)) * decay(t - t0, 0.06) * g : 0);
    const ping = (t0, g) => (t >= t0 ? noise() * decay(t - t0, 0.01) * g : 0);
    const roll = t > 0.35 && t < 1.2 ? noise() * 0.25 * (1 - (t - 0.35) / 0.85) * (0.6 + 0.4 * Math.sin(t * 40)) / 2 : 0;
    // Boksen klinger: ett filter, og alt som slår an i det, summert først.
    return thud(0, 1.4) + thud(0.22, 0.5) + can(ping(0, 1.4) + ping(0.22, 0.5) + roll) * 6;
  }, 0.7);
}

/**
 * Knokene mot en dør (Surveyorens dør, gen/scene-surveyor.js): tre slag, det siste svakere, mot en hul dør i en betongvegg – et
 * lavt dunk i treverket og et kort klikk, ingen klang. Alltid likt (ikke de tilfeldige bankingene i audio/eerie.js).
 */
export function knockBuffer(ctx) {
  const door = resonator(ctx.sampleRate, 180, 0.94);
  return make(ctx, 1.2, (t) => {
    let hit = 0;
    for (const [t0, g] of [[0, 1], [0.27, 0.95], [0.52, 0.7]]) if (t >= t0) hit += (Math.sin(2 * Math.PI * 110 * (t - t0)) * 0.8 + noise() * decay(t - t0, 0.003)) * decay(t - t0, 0.035) * g;
    return hit + door(hit) * 0.6;
  }, 0.7);
}

/** Håndkontrollen: to korte pip, som i en meny – det andre litt høyere. */
export function blipBuffer(ctx) {
  const tone = (t, t0, f) => (t >= t0 && t - t0 < 0.07 ? Math.sign(Math.sin(2 * Math.PI * f * (t - t0))) * 0.35 * (1 - (t - t0) / 0.07) : 0);
  return make(ctx, 0.3, (t) => tone(t, 0, 880) + tone(t, 0.11, 1320), 0.4);
}
