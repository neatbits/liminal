// Radioen i Noclip (gen/noclip-events.js): en liten vals fra en gammel radio et sted i nivået. Syntetisert, ingen opptak: åtte takter
// i 3/4 (bass på ener, akkord på to og tre, en melodi over), gjennom en liten høyttaler (bare mellomtonen), med litt sus, knaster og
// ujevn fart som på en gammel plate. 16 s, går i loop uten skjøt. Spilles av audio/placed-audio.js som de andre lydkildene i rommet;
// lages i bakgrunnen (audio/eerie-worker.js), for det tar rundt 100 ms. 16 kHz holder: høyttaleren gjengir ikke mer enn 3 kHz.
import { mulberry32 } from '../core/rng.js';

export const RADIO_SECONDS = 16; // åtte takter à 2 s
const RATE = 16000;
const BEAT = 2 / 3;
const C3 = 130.81;
const semi = (base, n) => base * 2 ** (n / 12);

// Takt for takt: akkordens grunntone (halvtoner fra C3) og melodien, én tone per slag (halvtoner fra C5).
const BARS = [
  { root: 0, triad: [0, 4, 7], tune: [7, 4, 0] }, // C
  { root: -3, triad: [-3, 0, 4], tune: [9, 7, 4] }, // Am
  { root: 5, triad: [5, 9, 12], tune: [5, 9, 12] }, // F
  { root: 7, triad: [7, 11, 14], tune: [11, 7, 2] }, // G
  { root: 0, triad: [0, 4, 7], tune: [4, 7, 12] }, // C
  { root: -3, triad: [-3, 0, 4], tune: [12, 9, 4] }, // Am
  { root: 2, triad: [2, 5, 9], tune: [5, 2, 9] }, // Dm
  { root: 7, triad: [7, 11, 14], tune: [7, 2, -1] }, // G, tilbake til C
];

/** Tiden med platens ujevne fart (wow): litt fortere og saktere, med en periode (2 s) som går opp i loopen, så W(t + 16) = W(t) + 16. */
const W = (t) => t + (0.0035 / Math.PI) * Math.sin(Math.PI * t);

/** En tone som slås an ved `start` (s) og dør ut: sinus med litt overtone. Fasen regnes fra anslaget, så loopen blir hel. */
function voice(t, start, freq, length, overtone = 0.3) {
  const u = t - start;
  if (u < 0 || u > length) return 0;
  const env = Math.min(1, u / 0.015) * Math.exp((-u * 2.2) / length);
  const p = 2 * Math.PI * freq * (W(t) - W(start));
  return env * (Math.sin(p) + overtone * Math.sin(2 * p) + 0.08 * Math.sin(3 * p));
}

/** Musikken ved tiden t (s): denne takten og halen av den forrige (også fra slutten av loopen, i første takt). */
function music(t) {
  const n = Math.floor(t / 2);
  let v = 0;
  for (const k of [n - 1, n]) {
    const bar = BARS[(k + BARS.length) % BARS.length];
    const b0 = k * 2;
    v += 0.55 * voice(t, b0, semi(C3 / 2, bar.root), BEAT * 0.95, 0.5); // bassen på ener
    for (const j of [1, 2]) for (const note of bar.triad) v += 0.13 * voice(t, b0 + j * BEAT, semi(C3 * 2, note), BEAT * 0.6, 0.2); // akkorden
    for (let j = 0; j < 3; j++) v += 0.42 * voice(t, b0 + j * BEAT, semi(C3 * 4, bar.tune[j]), BEAT * (j === 2 ? 1 : 0.9));
  }
  return v;
}

export function radioBuffer(ctx) {
  const rate = RATE;
  const buffer = ctx.createBuffer(1, rate * RADIO_SECONDS, rate);
  const data = buffer.getChannelData(0);
  const rand = mulberry32(1937);
  const hp = 1 - Math.exp((-2 * Math.PI * 280) / rate); // den lille høyttaleren: ingen bass …
  const lp = 1 - Math.exp((-2 * Math.PI * 2900) / rate); // … og ingen diskant
  let low = 0, lp1 = 0, lp2 = 0, crackle = 0;
  // Det siste sekundet først: det varmer opp filtrene, så loopen ikke klikker der den begynner på nytt.
  for (let k = -rate; k < data.length; k++) {
    const i = (k + data.length) % data.length;
    const x = music(i / rate);
    if (rand() < 7 / rate) crackle = (rand() - 0.5) * 0.9; // knaster
    crackle *= 0.93;
    const raw = Math.tanh(x * 0.9) + crackle + (rand() - 0.5) * 0.035;
    low += hp * (raw - low);
    lp1 += lp * (raw - low - lp1);
    lp2 += lp * (lp1 - lp2);
    if (k >= 0) data[i] = lp2 * 0.6;
  }
  return buffer;
}
