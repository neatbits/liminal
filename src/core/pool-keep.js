// Det Pool Day husker mellom besøkene (view3d/pool-keep.js; lagret i rekordene, loadRuns().poolDay): klokka, valgene på kontrollbordet,
// hvor mange ender som er ute, samlingen (core/pool-ducks.js), øyeblikkene man har funnet (core/pool-moments.js) og tellerne på tavla.
// readPoolDay retter opp det som mangler eller er ødelagt; poolDayLine er setningen når man går ut. Ren logikk.
import { COLLECTION, KINDS, kindById, kindOrder, untilNext } from './pool-ducks.js';
import { MOMENTS, momentById } from './pool-moments.js';
import { TIME_SPEEDS } from './day-arc.js';

/** Kontrollbordet (view3d/pool-controls.js): valgene som huskes, og det de begynner på første gang. */
export const DESK_START = Object.freeze({ waves: 0, jets: 0, flow: 2, hall: 0, pool: 0, snow: 0, time: 0, fire: 0 });
/** Tellerne: ender ned sklien, egne turer i sklien, soloppganger, sekunder i hallen, ganger man har sett bjørnen. */
export const COUNTERS = Object.freeze(['slid', 'rides', 'dawns', 'presence', 'bears']);

const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/**
 * Pool Day fra rekordene, rettet opp: { t, desk, seed, kinds, moments, counts, lastKind, visits }. sizes: hvor mange valg hver knapp på
 * bordet har ({ waves: 4, … }); seed: frøet til rekkefølgen sortene kommer i, når rekordene ikke har det (første besøk: tilfeldig,
 * view3d/pool-keep.js). Endene i bassengene er samlingen: and nr. i er sorten kinds[i] (core/pool-ducks.js kindFor).
 */
export function readPoolDay(raw, { sizes = {}, seed = 1 } = {}) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const desk = { ...DESK_START };
  for (const key of Object.keys(DESK_START)) {
    const v = r.desk?.[key];
    if (Number.isInteger(v) && v >= 0 && v < (sizes[key] ?? Infinity)) desk[key] = v;
  }
  if ((TIME_SPEEDS[desk.time]?.speed ?? 1) > 1) desk.time = DESK_START.time; // spolingen huskes ikke: klokka går som vanlig igjen
  const ids = (list, known) => [...new Set(Array.isArray(list) ? list.filter((id) => known(id)) : [])];
  const order = Number.isInteger(r.seed) && r.seed > 0 ? r.seed : seed;
  const saved = ids(r.kinds, kindById);
  const kinds = saved.length ? saved : kindOrder(order).slice(0, COLLECTION.START);
  const counts = Object.fromEntries(COUNTERS.map((k) => [k, count(r.counts?.[k])]));
  return {
    t: Number.isFinite(r.t) && r.t >= 0 ? r.t : 0,
    desk,
    seed: order,
    kinds,
    moments: ids(r.moments, momentById),
    counts,
    lastKind: Math.min(counts.presence, Number.isFinite(r.lastKind) && r.lastKind >= 0 ? r.lastKind : 0),
    visits: count(r.visits),
  };
}

/** Rekordene med Pool Day lagret. */
export function withPoolDay(runs = {}, record) {
  return { ...runs, poolDay: record };
}

/** Tallene på tavla: { next (sekunder til neste and, null når man har alle), slid, rides, dawns, hours, ducks: [har, av], moments: [har, av] }. */
export function boardRows(rec) {
  return {
    next: rec.kinds.length < KINDS.length ? untilNext(rec.counts.presence, rec.lastKind) : null,
    slid: rec.counts.slid,
    rides: rec.counts.rides,
    dawns: rec.counts.dawns,
    hours: rec.counts.presence / 3600,
    ducks: [rec.kinds.length, KINDS.length],
    moments: [rec.moments.length, MOMENTS.length],
  };
}

const MIN_VISIT = 20; // s: en rask titt får ingen setning

/**
 * Setningen når man går ut, og en linje med tall – eller null etter en rask titt. visit: det som skjedde denne gangen ({ seconds, slid,
 * rides, dawns, kinds: [nye sorter], moments: [nye øyeblikk], night: om man var der da det ble natt }); rec: det som huskes etterpå.
 */
export function poolDayLine(visit, rec) {
  if (!visit || visit.seconds < MIN_VISIT) return null;
  const kinds = visit.kinds.map(kindById).filter(Boolean);
  const moment = visit.moments.map(momentById).find(Boolean);
  const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
  const line = visit.bears > 0 ? 'A bear walked past. You saw it.'
    : kinds.some((k) => k.rare) ? 'The golden duck is yours now.'
    : kinds.length > 1 ? `You went home with ${kinds.length} new ducks.`
    : kinds.length ? `You went home with a new duck: ${kinds[0].label}.`
    : visit.dawns > 0 ? 'You stayed until the sun came up.'
    : moment ? `${moment.label}. You will remember that one.`
    : visit.night ? 'You stayed until the stars came out.'
    : visit.rides >= 2 ? `You went down the slide ${times(visit.rides)}.`
    : visit.slid >= 10 ? `${visit.slid} ducks went down the slide while you were here.`
    : 'The ducks will keep going.';
  const minutes = Math.max(1, Math.round(visit.seconds / 60));
  const time = minutes >= 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes} min`;
  const rows = boardRows(rec);
  const facts = `⏱ ${time} · 🦆 ${rows.ducks[0]} of ${rows.ducks[1]} ducks · ✦ ${rows.moments[0]} of ${rows.moments[1]} moments`;
  return { mode: 'poolday', line, facts };
}
