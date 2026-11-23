// Prosedyrell lyd: lager AudioBuffers for støy, romklang, fottrinn og små hendelser.
export { footstepBuffers } from './footsteps.js';

function buffer(ctx, seconds, channels = 1) {
  return ctx.createBuffer(channels, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
}

function normalize(data, peak) {
  let max = 0;
  for (let i = 0; i < data.length; i++) max = Math.max(max, Math.abs(data[i]));
  if (max > 0) for (let i = 0; i < data.length; i++) data[i] *= peak / max;
}

export function noiseBuffer(ctx, seconds, kind = 'white') {
  const b = buffer(ctx, seconds);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const white = Math.random() * 2 - 1;
    if (kind === 'brown') {
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.5;
    } else {
      d[i] = white;
    }
  }
  return b;
}

/** Stereo impulsrespons: tidlige refleksjoner + eksponentielt hale. */
export function impulseResponse(ctx, seconds, brightness = 0.5) {
  const b = buffer(ctx, seconds, 2);
  const sr = ctx.sampleRate;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    const a = 0.08 + brightness * 0.6;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      lp += a * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.exp((-t * 6.9) / seconds);
    }
    for (let k = 0; k < 6; k++) {
      const at = Math.floor((0.008 + Math.random() * 0.06) * sr);
      if (at < d.length) d[at] += (Math.random() < 0.5 ? -1 : 1) * (0.5 - k * 0.06);
    }
  }
  return b;
}

function env(t, attack, tau) {
  return t < attack ? t / attack : Math.exp(-(t - attack) / tau);
}

/** Kort elektrisk knitring når et lysrør blinker. */
export function buzzBuffer(ctx) {
  const b = buffer(ctx, 0.12);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate;
    const saw = ((t * 100) % 1) * 2 - 1;
    d[i] = (saw * 0.6 + (Math.random() * 2 - 1) * 0.5) * env(t, 0.002, 0.03);
  }
  normalize(d, 0.5);
  return b;
}

/** Vanndråpe: rask tonefall-sinus. */
export function dripBuffer(ctx) {
  const b = buffer(ctx, 0.15);
  const d = b.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate;
    phase += (2 * Math.PI * (1800 - t * 9000)) / ctx.sampleRate;
    d[i] = Math.sin(phase) * env(t, 0.001, 0.025);
  }
  normalize(d, 0.4);
  return b;
}

/** Fjernt dunk – noe tungt et sted i bygningen. */
export function thumpBuffer(ctx) {
  const b = buffer(ctx, 0.6);
  const d = b.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate;
    lp += 0.01 * (Math.random() * 2 - 1 - lp);
    d[i] = (lp * 6 + Math.sin(2 * Math.PI * 45 * t) * 0.6) * env(t, 0.004, 0.12);
  }
  normalize(d, 0.6);
  return b;
}

/**
 * Plask: et mykt skvulp (støy som starter dempet og mørkner), et lavt «plopp» og noen små bobler etterpå. Myk start og
 * lite diskant, så det ikke smeller selv når man hopper fra høyt.
 */
export function splashBuffer(ctx) {
  const b = buffer(ctx, 1.3);
  const d = b.getChannelData(0);
  const rate = ctx.sampleRate;
  // Boblene: korte, stigende toner spredt utover halen, svakere jo senere.
  const bubbles = Array.from({ length: 7 }, () => {
    const at = 0.12 + Math.random() * 0.6;
    return { at, f: 320 + Math.random() * 380, len: 0.025 + Math.random() * 0.03, a: 0.16 * (1 - at) };
  });
  let lp = 0;
  let wash = 0;
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const n = Math.random() * 2 - 1;
    lp += (0.2 * Math.exp(-t * 5) + 0.015) * (n - lp); // dempet fra starten, og mørkere
    wash += 0.01 * (n - wash);
    phase += (2 * Math.PI * (110 - t * 50)) / rate;
    let v = lp * 3 * env(t, 0.014, 0.28) + wash * 6 * env(t, 0.05, 0.45) + Math.sin(phase) * 0.22 * env(t, 0.008, 0.1);
    for (const p of bubbles) {
      const u = t - p.at;
      if (u > 0 && u < p.len) v += Math.sin(2 * Math.PI * p.f * u * (1 + u / p.len)) * Math.sin((Math.PI * u) / p.len) * p.a;
    }
    d[i] = v;
  }
  normalize(d, 0.7);
  return b;
}

/** Man lander i en ballbinge: et rasende skred av plastballer som roer seg. */
export function ballsBuffer(ctx) {
  const b = buffer(ctx, 1.4);
  const d = b.getChannelData(0);
  let hp = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / ctx.sampleRate;
    const rate = 0.06 * Math.exp(-t / 0.35) + 0.002;
    const click = Math.random() < rate ? Math.random() * 2 - 1 : 0;
    hp += 0.3 * (click - hp);
    d[i] = (click - hp) + Math.sin(2 * Math.PI * 90 * t) * 0.4 * env(t, 0.003, 0.08);
  }
  normalize(d, 0.8);
  return b;
}

/**
 * Bølgen som skvulper mot bassengkanten (Pool Day, Waves på kontrollbordet): et mykt, mørkt sus som vokser og legger seg igjen – ingen
 * anslag, ikke noe plask. Støy gjennom et lavpass som åpner seg litt på toppen (filteret regnes fra Hz og samplefrekvensen), og et
 * svakt lysere sus over.
 */
export function lapBuffer(ctx) {
  const b = buffer(ctx, 2.2);
  const d = b.getChannelData(0);
  const rate = ctx.sampleRate;
  const pole = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / rate);
  let low = 0, low2 = 0, under = 0, hiss = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const n = Math.random() * 2 - 1;
    const rise = t < 0.55 ? Math.sin((Math.PI / 2) * (t / 0.55)) ** 2 : Math.exp(-(t - 0.55) / 0.5); // opp, så ned
    low += pole(180 + 420 * rise) * (n - low);
    low2 += pole(180 + 420 * rise) * (low - low2);
    under += pole(380) * (n - under); // det over 380 Hz …
    hiss += pole(1400) * (n - under - hiss); // … og under 1,4 kHz: suset
    const fade = Math.min(1, (b.duration - t) / 0.2); // ingen klikk i enden
    d[i] = (low2 * 4 + hiss * 0.25 * rise) * rise * fade;
  }
  normalize(d, 0.6);
  return b;
}

/**
 * En badeand som lander i vannet (Pool Day): et lite, mykt «blopp» – en tone som faller fort, med litt vann rundt. Ikke plasket fra et hopp.
 */
export function plopBuffer(ctx) {
  const b = buffer(ctx, 0.35);
  const d = b.getChannelData(0);
  const rate = ctx.sampleRate;
  const pole = 1 - Math.exp((-2 * Math.PI * 700) / rate);
  let phase = 0, wet = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * (620 * Math.exp(-t / 0.05) + 260)) / rate;
    wet += pole * (Math.random() * 2 - 1 - wet);
    const env = Math.min(1, t / 0.006) * Math.exp(-t / 0.07);
    d[i] = (Math.sin(phase) * 0.8 + wet * 0.5) * env;
  }
  normalize(d, 0.5);
  return b;
}
