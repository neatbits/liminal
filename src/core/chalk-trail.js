// Krittsporet i Noclip (view3d/noclip-chalk.js): det man tegner (R, view3d/chalk-marks.js) lagres per nivå og veggflate, og neste tur
// henger det der igjen, bleknet – de hundre nivåene er de samme hver gang, så man møter sitt eget spor fra før, slik Ellis møter
// Surveyorens merker (brev 60: «I've started leaving marks of my own»). Og av og til har noen svart under en gammel tegning: Surveyoren
// med rødt kritt, eller den runde, forsiktige håndskriften med blyant (som svarene på brevene, gen/letter-replies.js). Ren logikk.

export const TRAIL = {
  CM: 100, // punktene lagres i hele centimeter
  LEVEL_POINTS: 1500, // høyst så mange punkter per nivå (de eldste strøkene går først)
  TOTAL_POINTS: 15000, // og til sammen (de eldste turene går først)
  FADE: 0.45, // dekningen på strøk fra tidligere turer
  REPLY: 0.35, // sjansen for et svar på et nivå med gamle tegninger (fast for turen)
};

export const REPLIES = {
  surveyor: ['I SAW THIS.', 'KEEP GOING.', 'NOT THIS WAY.', 'GOOD. LEAVE MORE.', 'I WAS HERE TOO.'],
  round: ['Thank you.', 'I followed this.', 'Me too.', 'Was this you?', 'I added mine.'],
};

/** Et tomt spor: run = turen nå, has = krittbiten er tatt (i lageret, gen/noclip.js), levels: nivå → strøk. */
export const emptyTrail = () => ({ run: 0, has: false, levels: {} });

/** Sporet fra lagringen, eller et tomt når det mangler eller er ødelagt. */
export function readTrail(data) {
  if (!data || typeof data !== 'object' || typeof data.levels !== 'object' || !data.levels) return emptyTrail();
  const levels = {};
  for (const [depth, list] of Object.entries(data.levels)) {
    if (!Array.isArray(list)) continue;
    const ok = list.filter((s) => s && typeof s.key === 'string' && Number.isFinite(s.run) && Array.isArray(s.pts) && s.pts.length >= 2 && s.pts.every(Number.isFinite));
    if (ok.length) levels[depth] = ok;
  }
  return { run: Number.isFinite(data.run) ? data.run : 0, has: data.has === true, levels };
}

/** En ny tur (run: et nytt nummer) begynner uten kritt; en tur man fortsetter, beholder både nummeret og krittet. */
export function startRun(trail, run, resume = false) {
  return resume ? trail : { ...trail, run, has: false };
}

const pointsIn = (list) => list.reduce((n, s) => n + s.pts.length / 2, 0);

/**
 * Sporet med et nytt strøk på nivå `depth`: { key (tavlen, world/chalk-marks.js chalkBoard), pts: [u, v, u, v, …] i meter }.
 * Holdes under taket per nivå og til sammen.
 */
export function addStroke(trail, depth, { key, pts }) {
  const q = pts.map((n) => Math.round(n * TRAIL.CM));
  const level = [...(trail.levels[depth] ?? []), { run: trail.run, key, pts: q }];
  while (level.length > 1 && pointsIn(level) > TRAIL.LEVEL_POINTS) level.shift();
  const levels = { ...trail.levels, [depth]: level };
  // Til sammen: det eldste strøket (laveste tur) av alle går først.
  let total = Object.values(levels).reduce((n, l) => n + pointsIn(l), 0);
  while (total > TRAIL.TOTAL_POINTS) {
    const [d, k] = Object.entries(levels).flatMap(([d2, l]) => l.map((s, k2) => [d2, k2, s.run])).sort((a, b) => a[2] - b[2])[0];
    total -= levels[d][k].pts.length / 2;
    levels[d] = levels[d].filter((_, k2) => k2 !== k);
    if (!levels[d].length) delete levels[d];
  }
  return { ...trail, levels };
}

/** Strøkene på nivået: { key, pts (meter), old (fra en tidligere tur) }. */
export function strokesFor(trail, depth) {
  return (trail.levels[depth] ?? []).map((s) => ({ key: s.key, pts: s.pts.map((n) => n / TRAIL.CM), old: s.run !== trail.run }));
}

const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Svaret på nivået, om det er et: under (eller over) den eldste tegningen fra en tidligere tur – { key, u, v, text, hand }, eller null.
 * Fast for turen og nivået (samme svar om man fortsetter turen).
 */
export function replyFor(trail, depth) {
  const old = strokesFor(trail, depth).filter((s) => s.old);
  if (!old.length || hash(Number(depth), trail.run) >= TRAIL.REPLY) return null;
  const s = old[0];
  const us = s.pts.filter((_, i) => i % 2 === 0);
  const vs = s.pts.filter((_, i) => i % 2 === 1);
  const u = Math.min(0.8, Math.max(0.2, (Math.min(...us) + Math.max(...us)) / 2));
  const low = Math.min(...vs);
  const v = low > 0.55 ? low - 0.14 : Math.max(...vs) + 0.14; // under tegningen, ellers over
  const r = hash(trail.run, Number(depth) + 7);
  const hand = r < 0.5 ? 'surveyor' : 'round';
  const list = REPLIES[hand];
  return { key: s.key, u, v, text: list[Math.floor(hash(Number(depth) + 3, trail.run) * list.length)], hand };
}
