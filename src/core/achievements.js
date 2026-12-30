// Prestasjonene (Noclip er hovedspillet): hva de er, når de er tjent, og hvordan de lagres i loadRuns() – `achievements`
// ({ id: dato }) og `facts` (det rekordene ellers ikke husker: variantene man har sett, hvor dypt man kom tilbake fra, hvor
// langt man kom uten lommelykt). Id-ene er som Steam vil ha dem (STORE_NAMES), så de kan kobles til Steam senere. secret:
// skjult til den er tjent (avslører historien). Ren logikk.

import { readPoolDay } from './pool-keep.js';
import { KINDS } from './pool-ducks.js';
import { MOMENTS } from './pool-moments.js';
import { HIDDEN } from './pool-hidden.js';
import { SURVEYOR_TAPES } from '../gen/surveyor-tapes.js';
import { CITY_ARCHIVE } from '../gen/city-archive.js';
import { PHOTO_FINDS } from '../gen/photo-finds.js';

const POOL_VARIANTS =['classic', 'pastel', 'night', 'grotto', 'cathedral', 'deep']; // gen/variants.js (Poolrooms)

export const ACHIEVEMENTS = [
  { id: 'NOCLIPPED', label: 'You noclipped', hint: 'Lean through the wall in the storeroom.', test: (s) => s.depth >= 1 },
  { id: 'FIRST_LETTER', label: 'The first letter', hint: "Take down Ellis's first letter.", test: (s) => s.letters >= 1 },
  { id: 'TEN_LETTERS', label: 'Ten letters', hint: 'Find ten letters.', test: (s) => s.letters >= 10 },
  { id: 'FIFTY_LETTERS', label: 'Halfway, or hardly started', hint: 'Find fifty letters.', test: (s) => s.letters >= 50 },
  { id: 'ALL_LETTERS', label: 'All hundred', hint: 'Find every letter.', secret: true, test: (s) => s.letters >= 100 },
  { id: 'ELLIS_SAYS_HELLO', label: 'Ellis says hello', hint: 'Carry the letters out.', secret: true, test: (s) => s.finished >= 1 },
  { id: 'LEVEL_10', label: 'Further in', hint: 'Reach level 10.', test: (s) => s.depth >= 10 },
  { id: 'LEVEL_25', label: 'Deep in', hint: 'Reach level 25.', test: (s) => s.depth >= 25 },
  { id: 'LEVEL_50', label: 'The deep levels', hint: 'Reach level 50.', test: (s) => s.depth >= 50 },
  { id: 'ONE_KM', label: 'A long walk', hint: 'Get a kilometre in, in one walk.', test: (s) => s.distance >= 1000 },
  { id: 'BACK_TO_STORE', label: 'Saturday, still', hint: 'Walk back to the store from level 10 or deeper.', test: (s) => s.returnedFrom >= 10 },
  { id: 'IN_THE_DARK', label: 'In the dark', hint: 'Reach level 10 without the flashlight.', test: (s) => s.dark >= 10 },
  { id: 'TILED_CATHEDRAL', label: 'The Tiled Cathedral', hint: 'Find the cathedral of tiles.', test: (s) => s.seen.has('pool:cathedral') },
  { id: 'EVERY_POOL', label: 'Every pool', hint: 'See every kind of Poolrooms.', test: (s) => POOL_VARIANTS.every((v) => s.seen.has(`pool:${v}`)) },
  { id: 'PEACHES', label: 'Leave the tin', hint: 'Find the tin of peaches.', secret: true, test: (s) => s.picked.has(30) },
  { id: 'IT_LOOKS_TIRED', label: 'It looks tired', hint: 'Find the tall one by the door.', secret: true, test: (s) => s.depth >= 100 }, // ved døren på nivå 100
  { id: 'IT_ONLY_ARRIVES', label: 'It only arrives', hint: 'Look away from the tall one.', secret: true, test: (s) => s.vanished >= 1 }, // view3d/tall-one.js
  { id: 'ANSWERED', label: "Somebody's calling", hint: 'Answer a ringing phone.', test: (s) => s.answered >= 1 }, // view3d/noclip-things.js
  { id: 'SPARE_KEY', label: 'The spare key', hint: 'Find a key and open the door it fits.', test: (s) => s.unlocked >= 1 },
  { id: 'SUBWAY_SEEN', label: 'Last train', hint: 'Step onto a subway platform.', test: (s) => s.themes.has('subway') },
  { id: 'CINEMA_SEEN', label: 'Late show', hint: 'Find the empty cinema.', test: (s) => s.themes.has('cinema') },
  { id: 'CONSERVATORY_SEEN', label: 'Under glass', hint: 'Step into the conservatory.', test: (s) => s.themes.has('conservatory') },
  { id: 'BROADCAST_READ', label: 'Please stand by', hint: 'Read a strange television broadcast.', test: (s) => s.broadcast >= 1 },
  { id: 'PROP_TRIED', label: 'Quarter eater', hint: 'Try a machine or object along the way.', test: (s) => s.propUsed >= 1 },
  { id: 'ROOM_SHIFTED', label: 'Changed its mind', hint: 'Have a room rearrange itself behind your back.', test: (s) => s.shifted >= 1 },
  { id: 'SURVEYOR_FIRST', label: 'Field notes', hint: 'Find a hidden Surveyor tape.', test: (s) => s.tapes.size >= 1 },
  { id: 'SURVEYOR_ALL', label: 'Every frequency', hint: 'Find all twelve Surveyor tapes.', test: (s) => s.tapes.size >= SURVEYOR_TAPES.length },
  // Pool Day (core/pool-keep.js): det man ser når man blir værende.
  { id: 'POOL_FIRST_LIGHT', label: 'First light', hint: 'Stay at the pool until the sun comes up.', test: (s) => s.pool.counts.dawns >= 1 },
  { id: 'POOL_THOUSAND', label: 'A thousand ducks', hint: 'Watch a thousand ducks go down the slide.', test: (s) => s.pool.counts.slid >= 1000 },
  { id: 'POOL_GOLDEN', label: 'Shiny', hint: 'Find the golden duck.', test: (s) => s.pool.kinds.includes('golden') },
  { id: 'POOL_FLOCK', label: 'The whole flock', hint: 'Collect every kind of duck.', test: (s) => KINDS.every((k) => s.pool.kinds.includes(k.id)) },
  { id: 'POOL_MOMENTS', label: 'Just right', hint: 'Find every moment at the pool.', test: (s) => MOMENTS.every((m) => s.pool.moments.includes(m.id)) },
  { id: 'POOL_BEAR', label: 'A visitor', hint: 'Watch the hillside on a quiet afternoon.', test: (s) => s.pool.counts.bears >= 1 },
  { id: 'POOL_MEETING', label: 'Three in the morning', hint: 'Stay up very late at the pool.', test: (s) => s.pool.counts.meetings >= 1 },
  { id: 'POOL_RACE', label: 'Lucky guess', hint: 'Pick the winner of a duck race.', test: (s) => s.pool.counts.raceWins >= 1 },
  { id: 'POOL_HIDDEN', label: 'Hide and seek', hint: 'Find every duck hidden in the pool hall.', test: (s) => s.pool.hidden.length >= HIDDEN.length },
  // De øvrige spillmodusene (Night Shift, Spot the wrong, The Descent, Endless / Lights Out).
  { id: 'SHIFT_FIRST', label: 'Six in the morning', hint: 'Survive your first night on Night Shift.', test: (s) => s.shift.won >= 1 },
  { id: 'SHIFT_ALL', label: 'Full week', hint: 'Survive all seven nights on Night Shift.', test: (s) => s.shift.cleared >= 7 },
  { id: 'SPOT_ESCAPE', label: 'Good eye', hint: 'Escape Spot the wrong.', test: (s) => s.spot.wins >= 1 },
  { id: 'SPOT_FAST', label: 'Nothing gets past you', hint: 'Escape Spot the wrong in under three minutes.', test: (s) => s.spot.bestTime > 0 && s.spot.bestTime <= 180 },
  { id: 'DESCENT_DEEP', label: 'Into the dark', hint: 'Reach level 5 in The Descent.', test: (s) => s.descentDepth >= 5 },
  { id: 'DESCENT_ABYSS', label: 'No way back up', hint: 'Reach level 10 in The Descent.', test: (s) => s.descentDepth >= 10 },
  { id: 'ENDLESS_LIGHTS', label: 'Power restored', hint: 'Restore power to a level in Lights Out.', test: (s) => s.lightsCleared >= 1 },
  // LIMEN (core/limen/): det brutale brettspillet mot den tomme stolen.
  { id: 'LIMEN_VICTORY', label: 'Across the Threshold', hint: 'Defeat the empty chair at LIMEN.', test: (s) => s.limenWins >= 1 },
  { id: 'LIMEN_CHECKMATE', label: 'No Escape', hint: 'Checkmate the empty chair at LIMEN.', secret: true, test: (s) => s.limenMates >= 1 },
  // Byens arkiv (gen/city-archive.js) og feltfotografi-tavlen i Home & Home (gen/photo-finds.js).
  { id: 'CITY_ARCHIVE_FIRST', label: 'Sector 0', hint: 'Recover a record from the Municipal Archive of the concrete city.', test: (s) => s.cityArchive.size >= 1 },
  { id: 'CITY_ARCHIVE_ALL', label: 'The Architect’s Lens', hint: 'Recover all twelve records of Meridian Prototype IV.', test: (s) => s.cityArchive.size >= CITY_ARCHIVE.length },
  { id: 'PHOTO_BOARD_FIRST', label: 'Proof of Visit', hint: 'Pin a field photograph to the corkboard in Home & Home.', test: (s) => s.photoFinds.size >= 1 },
  { id: 'PHOTO_BOARD_ALL', label: 'Complete Contact Sheet', hint: 'Pin all eight field photographs to the corkboard in Home & Home.', test: (s) => s.photoFinds.size >= PHOTO_FINDS.length },
];

