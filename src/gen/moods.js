// Stemningen i gåmodus – én skala som styrer alt det liminale: Normal → Abandoned → Liminal →
// Uncanny → Nightmare. Hvert trinn sier hvor tett tåka er, hvor mange lys som er ødelagte eller
// blinker, hvor feil rommet er («Make it wrong»), om rommet oppfører seg umulig (avvik), hvor ofte
// strømmen går, hvor ofte de skumle lydene kommer og om noe går rundt i mørket. Ren logikk.
import { LIGHT, cloneLevel } from '../core/level.js';
import { makeWrong } from './wrong.js';
import { basins } from './variety.js';
import { fillZone } from '../core/zones.js';
import { getTheme } from '../core/themes.js';
import { darkZones } from './darkness.js';
import { walkLevels, storeyEntry, linkCells } from '../core/stairwells.js';
import { addCrawlways } from './crawlways.js';
import { OBJECTS, objectFits } from '../core/objects.js';

/**
 * fog, exposure: ganges med temaets verdier. broken, flicker: andel av de tente lysene som er
 * ødelagte / blinker; patches: de døde lysene samles i områder (hele deler av bygget er mørke). wrong: «Make it wrong»-styrke for egne rom (home) og genererte nivåer (gen).
 * anomalies: sjanse for uendelige ganger (0/1) og korridornivå. Aldri samme rom igjen eller en dør
 * tilbake: etter en dør til ingensteds er man alltid et nytt sted (gen/endless.js).
 * blackout: tider for strømbrudd (null = aldri). eerie: ganges med tiden mellom skumle lyder
 * (lavere = oftere). shifts: [min, maks] sekunder mellom endringer bak ryggen på spilleren
 * (world/shifts.js), eller null. deep: sjanse for at et basseng i et generert nivå er mørkt og dypt.
 * dark: { chance, zones } – sjansen for at et generert nivå får mørke deler (gen/darkness.js) og hvor
 * mange. monster: null, 'lurk' (viser seg, tar deg aldri) eller 'hunt'. chase (bare med 'hunt'):
 * speed (på avstand), rush (i et utfall), rest (pause etter et utfall) og near (veilengde unna der det dukker opp) for monsteret,
 * sense og sight: det går etter sporet (world/monster-trail.js), inDarkness: det jakter også i
 * mørke deler uten strømbrudd, caught: 'restart' = tatt betyr tilbake til start (view3d/nightmare.js),
 * ellers noclip videre, roar: [min, maks] sekunder fra jakten begynner til det brøler (view3d/scary.js).
 * sounds: stemningens egne skumle lyder (audio/eerie-night.js), blandet med temaets.
 * crawl: så mange krypeganger (gen/crawlways.js) et generert nivå får i tillegg til sine egne.
 * grime: slitasje og skitt på flatene, 0–1 (world/grime.js): bare i Uncanny og (litt mer) i Nightmare. Ikke i Noclip,
 * som har sine egne skitne nivåer dypt inne (gen/noclip.js, noclipGrime).
 */
