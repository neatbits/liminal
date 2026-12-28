// Lydene i Pool Day som hører til et sted (audio/placed-sources.js, gen/pool-day.js soundSpots): vannet i bassengene, boblene, vannkanonene,
// båndet og vinden mot glasset. Åttesekunders løkker laget i koden (som audio/placed-buffers.js), uten lydfiler; filtrene regnes fra Hz og
// samplefrekvensen, og alt som svinger, går opp i løkka, så den skjøtes uten klikk. Ingen anslag: dette er bakgrunn.
import { mulberry32 } from '../core/rng.js';

export const POOL_SOUNDS = Object.freeze({
  poolwater: { range: 16, gain: 0.1, cutoff: 1300 }, // bassengene: et svakt, jevnt skvulp og sus
  bubbles: { range: 9, gain: 0.2, cutoff: 3600 }, // boblene i det øvre bassenget
  jets: { range: 14, gain: 0.22, cutoff: 3200 }, // vannkanonene som treffer vannet
  belt: { range: 7, gain: 0.1, cutoff: 1400 }, // båndet: en lav motor og skovlene som tikker forbi
  wind: { range: 40, gain: 0.2, cutoff: 650 }, // vinden mot glasset når det snør (dempet: man er inne)
  poolrain: { range: 18, gain: 0.22, cutoff: 4200 }, // innendørs regndusj/kaskade over det store bassenget
  outwind: { range: 14, gain: 0.24, cutoff: 1400 }, // friskere fjelluft og vintervind i utebassenget
});

const SECONDS = 8;
const TAU = Math.PI * 2;

/** Løkka for en av lydene over (poolwater, bubbles, jets, belt, wind). */
export function poolBuffer(ctx, kind) {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.floor(rate * SECONDS), rate);
  const data = buffer.getChannelData(0);
  const rand = mulberry32(kind.length * 97 + 13);
  const pole = (hz) => 1 - Math.exp((-TAU * hz) / rate);
  const [p150, p300, p420, p900, p1800] = [150, 300, 420, 900, 1800].map(pole);
  let a = 0, b = 0, c = 0, d = 0;
  const pops = []; // boblene: korte, stigende toner
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const white = rand() * 2 - 1;
    let value = 0;
    if (kind === 'poolwater') {
      a += p300 * (white - a);
      b += p150 * (a - b);
      const swell = 0.65 + 0.2 * Math.sin((t * TAU) / 4) + 0.15 * Math.sin((t * TAU) / (8 / 3) + 1);
      value = (b * 5 + a * 0.6) * swell;
    } else if (kind === 'bubbles') {
      a += p900 * (white - a);
      if (rand() < 70 / rate) pops.push({ at: t, f: 500 + rand() * 1300, len: 0.008 + rand() * 0.018, amp: 0.1 + rand() * 0.2 });
      for (let k = pops.length - 1; k >= 0; k--) {
        const u = t - pops[k].at;
        if (u > pops[k].len) pops.splice(k, 1);
        else value += Math.sin(TAU * pops[k].f * u * (1 + u / pops[k].len)) * Math.sin((Math.PI * u) / pops[k].len) * pops[k].amp;
      }
      value += a * 0.35;
    } else if (kind === 'jets') {
      a += p1800 * (white - a);
      b += p420 * (white - b);
      const flutter = 0.8 + 0.12 * Math.sin(t * TAU * 3) + 0.08 * Math.sin(t * TAU * 5.25);
      value = (a - b) * 0.7 * flutter + b * 0.35;
    } else if (kind === 'belt') {
      a += p300 * (white - a);
      const tick = Math.exp(-((t % 0.5) / 0.012)) * Math.sin(t * TAU * 900); // skovlene: to i sekundet
      value = Math.sin(t * TAU * 60) * 0.12 + Math.sin(t * TAU * 120) * 0.04 + a * 0.08 + tick * 0.05;
    } else if (kind === 'poolrain') {
      a += p1800 * (white - a);
      b += p420 * (white - b);
      if (rand() < 110 / rate) pops.push({ at: t, f: 900 + rand() * 1900, len: 0.005 + rand() * 0.011, amp: 0.07 + rand() * 0.14 });
      for (let k = pops.length - 1; k >= 0; k--) {
        const u = t - pops[k].at;
        if (u > pops[k].len) pops.splice(k, 1);
        else value += Math.sin(TAU * pops[k].f * u) * Math.sin((Math.PI * u) / pops[k].len) * pops[k].amp;
      }
      value += (a - b) * 0.55 + b * 0.25;
    } else if (kind === 'outwind') {
      const gust = 0.5 + 0.28 * Math.sin((t * TAU) / 8 + 0.7) + 0.14 * Math.sin((t * TAU) / 4) + 0.08 * Math.sin((t * TAU) / (8 / 3) + 1.5);
      c += pole(260 + 520 * gust) * (white - c);
      d += pole(140 + 260 * gust) * (c - d);
      value = ((c - d) * 1.4 + d * 4.5) * gust;
    } else {
      // Vinden: mørk støy i kast som går opp i løkka (perioder 8, 4 og 8/3 s); lavpasset åpner seg litt i kastene.
      const gust = 0.55 + 0.25 * Math.sin((t * TAU) / 8) + 0.12 * Math.sin((t * TAU) / 4 + 2) + 0.08 * Math.sin((t * TAU) / (8 / 3));
      c += pole(180 + 320 * gust) * (white - c);
      d += pole(180 + 320 * gust) * (c - d);
      value = d * 6 * gust;
    }
    const seam = Math.min(1, t / 0.04, (SECONDS - t) / 0.04);
    data[i] = value * seam;
  }
  let peak = 0;
  for (const v of data) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < data.length; i++) data[i] *= 0.5 / peak;
  return buffer;
}
