// Hvilke motiver (gen/motifs.js) et nivå får: utvalget per tema med vekter, variantens ønsker og personlighetens åpenhet
// (gen/variants.js), og trekningen av ett til tre. Kalles av generateLevel (gen/index.js). Ren logikk.
import { MOTIFS } from './motifs.js';
import { LAYOUTS } from './layouts.js';

// Utvalget per tema med vekter. Level 0 får aldri vinduer; kjøpesenteret har sin egen struktur. Glassveggen og buene
// lykkes nesten alltid når de trekkes, så de har lavere vekt enn de som ofte ikke finner plass.
export const MOTIF_POOLS = {
  backrooms: { pillarForest: 2, longHall: 2, lowZone: 1.5, tallZone: 1 },
  pool: { waterPillars: 2.5, pillarForest: 1.5, tallZone: 1.5, longHall: 1, windowWall: 0.5, lowZone: 0.5 },
  office: { pillarForest: 1.5, longHall: 2, windowWall: 1, archways: 0.7, lowZone: 1 },
  hotel: { archways: 1, longHall: 1.5, tallZone: 1.5, windowWall: 0.7 },
  garage: { pillarForest: 2, lowZone: 1, longHall: 1 },
  basement: { pillarForest: 1.5, longHall: 1.5, archways: 0.6 }, // taket er for lavt til lave partier
  school: { windowWall: 1, archways: 0.7, longHall: 1.5, tallZone: 1.5 },
  ward: { windowWall: 0.7, archways: 0.7, longHall: 2 },
  playroom: { tallZone: 1, pillarForest: 1, windowWall: 0.7 },
  airport: { windowWall: 0.7, tallZone: 1, pillarForest: 2 },
  subway: { longHall: 1.5, archways: 0.8, lowZone: 0.7 },
  arcade: { lowZone: 0.8, tallZone: 0.7, longHall: 1 },
  supermarket: { longHall: 1.2, tallZone: 1, windowWall: 0.6 },
};

// Åpne nivåer (personligheten) får heller søyler og høye partier, trange heller lave partier.
const OPEN_BIAS = { pillarForest: 0.6, tallZone: 0.8, lowZone: -0.8, longHall: 0.4 };

/** Vekten til motivet med egenskapene (traits.motifs fra varianten og traits.open fra personligheten). */
export function motifWeight(theme, id, traits = null) {
  const base = MOTIF_POOLS[theme]?.[id] ?? 0;
  return base * (traits?.motifs?.[id] ?? 1) * Math.exp((traits?.open ?? 0) * (OPEN_BIAS[id] ?? 0));
}

/**
 * Legger inn ett til tre motiver (høyst traits.maxMotifs: de første nivåene i Noclip er rolige, gen/noclip-levels.js). Returnerer
 * id-ene som ble bygget (også i level.motifs, som ikke lagres).
 */
export function addMotifs(level, rand, traits = null) {
  if (!MOTIF_POOLS[level.theme] || traits?.maxMotifs === 0) return [];
  const want = Math.min(traits?.maxMotifs ?? 3, 1 + (rand() < 0.45 ? 1 : 0) + (rand() < 0.15 ? 1 : 0));
  // Planløsningene kan si fra om motiver som ikke passer der (noMotifs i gen/layouts.js: søyler midt i konkurransebassenget).
  const blocked = new Set((level.layout ?? '').split('+').flatMap((name) => LAYOUTS[level.theme]?.[name]?.noMotifs ?? []));
  let ids = Object.keys(MOTIF_POOLS[level.theme]).filter((id) => motifWeight(level.theme, id, traits) > 0 && !blocked.has(id));
  const done = [];
  while (done.length < want && ids.length) {
    let r = rand() * ids.reduce((s, id) => s + motifWeight(level.theme, id, traits), 0);
    const id = ids.find((x) => (r -= motifWeight(level.theme, x, traits)) < 0) ?? ids[ids.length - 1];
    ids = ids.filter((x) => x !== id);
    if (MOTIFS[id](level, rand)) done.push(id);
  }
  if (done.length) level.motifs = done;
  return done;
}
