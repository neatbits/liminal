// Varianter og personlighet for genererte nivåer: samme tema kan bli noe ganske annet fra nivå til nivå. En variant er
// en håndlaget utgave av temaet (materialer, lys, takhøyde, tåke, planløsninger, møblering og størrelse); personligheten
// er trekte knotter oppå (skala, tetthet, lys, tåke, åpent eller trangt), så to nivåer med samme variant også blir ulike.
// Alt blir vanlige egenskaper i rommet (look, height, bright, fog, tint, sky, lysene), så romformatet er uendret.
// Level 0 er alltid gul (bare de gule tapetene i core/looks.js); Poolrooms kan drive langt. Ren logikk.
import { getTheme } from '../core/themes.js';
//
// Feltene i en variant (alle valgfrie):
//   name       navnet i tittelkortet når man kommer dit (levelName); uten navn: temaets
//   weight     hvor ofte den trekkes (standard 1)
//   looks      navnene på utseendene den kan få (core/looks.js), tilfeldig blant dem
//   height     takhøyde [fra, til] i meter
//   bright/fog [fra, til], ganges med rommets (og personligheten)
//   tint       lysfarger å velge blant (core/tints.js); null i lista = temaets egen
//   sky        tiden på døgnet i vinduene (core/windows.js)
//   lights     { thin, broken, flicker }: andeler av lysene som fjernes, er døde eller blinker
//   layouts    vekter for planløsningene (gen/layouts.js), ganges med temaets egne
//   open       −1 (trangt) … 1 (åpent): foretrekk planløsninger etter OPENNESS nederst
//   density    hvor mye det møbleres (1 = som før)
//   scale      størrelsen på nivået (bare i de uendelige nivåene, gen/endless.js)
//   deep       dypere bassenger (gen/variety.js poolDepths)
//   tallHalls  sjansen for høye haller over store bassenger (Poolrooms)
//   motifs     vekter for motivene (gen/motifs.js), ganges med temaets