export const MOODS = {
  normal: {
    label: 'Normal',
    hint: 'Just an empty building. Lights on, nothing strange.',
    fog: 0.8, exposure: 1.05, broken: 0, flicker: 0,
    wrong: { home: null, gen: null },
    anomalies: { loops: 0, corridor: 0 },
    blackout: null, eerie: 4, monster: null, shifts: null, grime: 0,
  },
  abandoned: {
    label: 'Abandoned',
    hint: 'Nobody has been here for years. Many lights are dead.',
    fog: 1.1, exposure: 0.95, broken: 0.45, flicker: 0.08, patches: true,
    wrong: { home: null, gen: null },
    anomalies: { loops: 0, corridor: 0.1 },
    blackout: { first: [150, 300], every: [240, 480], dark: [5, 8] }, eerie: 1.6, monster: null, shifts: null,
    dark: { chance: 0.6, zones: 1 }, crawl: 1, grime: 0,
  },
  liminal: {
    label: 'Liminal',
    hint: 'Something is wrong here, but you cannot say what.',
    fog: 1, exposure: 1, broken: 0.03, flicker: 0.03,
    wrong: { home: null, gen: 'subtle' },
    anomalies: { loops: 1, corridor: 0.2 },
    blackout: { first: [70, 140], every: [120, 260], dark: [6, 11] }, eerie: 1, monster: null, shifts: [90, 180],
    dark: { chance: 0.5, zones: 1 }, crawl: 1, grime: 0,
  },
  uncanny: {
    label: 'Uncanny',
    hint: 'The rooms are wrong, the lights fail – and something dark slips by in the background. It never quite reaches you.',
    fog: 1.4, exposure: 0.9, broken: 0.08, flicker: 0.08,
    wrong: { home: 'subtle', gen: 'wrong' },
    anomalies: { loops: 1, corridor: 0.25 },
    blackout: { first: [40, 80], every: [70, 140], dark: [9, 14] }, eerie: 0.6, monster: 'lurk', deep: 0.15, shifts: [45, 90],
    dark: { chance: 0.75, zones: 1 }, crawl: 2, grime: 0.6,
  },
  nightmare: {
    label: 'Nightmare',
    hint: 'Dark rooms, constant blackouts – and something hunts you in the dark. When the lights go out, run.',
    fog: 2.3, exposure: 0.72, broken: 0.25, flicker: 0.15,
    wrong: { home: 'wrong', gen: 'very' },
    anomalies: { loops: 1, corridor: 0.25 },
    blackout: { first: [10, 20], every: [25, 50], dark: [16, 28] }, eerie: 0.35, monster: 'hunt', deep: 0.3, shifts: [25, 55],
    dark: { chance: 1, zones: 3 }, crawl: 2, grime: 0.85,
    chase: { speed: 1.7, rush: 3.6, rest: 4.5, near: [12, 22], sense: 6, sight: 7, inDarkness: true, caught: 'restart', roar: [0.6, 1.8] }, // bare løping redder deg
    sounds: ['scream', 'drag', 'stalk', 'scratch', 'growl'],
  },
};

export const MOOD_IDS = Object.keys(MOODS);
export const DEFAULT_MOOD = 'liminal';

export function getMood(id) {
  return MOODS[id] ?? MOODS[DEFAULT_MOOD];
}

/** Neste trinn på skalaen (etter Nightmare kommer Normal igjen). */
export function nextMood(id) {
  return MOOD_IDS[(MOOD_IDS.indexOf(id) + 1) % MOOD_IDS.length] ?? DEFAULT_MOOD;
}

const PATCH = 8; // størrelsen på områdene med døde lys (m)

/**
 * Glatt støy 0–1 over rommet (verdier i et grovt rutenett, interpolert), snitt omtrent 0,5:
 * hvor «dødt» området er.
 */
function patchNoise(level, rand) {
  const gw = Math.ceil(level.w / PATCH) + 2;
  const gh = Math.ceil(level.h / PATCH) + 2;
  const grid = Array.from({ length: gw * gh }, () => rand());
  return (x, z) => {
    const fx = x / PATCH;
    const fz = z / PATCH;
    const [ix, iz] = [Math.floor(fx), Math.floor(fz)];
    const [tx, tz] = [fx - ix, fz - iz].map((t) => t * t * (3 - 2 * t));
    const v = (a, b) => grid[(iz + b) * gw + ix + a];
    return (v(0, 0) * (1 - tx) + v(1, 0) * tx) * (1 - tz) + (v(0, 1) * (1 - tx) + v(1, 1) * tx) * tz;
  };
}

/**
 * Bryter (ødelegger eller får til å blinke) en andel av de tente lysene. Med patches samles de døde
 * lysene i områder (samme andel i snitt). Returnerer antallet.
 */
