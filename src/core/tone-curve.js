// Tonekurven i sluttpasset (view3d/film-shader.js): fra lineært HDR-lys til det skjermen viser. Samme regning som
// i skyggeleggeren, her i JS så akseptkriteriene i grafikkplanen kan testes i Node (test/tone-curve.test.js):
// en grå flate forblir grå, et svakt varmt rom beholder fargetonen, og høylysene ruller av mot hvitt uten fargeskift.
//
// - neutral: Khronos PBR Neutral (samme som three.js NeutralToneMapping) – dagens utseende og standard.
// - film: fargebevarende kurve. Kurven brukes på luminansen alene, og fargen skaleres med den, så forholdet mellom
//   kanalene (fargetonen og metningen) står fast i mørket, der en kurve per kanal knuser de svake kanalene og gjør
//   varme rom oransjerøde. Luminanskurven er ACES-tilpasningen (Narkowicz 2015) med en mild S-kurve oppå i
//   skjermrommet (dypere mørke, renere høylys), og FILM.GAIN gjør at midtgrått blir like lyst som med neutral, så
//   en A/B sammenligner kurveformen, ikke eksponeringen. Går en kanal over 1, trekkes fargen mot sin egen gråtone.
// Ren logikk.

export const CURVES = [
  ['neutral', 'Neutral (default)'],
  ['film', 'Film – deeper shadows, colour kept (test)'],
];

export const FILM = {
  S: 0.4, // hvor mye av S-kurven (smoothstep i skjermrommet) som blandes inn
  GAIN: 0.6332, // midtgrått (0,18) blir like lyst som med neutral (filmGain() regner det ut; testet)
  GREY: 0.18,
};

const LUMA = [0.2126, 0.7152, 0.0722];
export const luminance = (c) => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2];

/** Lineært → sRGB-kodet (skjermrommet), og tilbake. */
export const encode = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
export const decode = (y) => (y <= 0.04045 ? y / 12.92 : ((y + 0.055) / 1.055) ** 2.4);

/** Khronos PBR Neutral (three.js NeutralToneMapping), etter eksponeringen. */
export function neutral(color) {
  let c = color.map((v) => Math.max(0, v));
  const x = Math.min(...c);
  const offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c = c.map((v) => v - offset);
  const peak = Math.max(...c);
  const start = 0.8 - 0.04;
  if (peak < start) return c;
  const d = 1 - start;
  const newPeak = 1 - (d * d) / (peak + d - start);
  c = c.map((v) => (v * newPeak) / peak);
  const g = 1 - 1 / (0.15 * (peak - newPeak) + 1);
  return c.map((v) => v + (newPeak - v) * g);
}

const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
const smooth = (y) => y * y * (3 - 2 * y);

/** Luminanskurven i film: lineær luminans inn, lineær luminans ut (0–1). */
export function filmLuminance(lum, gain = FILM.GAIN) {
  const y = encode(aces(Math.max(0, lum) * gain));
  return decode(y + (smooth(y) - y) * FILM.S);
}

/** Den fargebevarende filmkurven, etter eksponeringen. */
export function film(color) {
  const c = color.map((v) => Math.max(0, v));
  const lum = luminance(c);
  if (lum <= 1e-6) return [0, 0, 0];
  const out = filmLuminance(lum);
  const o = c.map((v) => (v * out) / lum);
  const peak = Math.max(...o);
  if (peak <= 1) return o;
  const t = (peak - 1) / Math.max(1e-6, peak - out); // mot gråtonen med samme luminans, akkurat så langt at toppen blir 1
  return o.map((v) => v + (out - v) * t);
}

export const tone = (curve, color) => (curve === 'film' ? film(color) : neutral(color));

/** Forsterkningen som gir midtgrått samme lysstyrke i film som i neutral (halvering; FILM.GAIN er resultatet). */
export function filmGain() {
  const want = neutral([FILM.GREY, FILM.GREY, FILM.GREY])[0];
  let lo = 0.5;
  let hi = 3;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (filmLuminance(FILM.GREY, mid) < want) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