export const VARIANTS = {
  backrooms: [
    { id: 'classic', weight: 4, looks: ['Yellow', 'Pale', 'Mustard'], height: [2.5, 3.1] },
    // Lavt, fuktig og grønnstikkent: døde lys, tett luft, lite møbler.
    { id: 'damp', name: 'The Damp Rooms', weight: 2, looks: ['Dingy', 'Olive'], height: [2.2, 2.45], bright: [0.72, 0.88], fog: [1.35, 1.75],
      tint: [null, null, 'green'], lights: { thin: 0.1, broken: 0.12, flicker: 0.1 }, open: -0.6, density: 0.5, motifs: { longHall: 1.5, pillarForest: 0.5 } },
    // Store saler med høyt tak og langt mellom lampene.
    { id: 'vast', name: 'The Vast Rooms', weight: 2, looks: ['Yellow', 'Pale', 'Lemon'], height: [4.5, 7], bright: [1.05, 1.25], fog: [0.55, 0.85],
      lights: { thin: 0.35 }, layouts: { pillars: 2, canyon: 2, halls: 2, maze: 0.3, lowrooms: 0.2 }, open: 1, density: 0.4, scale: 1.35, motifs: { pillarForest: 3, tallZone: 2, lowZone: 0.3 } },
    // En trang labyrint av små rom og ganger.
    { id: 'maze', name: 'The Yellow Maze', weight: 2, looks: ['Yellow', 'Mustard', 'Amber'], height: [2.4, 2.7], layouts: { maze: 3, lowrooms: 2, pillars: 0.3, halls: 0.2, slope: 0.2 },
      open: -1, density: 0.3, scale: 0.9, motifs: { longHall: 0.3, lowZone: 2 } },
    // Halvdødt: få lys som virker, dunkelt (uten varm lysfarge: da ble det brunt, ikke gult). Ikke kløftene eller høye partier:
    // de svake lampene 6–7 m oppe nådde ikke gulvet, og nivået ble helt svart.
    { id: 'dim', name: 'The Dying Lights', weight: 2, looks: ['Mustard', 'Amber', 'Dingy'], bright: [0.5, 0.68], fog: [1.2, 1.55],
      lights: { broken: 0.3, flicker: 0.15 }, layouts: { canyon: 0 }, density: 0.7, motifs: { tallZone: 0 } },
    // Blekt og hardt: sterkt, flatt lys over et blekt gult tapet.
    { id: 'harsh', name: 'The Bright Rooms', weight: 1, looks: ['Pale', 'Lemon'], bright: [1.25, 1.45], fog: [0.45, 0.7], density: 0.6 },
  ],
  pool: [
    { id: 'classic', weight: 3, looks: ['White'], height: [3.0, 4.2] },
    { id: 'pastel', name: 'The Pastel Pools', weight: 2, looks: ['Seafoam', 'Blush', 'Pink & cyan', 'Mint'], bright: [1.05, 1.2], fog: [0.7, 1] },
    // Bassenget om natta: mørke fliser, kaldt lys og langt mellom lampene.
    { id: 'night', name: 'The Night Pool', weight: 2, looks: ['White', 'Black', 'Navy'], sky: 'night', bright: [0.4, 0.55], fog: [1.2, 1.6],
      tint: ['cold', 'teal', null], lights: { thin: 0.4 }, density: 0.6, motifs: { windowWall: 2 } },
    // En lav grotte med varme fliser og tett, fuktig luft.
    { id: 'grotto', name: 'The Grotto', weight: 2, looks: ['Sand', 'Terracotta'], height: [2.5, 2.9], bright: [0.7, 0.85], fog: [1.25, 1.6], tint: ['warm', null],
      layouts: { canals: 2, lagoon: 1.5, cathedral: 0.2 }, open: -0.5, density: 0.5, tallHalls: 0, motifs: { lowZone: 4, tallZone: 0.3 } },
    // En katedral av fliser: veldig høyt tak, store haller.
    { id: 'cathedral', name: 'The Tiled Cathedral', weight: 2, looks: ['White', 'Seafoam', 'Navy'], height: [6, 9], bright: [1.1, 1.3], fog: [0.6, 0.9],
      layouts: { cathedral: 3, lagoon: 2, canals: 0.5 }, open: 1, density: 0.5, scale: 1.3, tallHalls: 0.8, motifs: { pillarForest: 2, waterPillars: 3 } },
    // Dypt og mørkt: svarte eller mørkeblå fliser over bassenger uten bunn.
    { id: 'deep', name: 'The Deep End', weight: 1, looks: ['Black', 'Navy'], bright: [0.5, 0.65], fog: [1.1, 1.4], layouts: { abyss: 3 }, deep: 0.6, density: 0.5, motifs: { waterPillars: 2 } },
  ],
  office: [
    { id: 'classic', weight: 3, looks: ['Grey', 'Blue', 'Green'] },
    // Åpent landskap i dagslys, mange pulter.
    { id: 'daylight', name: 'The Open Office', weight: 2, looks: ['Grey', 'Blue', 'Beige'], sky: 'day', bright: [1.1, 1.25], fog: [0.6, 0.85],
      layouts: { open: 3, conference: 1.5, cells: 0.4 }, open: 1, density: 1.3, motifs: { windowWall: 3, pillarForest: 1.5 } },
    // En trang labyrint av cellekontorer.
    { id: 'cubicles', name: 'The Cubicle Maze', weight: 2, looks: ['Grey', 'Dark'], height: [2.4, 2.6], layouts: { cells: 3, archive: 1.5, open: 0.4 }, open: -1, density: 1.4, scale: 0.9, motifs: { lowZone: 2, longHall: 0.5 } },
    // 80-tallet: brunt, oransje teppe og varmt lys.
    { id: 'retro', name: 'The Office, 1984', weight: 2, looks: ['Retro', 'Beige'], bright: [0.85, 1], fog: [1, 1.25], tint: ['warm', null] },
    // Kontoret om natta: mørkt, de fleste lysene av.
    { id: 'night', name: 'The Office at Night', weight: 2, looks: ['Dark', 'Grey'], sky: 'night', bright: [0.55, 0.7], fog: [1.1, 1.4],
      lights: { thin: 0.25, broken: 0.2, flicker: 0.1 }, density: 0.8 },
    // Under ombygging: bare betong, nesten tomt, høyere tak uten himling.
    { id: 'gutted', name: 'The Gutted Floor', weight: 1, looks: ['Bare concrete'], height: [2.8, 3.2], bright: [0.75, 0.9], fog: [1.2, 1.5],
      lights: { thin: 0.2, broken: 0.25 }, density: 0.25, motifs: { pillarForest: 3, longHall: 1.5 } },
  ],
};

const DEFAULT = { id: 'classic' };

const between = (rand, [a, b]) => a + rand() * (b - a);
const pick = (rand, list) => list[Math.floor(rand() * list.length)];