/** Tallene prestasjonene ser på, fra rekordene (loadRuns()) og turen man er på (live: { depth, distance }, lagres først når den slutter). */
export function achievementStats(runs = {}, live = {}) {
  const noclip = runs.noclip ?? {};
  const facts = runs.facts ?? {};
  const letters = Array.isArray(noclip.letters) ? noclip.letters : [];
  return {
    letters: letters.length,
    picked: new Set(letters),
    finished: noclip.finished ?? 0,
    depth: Math.max(noclip.bestDepth ?? 0, live.depth ?? 0),
    distance: Math.max(noclip.bestDistance ?? 0, live.distance ?? 0),
    returnedFrom: facts.returnedFrom ?? 0,
    dark: facts.dark ?? 0,
    seen: new Set(facts.seen ?? []),
    themes: new Set((facts.seen ?? []).map((x) => x.split(':')[0])),
    tapes: new Set(facts.tapes ?? []),
    cityArchive: new Set(facts.cityArchive ?? []),
    photoFinds: new Set(facts.photoFinds ?? []),
    answered: facts.answered ?? 0,
    unlocked: facts.unlocked ?? 0,
    vanished: facts.vanished ?? 0,
    broadcast: facts.broadcast ?? 0,
    propUsed: facts.propUsed ?? 0,
    shifted: facts.shifted ?? 0,
    lightsCleared: facts.lightsCleared ?? 0,
    limenWins: facts.limenWins ?? 0,
    limenMates: facts.limenMates ?? 0,
    shift: { won: runs.shift?.won ?? 0, cleared: runs.shift?.cleared ?? 0 },
    spot: { wins: runs.spot?.wins ?? 0, bestTime: runs.spot?.bestTime ?? 0 },
    descentDepth: Math.max(runs.descent?.bestDepth ?? 0, live.descentDepth ?? 0),
    pool: readPoolDay(runs.poolDay),
  };
}

