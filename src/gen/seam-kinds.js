// Gangene mellom områdene i Noclip (gen/zones.js): 39 ulike overganger fra ett nivå til det neste. Begge områdene har den samme
// gangen ved kanten (de ligger oppå hverandre), så typen bestemmes av overgangen – nr. t går fra nivå t til t + 1 – og begge sider
// bygger den likt. De første er alltid den vanlige (brev 7: «a corridor that is always exactly the same. Three wide, eight long, two
// lights»); deretter varierer overgangene rikt etter både rundgang og hvilket biom som venter på neste nivå. Ti overganger har en
// scene på fast plass (PIECE_AT: heisen, toget, svingdøra …), og trappene er rulletrapper eller trapperom (gen/seam-pieces.js).
// Ren data og logikk.
import { FINISH } from '../core/finishes.js';
import { getTheme } from '../core/themes.js';
import { NOCLIP_LEVELS } from './noclip-levels.js';
import { isOverlook } from './noclip-overlooks.js';
import { isCityLevel } from './city-levels.js';

/** rows: bredde (2–3, så lappen nås fra midt i gangen), ceil: takhøyde i dm, lamps: kolonnene med lys (0–7 fra vest). */
export const SEAM_KINDS = {
  classic: { rows: 3, ceil: 26, lamps: [2, 5] },
  doorway: { rows: 3, ceil: 26, lamps: [1, 6], doorway: true },
  narrow: { rows: 2, ceil: 23, lamps: [4] },
  tall: { rows: 3, ceil: 42, lamps: [2, 5] },
  arch: { rows: 3, ceil: 30, lamps: [1, 6], doorway: true, arch: true },
  low: { rows: 3, ceil: 22, lamps: [4] },
  flicker: { rows: 3, ceil: 26, lamps: [2, 5], flicker: true, from: 13 },
  dark: { rows: 3, ceil: 26, lamps: [], from: 13 },
  door: { rows: 3, ceil: 26, lamps: [1, 6], doorway: true, door: true },
  crawl: { rows: 3, ceil: 26, lamps: [0, 6], crawl: true, from: 15 },
  wade: { rows: 3, ceil: 26, lamps: [2, 5], wade: 4 },
  strip: { rows: 3, ceil: 26, lamps: [], strip: true, from: 13 },
  emergency: { rows: 3, ceil: 24, lamps: [], strip: true, led: 8, from: 13 },
  shaft: { rows: 2, ceil: 48, lamps: [4] },
  panel: { rows: 3, ceil: 28, lamps: [], panel: true },
  shutter: { rows: 3, ceil: 24, lamps: [1, 6], crawl: true, strip: true, led: 3, from: 14 },
  flooded: { rows: 3, ceil: 23, lamps: [5], wade: 7, strip: true, led: 2, flicker: true, from: 13 },
  service: { rows: 2, ceil: 21, lamps: [1], doorway: true, door: true, flicker: true, from: 13 },

  // --- 20 nye overgangstyper ---
  // Geometri & romform:
  chicane: { rows: 3, ceil: 26, lamps: [2, 4], chicane: true }, // blindt S-hjørne før døren
  airlock: { rows: 3, ceil: 26, lamps: [], airlock: true, door: true, finish: FINISH.TILES, panel: true, panelType: 1 }, // dobbel dørsluse med hvite fliser
  canal: { rows: 3, ceil: 32, lamps: [2, 5], canal: 6, finish: FINISH.TILES, strip: true, led: 2, ledSouth: 2 }, // vannkanaler langs veggene + tørr gangbro i midten
  colonnade: { rows: 3, ceil: 42, lamps: [2, 5], arch: true, pillars: true }, // høy buegang med søylepar på begge sider
  funnel: { rows: 3, ceil: 26, lamps: [1, 6], ceilProfile: [44, 35, 27, 22, 22, 27, 35, 44] }, // taket synker trinnvis inn mot skjøten og åpner seg igjen
  vault: { rows: 3, ceil: 30, lamps: [], arch: true, panel: true, panelType: 2, ceilProfile: [22, 26, 46, 52, 52, 46, 26, 22] }, // lav inngang inn i et 5,2 m høyt varmt hvelv

  // Lys & fargestemning:
  neon: { rows: 3, ceil: 28, lamps: [], finish: FINISH.ARCADE, strip: true, led: 1, ledSouth: 2 }, // rosa + turkis to-siders neon (Arcade/Mall)
  velvet: { rows: 3, ceil: 34, lamps: [1], arch: true, strip: true, led: 8, ledSouth: 8 }, // rød kino-/teaterfoajé
  cathedral: { rows: 3, ceil: 54, lamps: [], arch: true, panel: true, panelType: 2, strip: true, led: 7, ledSouth: 7 }, // 5,4 m høyt gullbelyst katedralhvelv
  blacklight: { rows: 3, ceil: 25, lamps: [5], flicker: true, strip: true, led: 5, ledSouth: 5, from: 13 }, // lilla UV-gang
  amber: { rows: 2, ceil: 29, lamps: [], arch: true, strip: true, led: 3, ledSouth: 3 }, // smal ravfarget undergang (Subway/Parking)
  strobe: { rows: 3, ceil: 25, lamps: [1, 4, 6], flicker: true, finish: FINISH.TILES, strip: true, led: 8, from: 13 }, // flimrende karantenegang med rød varselstripe

  // Materialkontraster:
  tiled: { rows: 3, ceil: 27, lamps: [], door: true, finish: FINISH.TILES, panel: true, panelType: 1 }, // steril hvit flissluse
  garden: { rows: 3, ceil: 34, lamps: [2, 5], arch: true, finish: FINISH.LAWN }, // gresskledd buegang (Conservatory/Meadow)
  court: { rows: 3, ceil: 34, lamps: [2, 5], finish: FINISH.COURT }, // blank parkett-idrettsgang (School)
  cafe: { rows: 3, ceil: 25, lamps: [], arch: true, finish: FINISH.CAFE, panel: true, panelType: 2 }, // lun retro kafépassasje
  tech: { rows: 2, ceil: 23, lamps: [], door: true, finish: FINISH.ELECTRONICS, strip: true, led: 4, ledSouth: 4 }, // kjølig blå server-/elektronikksluse

  // Dyp liminal:
  sluice: { rows: 3, ceil: 22, lamps: [], wade: 5, panel: true, panelType: 3, strip: true, led: 4, from: 13 }, // lav våt kulvert med gulnet taklys og blå stripe
  duct: { rows: 3, ceil: 22, lamps: [], crawl: true, finish: FINISH.ELECTRONICS, strip: true, led: 6, from: 15 }, // mørk ventilasjonskanal (C) med svak grønn LED
  alcove: { rows: 2, ceil: 38, lamps: [5], door: true, finish: FINISH.RETAIL, strip: true, led: 7, ledSouth: 7 }, // smal, høy varmhvit nisje med lukket dør

  // --- Overgangene med en scene (gen/seam-pieces.js), hver på sin faste plass (PIECE_AT). open: ingen døråpning ved skjøten. ---
  lift: { rows: 3, ceil: 24, lamps: [1, 7], piece: 'lift' }, // en heiskabin over skjøten: dørene går igjen, den surrer, og åpner seg
  strips: { rows: 3, ceil: 26, lamps: [1], piece: 'strips' }, // plaststrimler i døra inn til et kjølerom
  train: { rows: 3, ceil: 30, lamps: [], open: true, piece: 'train' }, // gjennom en parkert T-banevogn (modellen er 2,94 m høy)
  revolving: { rows: 3, ceil: 28, lamps: [1, 6], open: true, piece: 'revolving' }, // en svingdør av glass midt på skjøten
  checkout: { rows: 3, ceil: 28, lamps: [2, 5], open: true, piece: 'checkout' }, // forbi en kasse med rullebånd
  security: { rows: 3, ceil: 28, lamps: [1, 6], open: true, piece: 'security' }, // gjennom en metalldetektor
  photobooth: { rows: 3, ceil: 26, lamps: [1, 6], piece: 'photobooth' }, // inn og ut av en fotoautomat
  stage: { rows: 3, ceil: 34, lamps: [1, 6], open: true, piece: 'stage' }, // lampen på scenen er spotlyset // bak et sceneteppe og ut på en scene
  garage: { rows: 3, ceil: 26, lamps: [1, 6], open: true, piece: 'garage' }, // under en halvåpen rulleport (C)
  mirrors: { rows: 3, ceil: 26, lamps: [2, 5], open: true, piece: 'mirrors' }, // speil på begge sider, og ett som ikke viser deg
};