export function decayLights(level, broken, flicker, rand, patches = false) {
  const noise = patches ? patchNoise(level, rand) : null;
  let n = 0;
  for (let i = 0; i < level.lights.length; i++) {
    if (level.lights[i] !== LIGHT.ON) continue;
    // Støyen strekkes (interpolasjonen samler verdiene om midten), så områdene blir tydelige.
    const dark = noise ? Math.max(0, Math.min(1, (noise(i % level.w, Math.floor(i / level.w)) - 0.5) * 1.8 + 0.5)) : 0.5;
    const dead = Math.min(0.95, broken * 2 * dark);
    const r = rand();
    if (r < dead) level.lights[i] = LIGHT.BROKEN;
    else if (r < dead + flicker) level.lights[i] = LIGHT.FLICKER;
    else continue;
    n++;
  }
  return n;
}

/**
 * Rommet slik stemningen gjør det: en kopi med ødelagte lys og «Make it wrong», eller null når
 * stemningen ikke endrer noe. home = rommet fra editoren (endres mindre enn genererte nivåer).
 * Gjelder alle etasjene, men der trapper og stiger går av og på, får «Make it wrong» ikke endre noe, og
 * bassenger i øvre etasjer blir ikke dypere (de henger ned i rommet under og ville endret etasjehøyden).
 * dark: false gir ingen mørke deler; broken ganges med stemningens andel døde lys; wrong: «Make it wrong» i stedet for stemningens
 * (Noclip: gen/noclip.js noclipChanges).
 */
export function moodLevel(level, moodId, rand, { home = false, dark: darkOk = true, broken = 1, patches, wrong: ownWrong } = {}) {
  const mood = getMood(moodId);
  const wrong = home ? mood.wrong.home : ownWrong ?? mood.wrong.gen;
  // Lys brytes bare i egne rom når stemningen er sterkere enn Liminal (ellers er rommet ditt).
  const lights = !home || mood.wrong.home || moodId === 'abandoned';
  const deep = home || getTheme(level.theme).pit ? 0 : mood.deep ?? 0; // ikke ballbinger
  const dark = home || !darkOk ? null : mood.dark; // aldri i rommet fra editoren
  // Heller ikke nye ganger – og ikke under åpen himmel: en krypegang er en massiv blokk rundt gangen, og ute på en plass (dynene,
  // parkeringsplassen) sto den som et frittstående tårn uten tak.
  const crawl = home || getTheme(level.theme).outdoor ? 0 : mood.crawl ?? 0;
  if (!wrong && !deep && !dark && !crawl && !(lights && (mood.broken || mood.flicker))) return null;
  const out = cloneLevel(level);
  const walked = out.storeys?.length ? walkLevels(out) : null;
  const keep = walked && linkCells(walked.levels, walked.wells);
  [out, ...(out.storeys ?? [])].forEach((floor, k) => {
    floor.objects = [...(floor.objects ?? [])];
    if (lights) decayLights(floor, mood.broken * broken, mood.flicker, rand, patches ?? mood.patches);
    // Noen bassenger blir dype (2,4–3 m) – man ser ikke bunnen.
    if (deep && !k) for (const cells of basins(out)) if (rand() < deep) fillZone(out, 'depth', cells, 2.4 + Math.round(rand() * 6) / 10);
    if (wrong) makeWrong(floor, wrong, rand, keep?.[k]);
    // Sist, så de andre trekningene (og dermed rommene) er de samme som før.
    // Temaet kan gjøre dem vanligere og større (Level 0).
    const themed = getTheme(floor.theme ?? level.theme).dark;
    const start = k ? storeyEntry(walked.levels, walked.wells, k) : out.spawn; // aldri mørkt der man kommer inn
    if (dark && rand() < (themed?.chance ?? dark.chance)) darkZones(floor, rand, dark.zones, start, themed?.share);
    if (crawl && !k) addCrawlways(floor, rand, crawl, keep?.[0]); // bare nederst: sjakter fra etasjen under går opp i de andre
    // Det som henger på en vegg eller i taket og ikke lenger får plass (feilene kan senke taket), tas ned.
    if (wrong || crawl) floor.objects = floor.objects.filter((o) => !OBJECTS[o.id]?.mount || objectFits(floor, o));
  });
  return out;
}
