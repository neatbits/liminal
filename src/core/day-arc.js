// Dagen i Pool Day (view3d/pool-day.js): den begynner midt på dagen og går sakte over i gyllen time, skumring og natt, og etter natten
// lysner det igjen – morgen og dag – og så går den rundt (CYCLE). ARC er nøkkelpunktene (sekunder fra start): himmelen (SKIES i
// core/windows.js), hvor mye av skumrings-/natthimmelen som legges over himmelen i panoramaet (skyMix, world/landscape-alpine.js),
// stjernene (night), hvor mange hytter som har tent (cabins) og klokka (timer, til skjermen på kontrollbordet). Mellom punktene blandes
// alt jevnt. daylight: dagslyset gjennom vinduene i forhold til dagen (blinkegruppen det er bakt i). Kontrollbordet kan holde tiden fast
// eller spole (TIME_SPEEDS). Ren logikk.
import { SKIES, blendSky } from './windows.js';

export const ARC = Object.freeze([
  { t: 0, sky: 'day', skyMix: 0, night: 0, cabins: 0, hour: 13 },
  { t: 300, sky: 'day', skyMix: 0, night: 0, cabins: 0, hour: 15 },
  { t: 510, sky: 'golden', skyMix: 0.3, night: 0, cabins: 0.05, hour: 17 },
  { t: 690, sky: 'dusk', skyMix: 0.9, night: 0.15, cabins: 0.6, hour: 18.5 },
  { t: 900, sky: 'night', skyMix: 1, night: 1, cabins: 1, hour: 20 },
  { t: 1500, sky: 'night', skyMix: 1, night: 1, cabins: 0.35, hour: 29 }, // utpå natta slukker de fleste hyttene
  { t: 1680, sky: 'dusk', skyMix: 0.9, night: 0.2, cabins: 0.5, hour: 30.5 }, // morgengry (05:00–06:30): noen tenner igjen
  { t: 1800, sky: 'golden', skyMix: 0.3, night: 0, cabins: 0.1, hour: 31.5 },
  { t: 1950, sky: 'day', skyMix: 0, night: 0, cabins: 0, hour: 37 }, // og dag igjen: like 13:00 neste dag
]);
export const CYCLE = ARC[ARC.length - 1].t;

/** Fartene på klokka (kontrollbordet): som vanlig, stopp, og fortere og fortere – på den raskeste går en hel dag på ca. 8 sekunder. */
export const TIME_SPEEDS = [
  { label: 'Running', speed: 1 },
  { label: 'Hold', speed: 0 },
  { label: 'Fast ×12', speed: 12 },
  { label: 'Faster ×60', speed: 60 },
  { label: 'Fastest ×240', speed: 240 },
];

const ease = (k) => k * k * (3 - 2 * k);

function at(t) {
  t = ((t % CYCLE) + CYCLE) % CYCLE;
  let k = 1;
  while (k < ARC.length - 1 && t > ARC[k].t) k++;
  const [a, b] = [ARC[k - 1], ARC[k]];
  const lin = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
  return { a, b, f: ease(lin), lin };
}

/** Dagen etter t sekunder: { sky, skyMix, night, cabins, daylight }. */
export function dayAt(t) {
  const { a, b, f } = at(t);
  const sky = blendSky(a.sky, b.sky, f);
  const mix = (key) => a[key] + (b[key] - a[key]) * f;
  return { sky, skyMix: mix('skyMix'), night: mix('night'), cabins: mix('cabins'), daylight: sky.power / SKIES.day.power };
}

/** Klokka etter t sekunder: «17:42». */
export function dayClock(t) {
  const { a, b, lin } = at(t);
  const minutes = Math.floor((a.hour + (b.hour - a.hour) * lin) * 60) % (24 * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** «AFTERNOON», «EVENING» … for gålinjen. */
export function dayLabel(t) {
  const h = Number(dayClock(t).slice(0, 2));
  return h >= 5 && h < 10 ? 'MORNING' : h >= 10 && h < 15 ? 'AFTERNOON' : h >= 15 && h < 18 ? 'LATE AFTERNOON' : h >= 18 && h < 20 ? 'EVENING' : 'NIGHT';
}

/** Soloppgangen: sekunder inn i hver runde (07:00). Tavla i Pool Day teller dem (view3d/pool-keep.js). */
export const DAWN = 1740;

/** Hvor mange soloppganger klokka går forbi fra t0 til t1. */
export function dawnsBetween(t0, t1) {
  if (!(t1 > t0)) return 0;
  const n = (t) => Math.floor((t - DAWN) / CYCLE);
  return n(t1) - n(t0);
}