/** Overgangene med en scene: nr. t (fra nivå t til t + 1) → typen. Utenfor trappene, ikke ved landskapet (seam-pieces.test.js). */
export const PIECE_AT = { 9: 'train', 24: 'security', 27: 'stage', 34: 'strips', 40: 'mirrors', 44: 'revolving', 47: 'photobooth', 50: 'checkout', 56: 'lift', 63: 'garage' };
/** Trappene som er rulletrapper (første overgang i LIFT_RUNS); de andre er trapperom med etasjeskilt som teller feil. */
export const ESCALATOR_RUNS = [30, 86];

/** Fargene på LED-stripene (core/leds.js LED_COLORS: rød, teal, lilla, amber, blå) og panelene (core/panels.js: hvit, svak), etter tur. */
export const STRIP_COLORS = [8, 2, 5, 3, 4];
export const PANEL_TYPES = [1, 3];

/**
 * Trapper: noen overganger går opp eller ned (LIFT, tre trinn à STAIR_RISE), så man over en rekke nivåer klatrer
 * oppover og senere går ned igjen. Hvert nivå er fortsatt én flat etasje (ikke tyngre å tegne); trappen står i gangen på den
 * nederste siden av skjøten. [første overgang, antall, retning].
 */
export const LIFT = 1.8;
export const LIFT_STEPS = 3; // trinn (ruter) i trappen: den ytterste ruten mot skjøten er flat, der lappen henger (gen/letters.js)
export const LIFT_RUNS = [[13, 3, 1], [22, 2, -1], [30, 4, 1], [41, 3, -1], [52, 3, 1], [60, 2, -1], [67, 4, 1], [78, 3, -1], [86, 3, -1], [93, 2, 1]];
SEAM_KINDS.stairs = { rows: 3, ceil: 26, lamps: [1, 6] }; // trappen opp eller ned (lift), med tak over den høyeste delen