/**
 * Navnet på et generert nivå i tittelkortet («The Tiled Cathedral»): variantens (level.variant, satt av generateLevel), ellers
 * temaets («The Poolrooms»).
 */
export function levelName(level) {
  return VARIANTS[level.theme]?.find((v) => v.id === level.variant)?.name ?? getTheme(level.theme).label;
}

/** En tilfeldig variant av temaet (vektet), eller temaets vanlige når det ikke har varianter. forced: denne varianten (Noclip). */
export function pickVariant(theme, rand, forced = null) {
  const list = VARIANTS[theme];
  if (!list) return DEFAULT;
  const chosen = forced && list.find((v) => v.id === forced);
  if (chosen) {
    rand(); // samme trekk som ellers, så personligheten blir den samme
    return chosen;
  }
  let r = rand() * list.reduce((s, v) => s + (v.weight ?? 1), 0);
  for (const v of list) if ((r -= v.weight ?? 1) < 0) return v;
  return list[list.length - 1];
}

/** Personligheten til ett nivå: knotter som gjelder alle temaer, oppå varianten. */
export function personality(rand) {
  return {
    scale: between(rand, [0.7, 1.5]),
    density: between(rand, [0.45, 1.55]),
    bright: between(rand, [0.88, 1.12]),
    fog: between(rand, [0.8, 1.25]),
    thin: rand() < 0.3 ? between(rand, [0.05, 0.25]) : 0,
    open: between(rand, [-1, 1]),
  };
}

/**
 * Egenskapene til et nytt nivå i temaet: varianten og personligheten slått sammen. Samme rand gir samme nivå. variant: en
 * bestemt variant (de faste nivåene i Noclip, gen/noclip-levels.js), ellers trukket.
 * @returns {{ variant, looks, height, bright, fog, tint, sky, lights, layouts, open, density, scale, deep, tallHalls }}
 */
export function levelTraits(theme, rand, variant = null) {
  const v = pickVariant(theme, rand, variant);
  const p = personality(rand);
  const lights = v.lights ?? {};
  return {
    variant: v.id,
    looks: v.looks ?? null,
    height: v.height ? Math.round(between(rand, v.height) * 10) / 10 : null,
    bright: (v.bright ? between(rand, v.bright) : 1) * p.bright,
    fog: (v.fog ? between(rand, v.fog) : 1) * p.fog,
    tint: v.tint ? pick(rand, v.tint) : null,
    sky: v.sky ?? null,
    lights: { thin: Math.min(0.6, (lights.thin ?? 0) + p.thin), broken: lights.broken ?? 0, flicker: lights.flicker ?? 0 },
    layouts: v.layouts ?? {},
    open: Math.max(-1, Math.min(1, (v.open ?? 0) + p.open * 0.6)),
    density: (v.density ?? 1) * p.density,
    scale: (v.scale ?? 1) * p.scale,
    deep: v.deep ?? 0,
    tallHalls: v.tallHalls ?? 0.35,
    motifs: v.motifs ?? {},
  };
}

// Planløsningene (gen/layouts.js) etter hvor åpne de er: 1 = store flater og haller, −1 = små rom og trange ganger.
export const OPENNESS = {
  hotel: { wing: -1, lobby: 1, conference: 1, staff: -1 },
  office: { open: 1, cells: -1, archive: -1 },
  pool: { cathedral: 1, lagoon: 1, canals: -1 },
  playroom: { ballsea: 1, softmaze: -1 },
  school: { classrooms: -1, gym: 1, auditorium: 1, cafeteria: 1 },
  ward: { nightingale: 1, surgery: -1, isolation: -1, morgue: -1 },
  backrooms: { maze: -1, lowrooms: -1, pillars: 1, canyon: 1, halls: 1, slope: 1 },
  garage: { bays: 1, flooded: 1, crypt: -1 },
  mall: { classic: 1, foodcourt: 1, service: -1 },
  basement: { storage: -1, boiler: -1, shelter: -1 },
  airport: { concourse: 1, checkin: 1, baggage: 1 },
};

/** Hvor gjerne planløsningen `id` i temaet velges med egenskapene (1 uten): ganges med temaets vekt. */
export function layoutPreference(traits, theme, id) {
  if (!traits) return 1;
  return (traits.layouts[id] ?? 1) * Math.exp(traits.open * (OPENNESS[theme]?.[id] ?? 0) * 0.9);
}
