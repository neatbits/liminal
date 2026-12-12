// Det sjeldne utenfor glasset i Pool Day (view3d/pool-wonders.js tegner det i utsikten, world/alpine-shader.js): om natten nordlys noen
// klare netter (aldri den første), et stjerneskudd nå og da, og en lykt som går over snøbakken; om dagen av og til en bjørn som rusler
// forbi i lia. Alt følger klokka (sekunder, som core/day-arc.js) og et fast frø per natt eller dag, så det er det samme hver gang man er
// der da – og klokka huskes mellom besøkene, så de neste kommer i rekkefølge. Ingenting av det krever noe av spilleren. Ren logikk.
import { CYCLE } from './day-arc.js';

export const WONDERS = Object.freeze({
  NIGHT: [960, 1560], // natten i hver runde (s): fra litt etter 20:00 til 05:00
  AURORA: { chance: 0.5, fade: 120 }, // sjansen for en natt med nordlys, og hvor lenge det bruker på å komme og gå
  METEOR: { slot: 45, chance: 0.3, life: 1.2 }, // ett mulig stjerneskudd per slot (s), så sjelden, så lenge
  LANTERN: { chance: 0.55, life: 160, from: -45, to: 55, z: [40, 60] }, // lykta: hvilke netter, hvor lenge, langs bakken, hvor langt ute
  DAY: [40, 820], // dagen i hver runde (s): fra 13:00 til litt ut i den gylne timen
  // Bjørnen: hvilke dager, fart (m/s), langs bakken (x: utenfor glasset mot nord er x = −verdens x), hvor langt ute. Den kommer bare én gang.
  BEAR: { chance: 0.5, speed: 0.9, from: 14, to: -50, z: [20, 30] },
  // Skiløperen: én mulig tur per slot (s) om dagen, så sjelden, så lenge, fra høyt oppe i lia (z) og ned mot glasset, på skrå (x).
  MEETING: { chance: 0.2, from: 1300, to: 1520 }, // andemøtet: hvilke netter, og når (ca. 02:40 til 05:00)
  SKIER: { slot: 240, chance: 0.4, life: 45, z: [150, 50], x: [-45, 5], across: 40 },
});

const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Natten klokka er i: { k (hvilken runde), u (sekunder inn i natten), left (sekunder igjen) }, eller null om det ikke er natt. */
export function nightOf(t) {
  const [a, b] = WONDERS.NIGHT;
  const phase = ((t % CYCLE) + CYCLE) % CYCLE;
  if (phase < a || phase > b) return null;
  return { k: Math.floor(t / CYCLE), u: phase - a, left: b - phase };
}

/** Nordlyset (0–1): bare de nettene frøet sier, aldri den første (k = 0), og bare når det er klart (ikke snøvær). */
export function auroraAt(t, clear = true) {
  const n = nightOf(t);
  const { chance, fade } = WONDERS.AURORA;
  if (!n || !clear || n.k < 1 || hash(n.k, 1) >= chance) return 0;
  const edge = Math.min(1, n.u / fade, n.left / fade);
  return edge * edge * (3 - 2 * edge) * (0.75 + 0.25 * Math.sin(t * 0.05 + n.k));
}

/**
 * Stjerneskuddet nå: { az (retning, 0 = nord, π/2 = øst), el (høyde), angle (retningen det faller i, på himmelen), p (0–1) }, eller null.
 * Bare om natten og når det er klart.
 */
export function meteorAt(t, clear = true) {
  if (!clear || !nightOf(t)) return null;
  const { slot, chance, life } = WONDERS.METEOR;
  const j = Math.floor(t / slot);
  if (hash(j, 3) >= chance) return null;
  const start = j * slot + hash(j, 4) * (slot - life);
  const p = (t - start) / life;
  if (p < 0 || p > 1) return null;
  const side = hash(j, 7) < 0.5 ? -1 : 1;
  return { az: -0.6 + hash(j, 5) * 2.5, el: 0.35 + hash(j, 6) * 0.4, angle: Math.PI / 2 + side * (1.9 + hash(j, 8) * 0.5), p };
}