/** Retningen på overgang nr. t: 1 = opp en etasje, −1 = ned, 0 = flatt. */
export function seamLift(t) {
  const run = LIFT_RUNS.find(([first, n]) => t >= first && t < first + n);
  return run ? run[2] : 0;
}

/** Overgangene før denne er alltid den vanlige. */
export const SAME_UNTIL = 8;

// Nøytrale arkitektoniske overgangstyper (bruker vegger/gulv fra rommene selv og passer overalt).
const NEUTRAL = [
  'doorway', 'chicane', 'panel', 'colonnade', 'flicker', 'funnel', 'door', 'arch', 'vault',
  'emergency', 'shutter', 'service', 'crawl', 'dark', 'shaft', 'narrow', 'tall', 'strip', 'low',
];

/** Sterkt tematiske overganger: brukes kun når enten nivået før (t) eller etter (t + 1) faktisk hører til et passende tema. */
const ONLY_FOR = {
  neon: ['arcade', 'mall'],
  blacklight: ['arcade', 'playroom', 'pool'],
  court: ['school'],
  garden: ['meadow', 'conservatory'],
  cafe: ['mall', 'airport', 'hotel', 'supermarket', 'cinema'],
  velvet: ['cinema', 'hotel', 'library'],
  alcove: ['mall', 'supermarket', 'hotel'],
  tech: ['arcade', 'airport', 'ward', 'hospital'],
  duct: ['basement', 'garage', 'office', 'airport', 'concrete', 'arcade', 'backrooms'],
  wade: ['pool', 'poolday', 'cistern', 'basement', 'subway'],
  canal: ['pool', 'poolday', 'cistern', 'subway'],
  flooded: ['pool', 'poolday', 'cistern', 'basement', 'garage'],
  sluice: ['cistern', 'pool', 'basement', 'subway'],
  tiled: ['pool', 'poolday', 'ward', 'hospital', 'supermarket', 'airport', 'subway', 'cistern', 'basement'],
  airlock: ['ward', 'hospital', 'airport', 'concrete', 'basement', 'cistern', 'subway', 'office'],
  strobe: ['ward', 'hospital', 'supermarket', 'basement', 'cistern', 'pool'],
  cathedral: ['library', 'conservatory', 'atrium', 'concrete', 'mall', 'hotel', 'cinema', 'bookstacks'],
  amber: ['subway', 'garage', 'parking', 'basement', 'concrete', 'hotel', 'school', 'library'],
};