/** Prestasjonene som er tjent etter rekordene (og turen man er på), men ikke lagret ennå (i katalogens rekkefølge). */
export function newAchievements(runs = {}, live = {}) {
  const have = runs.achievements ?? {};
  const stats = achievementStats(runs, live);
  return ACHIEVEMENTS.filter((a) => !have[a.id] && a.test(stats));
}

/** Rekordene med prestasjonene lagret (date: når, ISO-dato). */
export function withAchievements(runs = {}, ids, date = new Date().toISOString().slice(0, 10)) {
  return { ...runs, achievements: { ...(runs.achievements ?? {}), ...Object.fromEntries(ids.map((id) => [id, date])) } };
}

/**
 * Rekordene med et nytt faktum: seen (en variant man har kommet til, «tema:variant»), returnedFrom (dypeste nivå man har gått
 * tilbake til butikken fra) og dark (dypeste nivå uten å ha slått på lommelykten på turen). Tall beholder det største. answered,
 * unlocked og vanished (telefoner besvart, låste dører åpnet, den høye borte) telles opp.
 */
export function withFact(runs = {}, { seen, returnedFrom, dark, answered, unlocked, vanished, broadcast, propUsed, shifted, tape, cityArchive, photoFind, lightsCleared, limenWins, limenMates } = {}) {
  const facts = { ...(runs.facts ?? {}) };
  if (seen && !(facts.seen ?? []).includes(seen)) facts.seen = [...(facts.seen ?? []), seen];
  if (tape && !(facts.tapes ?? []).includes(tape)) facts.tapes = [...(facts.tapes ?? []), tape];
  if (cityArchive && !(facts.cityArchive ?? []).includes(cityArchive)) facts.cityArchive = [...(facts.cityArchive ?? []), cityArchive];
  if (photoFind && !(facts.photoFinds ?? []).includes(photoFind)) facts.photoFinds = [...(facts.photoFinds ?? []), photoFind];
  if (returnedFrom) facts.returnedFrom = Math.max(facts.returnedFrom ?? 0, returnedFrom);
  if (dark) facts.dark = Math.max(facts.dark ?? 0, dark);
  for (const [k, n] of Object.entries({ answered, unlocked, vanished, broadcast, propUsed, shifted, lightsCleared, limenWins, limenMates })) if (n) facts[k] = (facts[k] ?? 0) + n;
  return { ...runs, facts };
}