/** Lykta på bakken: { x (langs glasset), z (ut fra glasset), p (0–1) }, eller null. Noen netter går noen over bakken med en lykt. */
export function lanternAt(t) {
  const n = nightOf(t);
  const { chance, life, from, to, z } = WONDERS.LANTERN;
  if (!n || hash(n.k, 2) >= chance) return null;
  const start = 120 + hash(n.k, 6) * 240;
  const p = (n.u - start) / life;
  if (p < 0 || p > 1) return null;
  const [a, b] = hash(n.k, 9) < 0.5 ? [from, to] : [to, from];
  return { x: a + (b - a) * p, z: z[0] + (z[1] - z[0]) * hash(n.k, 10), p };
}

/** Dagen klokka er i: { k (hvilken runde), u (sekunder inn i dagen), left }, eller null utenom dagen. */
export function dayOf(t) {
  const [a, b] = WONDERS.DAY;
  const phase = ((t % CYCLE) + CYCLE) % CYCLE;
  if (phase < a || phase > b) return null;
  return { k: Math.floor(t / CYCLE), u: phase - a, left: b - phase };
}

/**
 * Bjørnen: { x, z (langs og ut fra glasset mot nord), dir (1: mot økende x, −1: motsatt), walked (sekunder den har gått), p (0–1) }, eller
 * null. Noen dager rusler en bjørn over lia én gang, i jevn fart.
 */
export function bearAt(t) {
  const d = dayOf(t);
  const { chance, speed, from, to, z } = WONDERS.BEAR;
  if (!d || hash(d.k, 11) >= chance) return null;
  const life = Math.abs(to - from) / speed;
  const start = hash(d.k, 12) * Math.max(0, WONDERS.DAY[1] - WONDERS.DAY[0] - life);
  const walked = d.u - start;
  if (walked < 0 || walked > life) return null;
  const [a, b] = hash(d.k, 13) < 0.5 ? [from, to] : [to, from];
  return { x: a + (b - a) * (walked / life), z: z[0] + (z[1] - z[0]) * hash(d.k, 14), dir: Math.sign(b - a), walked, p: walked / life };
}

/**
 * Skiløperen: { x, z, dir (±1: hvilken vei den svinger bortover), on (0–1: kommer til syne og blir borte), p (0–1) }, eller null. Om dagen
 * kommer noen nå og da ned lia, på skrå, fra høyt oppe og nesten ned til glasset.
 */
export function skierAt(t) {
  const d = dayOf(t);
  const { slot, chance, life, z, x, across } = WONDERS.SKIER;
  if (!d) return null;
  const j = Math.floor(t / slot);
  if (hash(j, 21) >= chance) return null;
  const start = j * slot + hash(j, 22) * (slot - life);
  const p = (t - start) / life;
  if (p < 0 || p > 1) return null;
  const dir = hash(j, 23) < 0.5 ? -1 : 1;
  const x0 = x[0] + (x[1] - x[0]) * hash(j, 24);
  const on = Math.min(1, p * 8, (1 - p) * 8);
  return { x: x0 + dir * across * p, z: z[0] + (z[1] - z[0]) * p, dir, on, p };
}

/**
 * Det første tidspunktet fra og med from der test(t) er sann, i steg på step sekunder og høyst span sekunder fram, eller null. Til å hoppe
 * rett til noe sjeldent (feilsøkingen i Pool Day, view3d/pool-debug.js).
 */
export function findTime(from, test, { step = 1, span = CYCLE * 40 } = {}) {
  for (let t = from; t <= from + span; t += step) if (test(t)) return t;
  return null;
}

/**
 * Andemøtet: en sjelden natt (aldri den første) samler endene seg i en ring i det øvre bassenget, fra litt før tre om natten til morgenen
 * nesten er der (MEETING.FROM–TO, sekunder inn i runden; core/day-arc.js). Returnerer { p (0–1) } mens det varer, ellers null.
 */
export function meetingAt(t) {
  const { chance, from, to } = WONDERS.MEETING;
  const k = Math.floor(t / CYCLE), phase = ((t % CYCLE) + CYCLE) % CYCLE;
  if (k < 1 || hash(k, 31) >= chance || phase < from || phase > to) return null;
  return { p: (phase - from) / (to - from) };
}