/** Biom-signaturer: når nivået før eller etter er et karakteristisk tema, får overgangen en naturlig forsmak/utgang. */
const BIOME_SEAMS = {
  arcade: ['neon', 'blacklight', 'tech'],
  cinema: ['velvet', 'cathedral'],
  conservatory: ['garden', 'cathedral'],
  meadow: ['garden', 'arch', 'doorway', 'door'],
  pool: ['canal', 'wade', 'flooded', 'tiled', 'sluice'],
  poolday: ['canal', 'wade', 'tiled', 'arch'],
  cistern: ['sluice', 'flooded', 'canal', 'duct'],
  ward: ['airlock', 'tiled', 'strobe'],
  hospital: ['airlock', 'tiled', 'strobe'],
  subway: ['amber', 'chicane', 'service', 'tiled'],
  school: ['court', 'amber', 'doorway'],
  mall: ['colonnade', 'cafe', 'alcove', 'vault'],
  supermarket: ['tiled', 'alcove', 'panel', 'strobe'],
  basement: ['duct', 'service', 'funnel', 'sluice'],
  garage: ['amber', 'funnel', 'shutter', 'service'],
  parking: ['amber', 'funnel', 'shutter'],
  hotel: ['velvet', 'alcove', 'vault', 'arch'],
  library: ['cathedral', 'colonnade', 'vault', 'alcove'],
  bookstacks: ['cathedral', 'colonnade', 'narrow', 'dark'],
  concrete: ['funnel', 'shaft', 'tall', 'colonnade', 'airlock'],
  office: ['panel', 'tech', 'doorway', 'airlock', 'alcove'],
  airport: ['airlock', 'cafe', 'tech', 'tiled', 'panel'],
  playroom: ['blacklight', 'vault', 'arch', 'low', 'funnel'],
  backrooms: ['flicker', 'dark', 'door', 'narrow', 'crawl', 'service', 'low'],
  skybridge: ['shaft', 'tall', 'funnel', 'colonnade'],
  atrium: ['cathedral', 'colonnade', 'vault'],
};

const ALL_KINDS = [...Object.keys(ONLY_FOR), ...NEUTRAL];

/**
 * Om type k passer mellom nivå t og t + 1 (fysisk + tematisk). Ved landskapet (utendørs, også havet) er gangen et skur med dør
 * (gen/zones.js shedFront): der står ikke vann, krypegang, LED-striper eller lyspanel, og taket må være mellom SHED_LOW og SHED_CEIL
 * (outdoor-seams.test.js). Inn og ut av mezzaninen/utsikts-/bynivåer ligger gangen hevet (zoneBase): flat og tørr, ingen krypegang.
 */
const SHED_CEIL = 36; // dm: det høyeste taket i en gang ved landskapet
const SHED_LOW = 24; // dm: og det laveste – bakken i landskapet løfter gulvet, og under 2,3 m kom man ikke ut (roboten, nivå 48 og 96)
function fitsNeighbours(k, t) {
  const spec = SEAM_KINDS[k];
  const [a, b] = [NOCLIP_LEVELS[t - 1], NOCLIP_LEVELS[t]];
  const allowed = ONLY_FOR[k];
  if (allowed && !allowed.includes(a?.theme) && !allowed.includes(b?.theme)) return false;
  const outdoor = [a, b].some((l) => l && getTheme(l.theme)?.outdoor);
  const ceils = [spec.ceil, ...(spec.ceilProfile ?? [])];
  const odd = Math.max(...ceils) > SHED_CEIL || Math.min(...ceils) < SHED_LOW;
  if (outdoor && (spec.wade || spec.canal || spec.crawl || spec.strip || spec.panel || odd)) return false;
  const mezzanine = [a, b].some((l) => l && (l.layout === 'mezzanine' || isOverlook(l.depth) || isCityLevel(l.depth)));
  return !(mezzanine && (spec.wade || spec.canal || spec.crawl));
}

