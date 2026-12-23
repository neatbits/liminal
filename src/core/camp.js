// Leiren i Noclip: campingsettet man tar med fra butikken, trøttheten som kommer etter en stund, og lyset fra campinglykta (når den er
// tent, er lampene i rommet slukket: den er det eneste lyset). Ren logikk:
// view3d/noclip-camp.js styrer det i gåmodus, gen/camp-site.js finner plassen og legger leiren inn i nivået.

export const CAMP = Object.freeze({
  TIRED: 20 * 60, // s man har gått før man er trøtt
  HEAVY: 0.8, // av TIRED: de første tegnene (et langsomt blunk av og til)
  WORN: 1.3, // av TIRED: helt utslitt (lengre blunk, saktere)
  KIT: 'campkit', // sekken (core/object-catalog-camp.js)
  FIRE: 2, // blinkekanalen lykta bakes i (world/lighting.js, farget av world/fire-tint.js)
  DIM: 3, // kanalen lampene i rommet rundt lykta bakes i, så de kan slukkes
  LOW: 0, // så mye lampene i rommet lyser når lykta er tent: ingenting
  REACH: 2.4, // m: så nær må det man bruker være
  ROUGH: 8 * 60, // s til man er trøtt igjen etter en natt på gulvet (uten leiren)
});

export const SKY_CYCLE = Object.freeze(['day', 'golden', 'dusk', 'night']);

/** Neste tid på døgnet etter en natt i leiren: day → golden → dusk → night → day. */
export function nextSky(current) {
  const i = SKY_CYCLE.indexOf(current);
  return SKY_CYCLE[(i < 0 ? 0 : i + 1) % SKY_CYCLE.length];
}

/** Hvor lenge man har vært våken når man våkner: 0 etter en natt i leiren, nær trøtt igjen etter en natt på gulvet. */
export const wokeAwake = (rough) => (rough ? CAMP.TIRED - CAMP.ROUGH : 0);

/**
 * Hvor trøtt man er etter `awake` sekunder: { k (0…), stage, speed (ganges med farten), blink: [min, max] s mellom blunkene eller
 * null, shut (s øynene er lukket) }. fresh → heavy (de første tegnene) → tired (hintet om å slå leir) → worn.
 */
export function fatigue(awake) {
  const k = Math.max(0, awake) / CAMP.TIRED;
  if (k < CAMP.HEAVY) return { k, stage: 'fresh', speed: 1, blink: null, shut: 0 };
  if (k < 1) return { k, stage: 'heavy', speed: 1, blink: [40, 70], shut: 0.35 };
  if (k < CAMP.WORN) return { k, stage: 'tired', speed: 0.9, blink: [16, 28], shut: 0.55 };
  return { k, stage: 'worn', speed: 0.8, blink: [7, 13], shut: 0.9 };
}

/**
 * Det som lagres med turen (runs.noclip.camp): has (sekken er tatt), awake (s siden man sov) og site: leiren som står ute, { zone, x, z,
 * rot } (området og ruten bålet står i, og retningen leiren vender), eller null når man bærer den. Ødelagt eller manglende: en ny tur.
 */
export function readCamp(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const awake = Number.isFinite(r.awake) && r.awake > 0 ? Math.min(r.awake, CAMP.TIRED * 3) : 0;
  const s = r.site;
  const ok = s && [s.zone, s.x, s.z, s.rot].every(Number.isInteger) && s.zone >= 0 && s.rot >= 0 && s.rot < 4;
  const out = { has: r.has === true, awake, site: ok ? { zone: s.zone, x: s.x, z: s.z, rot: s.rot } : null };
  if (SKY_CYCLE.includes(r.sky)) out.sky = r.sky;
  if (Number.isFinite(r.clockMs) && r.clockMs > 0) out.clockMs = r.clockMs;
  return out;
}

/** En ny tur fra butikken: sekken ligger der igjen, og man er uthvilt. */
export const freshCamp = () => ({ has: false, awake: 0, site: null });

/**
 * Blinkeverdiene i en verden med leir: lampene i rommet (CAMP.DIM) og lykta (CAMP.FIRE) styres av leiren, resten som ellers.
 * lamps og fire: 0…1 nå.
 */
export function campFlicker(values, { lamps, fire }) {
  const out = [values[0], values[1], values[2], values[3]];
  out[CAMP.DIM] = lamps;
  out[CAMP.FIRE] = fire;
  return out;
}

/** Gasslykta (0…1 rundt amount): nesten jevn, med et svakt, raskt dirr i glødenettet, uten tilfeldige tall. */
export function lanternFlicker(t, amount) {
  const hum = Math.sin(t * 17.3) * Math.sin(t * 5.1 + 0.7) * 0.025 + Math.sin(t * 0.9 + 1.1) * 0.015;
  return Math.max(0, amount * (0.97 + hum));
}

/** Neste blunk om så mange sekunder (rand: 0…1), eller Infinity når man ikke er trøtt nok. */
export function nextBlink(state, rand) {
  if (!state.blink) return Infinity;
  const [lo, hi] = state.blink;
  return lo + (hi - lo) * rand;
}
