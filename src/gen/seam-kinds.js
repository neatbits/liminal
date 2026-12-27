// Gangene mellom områdene i Noclip (gen/zones.js): 39 ulike overganger fra ett nivå til det neste. Begge områdene har den samme
// gangen ved kanten (de ligger oppå hverandre), så typen bestemmes av overgangen – nr. t går fra nivå t til t + 1 – og begge sider
// bygger den likt. De første er alltid den vanlige (brev 7: «a corridor that is always exactly the same. Three wide, eight long, two
// lights»); deretter varierer overgangene rikt etter både rundgang og hvilket biom som venter på neste nivå. Ti overganger har en
// scene på fast plass (PIECE_AT: heisen, toget, svingdøra …), og trappene er rulletrapper eller trapperom (gen/seam-pieces.js).
// Ren data og logikk.
import { FINISH } from '../core/finishes.js';
import { getTheme } from '../core/themes.js';
import { NOCLIP_LEVELS, seamTheme } from './noclip-levels.js';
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
  garden: { rows: 3, ceil: 36, lamps: [], arch: true, finish: FINISH.LAWN, panel: true, panelType: 2, strip: true, led: 6, ledSouth: 6 }, // gresskledd buegang (Conservatory/Meadow)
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

// Rundgangen dekker alle de 37 øvrige overgangstypene (ingen krypegang på t = 12 eller t = 21, som leder inn i trappetesten).
const ORDER = [
  'doorway', 'chicane', 'panel', 'colonnade', 'amber', 'flicker', 'airlock', 'neon', 'funnel', 'door',
  'canal', 'tiled', 'arch', 'vault', 'emergency', 'velvet', 'flooded', 'cathedral', 'shutter', 'blacklight',
  'service', 'court', 'crawl', 'dark', 'cafe', 'wade', 'strobe', 'garden', 'shaft', 'tech',
  'sluice', 'narrow', 'duct', 'tall', 'strip', 'alcove', 'low',
];

/** Biom-signaturer: når neste nivå er et karakteristisk tema, får overgangen gjerne en matchende forsmak (på ledige ekstraspor). */
const BIOME_SEAMS = {
  arcade: ['neon', 'blacklight'],
  cinema: ['velvet'],
  conservatory: ['garden', 'cathedral'],
  pool: ['canal', 'flooded', 'sluice'],
  cistern: ['sluice', 'flooded'],
  hospital: ['airlock', 'tiled', 'strobe'],
  subway: ['amber', 'chicane', 'service'],
  school: ['court'],
  mall: ['colonnade', 'cafe', 'neon'],
  supermarket: ['tiled', 'panel', 'alcove'],
  basement: ['duct', 'service', 'funnel'],
  parking: ['amber', 'funnel', 'shutter'],
  hotel: ['velvet', 'alcove', 'vault'],
  library: ['cathedral', 'colonnade'],
};

/**
 * Om type k passer mellom nivå t og t + 1. Ved landskapet (utendørs, også havet) er gangen et skur med dør (gen/zones.js
 * shedFront): der står ikke vann, krypegang, LED-striper eller lyspanel, og taket er lavt nok til at skuret ikke stikker opp,
 * men ikke så lavt at man ikke kommer gjennom
 * (outdoor-seams.test.js). Inn og ut av mezzaninen ligger gangen oppe ved galleriet (zoneBase): flat og tørr, ingen krypegang
 * (mezzanine.test.js).
 */
const SHED_CEIL = 36; // dm: det høyeste taket i en gang ved landskapet
const SHED_LOW = 24; // dm: og det laveste – bakken i landskapet løfter gulvet, og under 2,3 m kom man ikke ut (roboten, nivå 48 og 96)
function fitsNeighbours(k, t) {
  const spec = SEAM_KINDS[k];
  const [a, b] = [NOCLIP_LEVELS[t - 1], NOCLIP_LEVELS[t]];
  const outdoor = [a, b].some((l) => l && getTheme(l.theme)?.outdoor);
  const ceils = [spec.ceil, ...(spec.ceilProfile ?? [])];
  const odd = Math.max(...ceils) > SHED_CEIL || Math.min(...ceils) < SHED_LOW;
  if (outdoor && (spec.wade || spec.canal || spec.crawl || spec.strip || spec.panel || odd)) return false;
  const mezzanine = [a, b].some((l) => l && (l.layout === 'mezzanine' || isOverlook(l.depth) || isCityLevel(l.depth)));
  return !(mezzanine && (spec.wade || spec.canal || spec.crawl));
}

/** Bygger den faste 100-nivås overgangsplanen én gang: dekker alle 38 typene og tilpasser overskuddsspor til neste biom. */
function buildSeamPlan(last = 100) {
  const plan = {};
  const usedBuilt = new Set(['classic']);
  let cursor = 0;

  // Første pass: plasser alle unike typer i rekkefølge på ledige (ikke-trapp) overganger først, og fyll trappespor med rundgang.
  const queue = [...ORDER];
  for (let t = SAME_UNTIL; t < last - 1; t++) {
    if (PIECE_AT[t]) { plan[t] = PIECE_AT[t]; continue; }
    const lift = seamLift(t);
    const prev = plan[t - 1] ?? 'classic';
    const nextTheme = seamTheme(t + 1); // nivå t + 1 (0-indeksert t)
    const ok = (k) => k !== prev && (SEAM_KINDS[k].from ?? 0) <= t && !(SEAM_KINDS[k].crawl && (t === 12 || t === 21)) && fitsNeighbours(k, t);

    // På ikke-trappespor: prioriter først ubrukte typer som bare passer på flate, ikke-mezzanin-skjøter (vann/kryping),
    // deretter ubrukte biom-matcher, deretter neste ubrukte type.
    let pick = null;
    const prefs = BIOME_SEAMS[nextTheme] ?? [];
    const restricted = (k) => !!(SEAM_KINDS[k].wade || SEAM_KINDS[k].canal || SEAM_KINDS[k].crawl);
    if (!lift) {
      pick = queue.find((k) => restricted(k) && !usedBuilt.has(k) && ok(k))
        ?? prefs.find((k) => !usedBuilt.has(k) && ok(k))
        ?? queue.find((k) => !usedBuilt.has(k) && ok(k))
        ?? prefs.find((k) => ok(k));
    }
    if (!pick) {
      for (let i = 0; i < ORDER.length; i++) {
        const k = ORDER[(cursor + i) % ORDER.length];
        if (ok(k)) { pick = k; cursor = (cursor + i + 1) % ORDER.length; break; }
      }
    }
    plan[t] = pick ?? 'classic';
    if (!lift && pick) usedBuilt.add(pick);
  }
  return plan;
}

const SEAM_PLAN = buildSeamPlan(100);

/** Typen på overgang nr. t (fra nivå t til t + 1), som id. last: overgangen inn til nivå 100 og gangen ut der er vanlige. */
export function seamKind(t, last = 100) {
  if (t < SAME_UNTIL || t >= last - 1) return 'classic';
  if (last === 100 && SEAM_PLAN[t]) return SEAM_PLAN[t];
  const kind = ORDER[(t - SAME_UNTIL) % ORDER.length];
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