/** Bygger den faste 100-nivås overgangsplanen én gang: dekker alle 38 typene og holder hver overgang naturlig for nivåene før og etter. */
function buildSeamPlan(last = 100) {
  const plan = {};
  const used = new Set(['classic']);
  const okAt = (k, t) => (SEAM_KINDS[k].from ?? 0) <= t && !(SEAM_KINDS[k].crawl && (t === 12 || t === 21)) && fitsNeighbours(k, t);

  // 1. Faste scener (PIECE_AT).
  for (let t = SAME_UNTIL; t < last - 1; t++) if (PIECE_AT[t]) { plan[t] = PIECE_AT[t]; used.add(PIECE_AT[t]); }

  // 2. Plasser hver tematisk/begrenset type (færrest gyldige spor først) på et naturlig, flatt spor så alle unike typer garantert kommer med.
  const flatSlots = Array.from({ length: last - 1 - SAME_UNTIL }, (_, i) => i + SAME_UNTIL).filter((t) => !plan[t] && !seamLift(t));
  const candidates = (k) => flatSlots.filter((t) => !plan[t] && okAt(k, t));
  const themed = [...Object.keys(ONLY_FOR), 'crawl', 'shutter'].sort((a, b) => candidates(a).length - candidates(b).length);
  for (const k of themed) {
    if (used.has(k)) continue;
    // Foretrekk spor der det er *neste* nivå som matcher typen (gir en naturlig forsmak inn i nytt biom).
    const cands = candidates(k).filter((t) => plan[t - 1] !== k && plan[t + 1] !== k);
    const pick = cands.find((t) => (ONLY_FOR[k] ?? []).includes(NOCLIP_LEVELS[t]?.theme))
      ?? cands.find((t) => (BIOME_SEAMS[NOCLIP_LEVELS[t]?.theme] ?? []).includes(k))
      ?? cands[0];
    if (pick !== undefined) { plan[pick] = k; used.add(k); }
  }

  // 3. Fyll gjenværende spor med ubrukte nøytrale typer først, deretter tema-matcher og nøytral variasjon.
  let cursor = 0;
  for (let t = SAME_UNTIL; t < last - 1; t++) {
    if (plan[t]) continue;
    const lift = seamLift(t);
    const prev = plan[t - 1] ?? 'classic';
    const next = plan[t + 1];
    const ok = (k) => k !== prev && k !== next && okAt(k, t);
    const [aTheme, bTheme] = [NOCLIP_LEVELS[t - 1]?.theme, NOCLIP_LEVELS[t]?.theme];
    const prefs = [...new Set([...(BIOME_SEAMS[bTheme] ?? []), ...(BIOME_SEAMS[aTheme] ?? [])])];
    let pick = null;
    if (!lift) {
      pick = prefs.find((k) => !used.has(k) && ok(k))
        ?? NEUTRAL.find((k) => !used.has(k) && ok(k))
        ?? prefs.find((k) => ok(k));
    }
    if (!pick) {
      for (let i = 0; i < NEUTRAL.length; i++) {
        const k = NEUTRAL[(cursor + i) % NEUTRAL.length];
        if (ok(k)) { pick = k; cursor = (cursor + i + 1) % NEUTRAL.length; break; }
      }
    }
    plan[t] = pick ?? 'classic';
    if (!lift && pick) used.add(pick);
  }
  return plan;
}

const SEAM_PLAN = buildSeamPlan(100);

/** Typen på overgang nr. t (fra nivå t til t + 1), som id. last: overgangen inn til nivå 100 og gangen ut der er vanlige. */
export function seamKind(t, last = 100) {
  if (t < SAME_UNTIL || t >= last - 1) return 'classic';
  if (last === 100 && SEAM_PLAN[t]) return SEAM_PLAN[t];
  const kind = ALL_KINDS[(t - SAME_UNTIL) % ALL_KINDS.length];
  return (SEAM_KINDS[kind].from ?? 0) > t ? 'classic' : kind;
}

/** Hele beskrivelsen av overgang nr. t: med trapp (lift ≠ 0) er typen alltid stairs. */
export function seamSpec(t, last) {
  const lift = t < last - 1 ? seamLift(t) : 0;
  const kind = lift ? 'stairs' : seamKind(t, last);
  // Fargen går på omgang etter hvor mange ganger av samme type man har gått gjennom før, så to etter hverandre aldri er like.
  const seen = (k) => Array.from({ length: t - 1 }, (_, s) => s + 1).filter((s) => !(s < last - 1 && seamLift(s)) && seamKind(s, last) === k).length;
  const turn = kind === 'strip' || kind === 'panel' ? seen(kind) : 0;
  const spec = SEAM_KINDS[kind];
  const look = kind === 'strip'
    ? { led: STRIP_COLORS[turn % STRIP_COLORS.length] }
    : kind === 'panel'
      ? { panelType: PANEL_TYPES[turn % PANEL_TYPES.length] }
      : {};
  return { kind, ...spec, ...look, lift, ...(lift ? stairPiece(t, lift) : {}) };
}

/**
 * Trappene: rulletrapp (ESCALATOR_RUNS) eller trapperom med et etasjeskilt nederst og øverst. Skiltene teller feil: 3, 4, 4, 4, 5
 * gjennom en rekke trapper (signs: [det man ser først, det man ser øverst/nederst]), og tallene begynner ulikt i hver rekke.
 */
function stairPiece(t, lift) {
  const r = LIFT_RUNS.findIndex(([first, n]) => t >= first && t < first + n);
  const [first] = LIFT_RUNS[r];
  if (ESCALATOR_RUNS.includes(first)) return { piece: 'escalator' };
  const b = 2 + (r % 4);
  const seq = lift > 0 ? [b, b + 1, b + 1, b + 1, b + 2] : [b + 2, b + 1, b + 1, b + 1, b];
  const j = t - first;
  return { piece: 'stairwell', signs: [seq[j], seq[j + 1]] };
}

/** Gangen fra nivå 100 inn i butikken (gen/end-store.js): en vanlig gang med en dør der skjøten er – den går igjen bak deg. */
export const END_SEAM = { kind: 'doorway', ...SEAM_KINDS.doorway, lift: 0 };
