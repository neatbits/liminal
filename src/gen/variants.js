// Varianter og personlighet for genererte nivåer: samme tema kan bli noe ganske annet fra nivå til nivå. En variant er
// en håndlaget utgave av temaet (materialer, lys, takhøyde, tåke, planløsninger, møblering og størrelse); personligheten
// er trekte knotter oppå (skala, tetthet, lys, tåke, åpent eller trangt), så to nivåer med samme variant også blir ulike.
// Alt blir vanlige egenskaper i rommet (look, height, bright, fog, tint, sky, lysene), så romformatet er uendret.
// Level 0 er alltid gul (bare de gule tapetene i core/looks.js); Poolrooms kan drive langt. Ren logikk.
import { getTheme } from '../core/themes.js';
import { MORE_VARIANTS } from './variants-more.js';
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
//   noclip     false: ikke blant nivåene i Noclip (kom etter at de ble lagt, gen/noclip-plan.js)
//   closed     kjøpesenteret: andelen butikker som er stengt (gen/mall-shop-layout.js), i stedet for planløsningens
//   neon       fargede lysstriper langs veggene (gen/apply-traits.js)
//   exam       skolen: pultrader i gymsalen (gen/furnish-institutions.js)
//   hang       m: lyset i høye rom (gymsalen) bakes fra så høyt over gulvet (world/lighting.js), ellers fra 8 m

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
    // Ikke i Noclip: nivåene der (24 og 49) ble glassgården og parkeringsplassen (gen/rare-levels.js).
    { id: 'maze', name: 'The Yellow Maze', weight: 0.3, noclip: false, looks: ['Yellow', 'Mustard', 'Amber'], height: [2.4, 2.7], layouts: { maze: 3, lowrooms: 2, pillars: 0.3, halls: 0.2, slope: 0.2 },
      open: -1, density: 0.3, scale: 0.9, motifs: { longHall: 0.3, lowZone: 2 } },
    // Halvdødt: få lys som virker, dunkelt (uten varm lysfarge: da ble det brunt, ikke gult). Ikke kløftene eller høye partier:
    // de svake lampene 6–7 m oppe nådde ikke gulvet, og nivået ble helt svart.
    { id: 'dim', name: 'The Dying Lights', weight: 2, looks: ['Mustard', 'Amber', 'Dingy'], bright: [0.5, 0.68], fog: [1.2, 1.55],
      lights: { broken: 0.3, flicker: 0.15 }, layouts: { canyon: 0 }, density: 0.7, motifs: { tallZone: 0 } },
    // Blekt og hardt: sterkt, flatt lys over et blekt gult tapet.
    { id: 'harsh', name: 'The Bright Rooms', weight: 1, looks: ['Pale', 'Lemon'], bright: [1.25, 1.45], fog: [0.45, 0.7], density: 0.6 },
  ],
  // Lekerommet (core/looks.js: Primary, Pastel, Faded, Neon): før var hvert lekerom likt, bare med et annet tapet.
  playroom: [
    { id: 'classic', weight: 3, looks: ['Primary', 'Pastel'], height: [3.0, 3.6] },
    // Et lavt, lyst og nesten tomt barnerom: pastell, klar luft, lite i det.
    { id: 'nursery', name: 'The Quiet Nursery', weight: 2, looks: ['Pastel'], height: [2.5, 2.8], bright: [1.15, 1.3], fog: [0.45, 0.7],
      open: -0.3, density: 0.35 },
    // Etter stengetid: falmet, dunkelt og varmt, noen lysrør døde og noen som blinker. (Ikke i Noclip, og heller ikke bursdagen
    // lenger ned: trampolineparkene tok plassene deres, gen/noclip-plan.js.)
    { id: 'closed', name: 'After Closing', weight: 2, noclip: false, looks: ['Faded'], bright: [0.45, 0.6], fog: [1.2, 1.5], tint: ['warm', null],
      lights: { broken: 0.25, flicker: 0.12 }, density: 0.7 },
    // Neon i mørket: UV-salen helst, kaldt eller lilla lys.
    { id: 'neon', name: 'The Glow Room', weight: 2, noclip: false, /* 65 i Noclip er gymsalen (gen/overlook-scenes-b.js) */ looks: ['Neon'], bright: [0.55, 0.7], fog: [1, 1.3], tint: ['lilac', 'cold'],
      layouts: { blacklight: 3 }, density: 0.8 },
    // En lekeplass for kjemper: høyt tak, store haller og tårn.
    { id: 'giant', hang: 4.2, name: 'The Giant Playground', weight: 2, looks: ['Primary', 'Neon'], height: [6, 8.5], bright: [1.05, 1.2], fog: [0.55, 0.8],
      layouts: { ballsea: 2, tower: 2, softmaze: 0.3 }, open: 1, scale: 1.3, density: 1.2, motifs: { tallZone: 2, pillarForest: 1.5 } },
    // Myke tunneler: lavt, trangt og tett.
    { id: 'tunnels', name: 'The Soft Tunnels', weight: 0.5, looks: ['Pastel', 'Faded'], height: [2.2, 2.4], layouts: { softmaze: 3, ballsea: 0.3, tower: 0 },
      open: -1, density: 1.3, motifs: { tallZone: 0, windowWall: 0 } },
    // Trampolineparken (gen/trampolines.js): lys og fargerik, eller mørk med neon som lyser. Ingen motiver: søyler og lave
    // partier midt i feltet tok trampolinene.
    { id: 'bounce', name: 'The Trampoline Park', weight: 2, looks: ['Primary', 'Ocean'], bright: [1.05, 1.2], fog: [0.55, 0.8],
      layouts: { trampolines: 3 }, open: 1, density: 0.6, motifs: { pillarForest: 0, tallZone: 0 } },
    { id: 'glowpark', name: 'The Glow Park', weight: 2, looks: ['Neon'], bright: [0.6, 0.75], fog: [0.9, 1.2], tint: ['lilac', 'cold'],
      layouts: { trampolines: 3 }, open: 1, density: 0.5, motifs: { pillarForest: 0, tallZone: 0 } },
    // De neste seks kom etter at nivåene i Noclip ble lagt (gen/noclip-plan.js), og er ikke blant dem.
    // Sukkertøy: rosa, mint og lilla, lyst og fullt av ting.
    { id: 'candy', name: 'The Candy Room', weight: 2, looks: ['Candy'], height: [3.2, 4], bright: [1.1, 1.25], fog: [0.6, 0.85], tint: [null, 'pink'],
      layouts: { ballsea: 2, blacklight: 0.3 }, density: 1.15 },
    // Under vann: blått og turkis, høyt under taket, kjølig dis.
    // Ikke i Noclip: nivå 38 var det blå rommet, nå er det modellbyen (gen/city-model.js).
    { id: 'ocean', name: 'The Blue Room', weight: 2, noclip: false, looks: ['Ocean'], height: [4, 5.5], bright: [0.85, 1], fog: [1.1, 1.4], tint: ['teal', 'cold'],
      layouts: { ballsea: 2, tower: 1.5, blacklight: 0.2 }, open: 0.6, density: 0.8, motifs: { tallZone: 1.5 } },
    // Klatrejungelen: grønt, tårn og søyler, tett med ting å klatre på.
    { id: 'jungle', name: 'The Jungle Gym', weight: 2, looks: ['Jungle'], height: [4.5, 6], bright: [0.9, 1.05], tint: [null, 'green'],
      layouts: { tower: 3, softmaze: 1.5, blacklight: 0.2 }, density: 1.4, motifs: { pillarForest: 3, tallZone: 1.5 } },
    // Det hvite rommet: nesten uten farge, veldig lyst, stort og nesten tomt.
    { id: 'blank', name: 'The White Room', weight: 2, looks: ['Mono'], height: [3.4, 4.2], bright: [1.25, 1.45], fog: [0.4, 0.6],
      layouts: { blacklight: 0.1, softmaze: 0.4 }, open: 1, scale: 1.2, density: 0.25, motifs: { pillarForest: 0.3 } },
    // Bursdagen ingen kom i: primærfarger i skiftende lys, lavt tak, stappfullt, et par lysrør som blinker.
    { id: 'party', name: 'The Birthday Party', weight: 2, noclip: false, looks: ['Primary', 'Candy'], height: [2.7, 3.1], tint: ['shifting', 'pink'],
      lights: { flicker: 0.08 }, layouts: { classic: 2, blacklight: 0.3 }, density: 1.5 },
    // Den siste som ikke ble hentet: skumring i vinduene, halvparten av lysene slått av, lite igjen på gulvet.
    { id: 'pickup', name: 'The Last Pickup', weight: 2, looks: ['Pastel', 'Faded'], height: [2.9, 3.4], bright: [0.7, 0.85], fog: [0.9, 1.2], tint: ['warm', null],
      sky: 'dusk', lights: { thin: 0.3 }, layouts: { blacklight: 0.2 }, density: 0.5, motifs: { windowWall: 3 } },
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
    // Utebadet under tak: dagslys gjennom vinduene, lyse farger og klar luft (i Noclip på nivå 18, scripts/plan-noclip-levels.mjs).
    { id: 'lido', name: 'The Lido', weight: 2, looks: ['White', 'Butter', 'Seafoam', 'Lilac'], sky: 'day', bright: [1.15, 1.3], fog: [0.45, 0.7],
      layouts: { beach: 2, competition: 1.5 }, open: 0.5, motifs: { windowWall: 4 } },
    // Dampbadet: varme fliser, tett damp, få og varme lys, lavere tak.
    { id: 'steam', name: 'The Steam Baths', weight: 2, looks: ['Sand', 'Terracotta', 'Butter'], height: [2.6, 3.2], bright: [0.6, 0.75], fog: [1.7, 2.2],
      tint: ['warm', null], lights: { thin: 0.35 }, layouts: { bathhouse: 3, cathedral: 0.2 }, density: 0.6, tallHalls: 0, motifs: { lowZone: 2, tallZone: 0 } },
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
  // Kjøpesenteret: lyset gjennom glasskuppelen, hvor mange butikker som er stengt (closed: andelen, gen/mall-shop-layout.js), og neon.
  mall: [
    { id: 'classic', weight: 3 },
    // Sen ettermiddag: gyllent lys gjennom kuppelen.
    { id: 'golden', name: 'Golden Hour', weight: 2, sky: 'golden', tint: ['warm', null], bright: [1, 1.15], fog: [0.7, 0.9] },
    // Etter stengetid: nesten alle butikkene stengt, natt i kuppelen og halve lyset av.
    { id: 'afterhours', name: 'After Hours', weight: 2, sky: 'night', closed: 0.85, bright: [0.5, 0.62], fog: [1.1, 1.4], tint: ['cold', null],
      lights: { thin: 0.35, broken: 0.1 }, density: 0.5 },
    // Det døde kjøpesenteret: de fleste butikkene tomme og stengt, døde og blinkende lysrør, tung luft.
    { id: 'dead', name: 'The Dead Mall', weight: 2, sky: 'dusk', closed: 0.7, bright: [0.6, 0.72], fog: [1.3, 1.7], tint: ['warm', null],
      lights: { broken: 0.22, flicker: 0.12 }, density: 0.35 },
    // Neon: mørkt, natt i kuppelen og fargede lysstriper langs veggene (neon, gen/apply-traits.js).
    { id: 'neon', name: 'Neon Nights', weight: 1, sky: 'night', neon: true, bright: [0.42, 0.52], fog: [0.9, 1.2], tint: ['lilac', 'pink'],
      lights: { thin: 0.5 } },
    // Åpningsdagen: alt åpent, nytt, veldig lyst og fullt – og ingen her.
    { id: 'opening', name: 'Grand Opening', weight: 1, closed: 0, bright: [1.25, 1.4], fog: [0.4, 0.6], density: 1.4 },
  ],
  // Skolen: tiden på døgnet og året, møbleringen (exam: pultrader i gymsalen, gen/furnish-institutions.js) og en gammel fløy.
  school: [
    { id: 'classic', weight: 3 },
    // Kveldsskolen: mørkt i vinduene, mange lys av.
    { id: 'night', name: 'Night School', weight: 2, sky: 'night', bright: [0.5, 0.62], fog: [1.1, 1.4], tint: ['cold', null],
      lights: { thin: 0.3, broken: 0.12 }, density: 0.8 },
    // Sommerferien: skarpt sollys, klar luft, nesten tomt.
    { id: 'summer', name: 'Summer Break', weight: 2, sky: 'day', bright: [1.25, 1.4], fog: [0.4, 0.55], tint: [null, 'warm'], density: 0.35 },
    // Eksamensdagen: gymsalen full av pultrader, helt stille.
    { id: 'exam', name: 'Exam Day', weight: 1, exam: true, hang: 3.5, layouts: { gym: 3 }, bright: [1.05, 1.15], fog: [0.6, 0.8], density: 0.6 },
    // Den gamle fløyen: grønn maling, lavt tak, døde og blinkende lysrør.
    { id: 'old', name: 'The Old Wing', weight: 2, looks: ['Green'], height: [2.45, 2.65], bright: [0.62, 0.75], fog: [1.3, 1.6], tint: ['warm', null],
      lights: { broken: 0.18, flicker: 0.14 } },
    // En grå dag: overskyet, flatt, kaldt lys.
    { id: 'grey', name: 'A Grey Day', weight: 2, noclip: false, // 43: balkongen i byen (gen/city-levels.js)
      sky: 'overcast', bright: [0.85, 0.95], fog: [1, 1.2], tint: [null, 'cold'] },
  ],
  ...MORE_VARIANTS,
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
    closed: v.closed ?? null, // andelen stengte butikker (kjøpesenteret)
    neon: !!v.neon, // lysstriper langs veggene
    exam: !!v.exam, // pultrader i gymsalen
    hang: v.hang ?? null, // lyset i høye rom bakes fra så høyt over gulvet (world/lighting.js level.hang), så gulvet ikke blir mørkt
  };
}

// Planløsningene (gen/layouts.js) etter hvor åpne de er: 1 = store flater og haller, −1 = små rom og trange ganger.
export const OPENNESS = {
  hotel: { wing: -1, lobby: 1, conference: 1, staff: -1 },
  office: { open: 1, cells: -1, archive: -1 },
  pool: { cathedral: 1, lagoon: 1, canals: -1, competition: 1, beach: 1, bathhouse: -1 },
  playroom: { ballsea: 1, softmaze: -1, trampolines: 1 },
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
