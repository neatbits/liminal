// Små hjelpere for å lage lydbuffere med en funksjon av tiden (eerie.js, eerie-more.js).

export const rand = (a, b) => a + Math.random() * (b - a);

export function buffer(ctx, seconds) {
  return ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
}

export function normalize(d, peak) {
  let max = 0;
  for (let i = 0; i < d.length; i++) {
    if (!Number.isFinite(d[i])) d[i] = 0;
    max = Math.max(max, Math.abs(d[i]));
  }
  if (max > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / max;
}

/** Fyller en buffer med fn(t, i) og normaliserer. */
export function make(ctx, seconds, fn, peak = 0.8) {
  const b = buffer(ctx, seconds);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const v = fn(i / ctx.sampleRate, i);
    d[i] = Number.isFinite(v) ? v : 0;
  }
  normalize(d, peak);
  return b;
}

export const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));

/** Båndpass med to poler (resonator) rundt fc Hz; r nær 1 gir smalt bånd. Returnerer x → y, med egen tilstand. */
export function resonator(sampleRate, fc, r = 0.97) {
  let y1 = 0;
  let y2 = 0;
  return (x, f = fc) => {
    const y = x * (1 - r) * 2 + 2 * r * Math.cos((2 * Math.PI * f) / sampleRate) * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Hvit støy i −1 … 1. */
export const noise = () => Math.random() * 2 - 1;

/** Sample-rate-uavhengig 1-pols lavpasskoeffisient for knekkfrekvens hz. */
export const lpCoeff = (hz, sampleRate) => 1 - Math.exp((-2 * Math.PI * hz) / sampleRate);

/**
 * Lager en sømløs lydløkke på `seconds` sekunder: regner `fadeSec` ekstra hale og toner den med
 * lik-effekt-overgang (cos/sin) inn i starten, så løkkeskjøten er helt klikkfri uten volumdropp.
 */
export function seamlessLoop(ctx, seconds, fn, fadeSec = 0.25) {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * seconds));
  const fade = Math.min(Math.floor(len / 4), Math.max(1, Math.floor(sr * fadeSec)));
  const b = ctx.createBuffer(1, len, sr);
  const d = b.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const v = fn(i / sr, i, sr);
    d[i] = Number.isFinite(v) ? v : 0;
  }
  for (let i = 0; i < fade; i++) {
    const raw = fn((len + i) / sr, len + i, sr);
    const tail = Number.isFinite(raw) ? raw : 0;
    const angle = (i / fade) * (Math.PI * 0.5);
    d[i] = d[i] * Math.sin(angle) + tail * Math.cos(angle);
  }
  return b;
}
