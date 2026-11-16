// De hundre nivåene i Noclip: alltid de samme, i samme rekkefølge, så alle går gjennom det samme – og brev nr. n ligger alltid på
// nivå n (gen/letters.js), med tingene det snakker om (gen/story.js). Temaene (og variantene) er planlagt for mest mulig variasjon
// (gen/noclip-plan.js, laget av scripts/plan-noclip-levels.mjs): jevnt fordelt, alle variantene, og de første gangene et sted
// dukker opp der brevet sier det (det første bassenget på nivå 11, hotellet med bjella på 16, flyplassen på 25 …). Hvert nivå
// lages fra sitt eget frø (gen/zones.js); blir et nivå feil, gis det et annet frø i SEEDS. På nivå 100 står en dør i gangen ut, rett inn i butikken (gen/end-store.js).
// Variasjonen styres: planløsningene går på rundgang per tema (alle brukes, ingen to ganger på rad i samme tema), spesialrommene
// er fordelt jevnt fra nivå CALM.SPECIALS (gen/noclip-specials.js, laget av scripts/plan-noclip-specials.mjs), og de første
// nivåene er rolige (vanlige varianter og planløsninger, få motiver; stemningen følger dybden i gen/noclip.js noclipMood).
// Ren data og logikk.
import { LAYOUTS } from './layouts.js';
import { SPECIAL_PLAN } from './noclip-specials.js';
import { VARIANTS } from './variants.js';
import { PLAN } from './noclip-plan.js'; // nivå 1–100: «tema» eller «tema:variant» (scripts/plan-noclip-levels.mjs)
import { planRhythm } from './noclip-rhythm.js';
import { MEZZANINE } from './mezzanine.js';

/** Frøet alle nivåene lages fra (levelSeed). */
export const NOCLIP_SEED = 1984;

/** De rolige første nivåene: ingen motiver til og med NONE, høyst ett til og med ONE, ingen spesialrom før SPECIALS. */
export const CALM = { NONE: 5, ONE: 10, SPECIALS: 11 };

/**
 * Rekkefølgen planløsningene brukes i per tema: den vanlige først, de mest uvante sist (labyrinten i Level 0), så de første
 * gangene et tema dukker opp, er de rolige. Temaer som ikke står her, bruker LAYOUTS i katalogens rekkefølge.
 */
const LAYOUT_ORDER = {
  // Mest store, firkantede rom (rooms); ikke salen med bakke ned (gen/zones.js zoneLevel). Labyrinten kom bare med The Yellow Maze,
  // som ikke er i Noclip lenger (gen/variants.js).
  backrooms: ['rooms', 'pillars', 'rooms', 'halls', 'classic', 'rooms', 'canyon', 'lowrooms', 'rooms'],
  playroom: ['classic', 'softmaze', 'ballsea', 'tower', 'blacklight', 'trampolines'], // trampolineparken bare for variantene som er bygget for den (OWN_ONLY)
  // Poolrooms: alle åtte på de ni nivåene. Katedralen, The Deep End (to ganger) og dampbadet har sin egen; de fem andre nivåene
  // får resten i denne rekkefølgen: konkurransehallen til The Lido (18), og det grunne bassenget (86) blir strandbassenget.
  pool: ['classic', 'competition', 'canals', 'lagoon', 'beach', 'cathedral', 'abyss', 'bathhouse'],
};

/** Planløsningene i temaets rundgang i Noclip (ikke salen med bakke ned, gen/zones.js zoneLevel). */
export const noclipLayouts = (theme) => LAYOUT_ORDER[theme] ?? Object.keys(LAYOUTS[theme] ?? {}).filter((id) => id !== 'slope');

/** Planløsninger som bare kommer med en variant som er bygget for dem, ikke i rundgangen. */
const OWN_ONLY = ['trampolines'];

/**
 * Planløsninger som er bestemt for et nivå, utenom rundgangen: Level 0 med bakken ned i salen (gen/level0-layouts.js slope) er det
 * første nivået man kommer inn i (gen/zones.js legger den høye enden i vest). Mezzaninen (gen/mezzanine.js) er et nivå for seg.
 */
const FIXED_LAYOUTS = { 1: 'slope', [MEZZANINE.DEPTH]: 'mezzanine' };

/** Frø for enkeltnivåer som må lages på nytt (nivå → frø), når et nivå ble feil. */
const SEEDS = {
  1: 533548, // (valgt da nivå 1 var store rom: 61 × 63 ga en veltet stol i en stolhaug som ikke fikk plass; bakken får 69 × 40)
};

/**
 * Planløsningen hvert nivå får: neste i temaets rundgang. En variant som er bygget for én planløsning (vekt 3 eller mer, som
 * The Deep End og avgrunnen), får den; ellers hoppes det over dem varianten nesten aldri har (vekt under 1).
 */
function layoutSchedule() {
  const parsed = PLAN.map((entry) => {
    const [theme, variant] = entry.split(':');
    const wish = VARIANTS[theme]?.find((v) => v.id === variant)?.layouts ?? {};
    return { theme, wish, own: Object.entries(wish).find(([, weight]) => weight >= 3)?.[0] ?? null };
  });
  const next = {};
  const last = {};
  return parsed.map(({ theme, wish, own }, i) => {
    const ahead = parsed.slice(i + 1).find((p) => p.theme === theme)?.own; // neste gang temaet kommer, om varianten bestemmer
    let chosen = own;
    const order = noclipLayouts(theme);
    // Den neste i rundgangen som varianten vil ha og som ikke er den samme som forrige eller neste gang; rundgangen fortsetter etter den.
    for (let step = 0; !chosen && step < order.length; step++) {
      const k = (next[theme] ?? 0) + step;
      const id = order[k % order.length];
      if (OWN_ONLY.includes(id) || (wish[id] ?? 1) < 1 || (order.length > 2 && (id === last[theme] || id === ahead))) continue;
      next[theme] = k + 1;
      chosen = id;
    }
    last[theme] = chosen;
    return chosen ?? null;
  });
}

const LAYOUT_PLAN = layoutSchedule();
const RHYTHM_PLAN = planRhythm(PLAN.length); // størrelse og tetthet (gen/noclip-rhythm.js)

export const NOCLIP_LEVELS = PLAN.map((entry, i) => {
  const [theme, variant = null] = entry.split(':');
  const depth = i + 1;
  return { depth, theme, variant, seed: SEEDS[depth] ?? null, layout: FIXED_LAYOUTS[depth] ?? LAYOUT_PLAN[i], special: SPECIAL_PLAN[depth] ? [SPECIAL_PLAN[depth]] : null,
    maxMotifs: depth <= CALM.NONE ? 0 : depth <= CALM.ONE ? 1 : null, ...RHYTHM_PLAN[i] };
});

/** Hvor mange nivåer det er; på det siste fører en dør rett inn i butikken (gen/end-store.js). */
export const LAST_LEVEL = NOCLIP_LEVELS.length;

/** Nivå nr. depth (1 = Level 0 ved butikken), eller null utenfor de hundre. */
export const noclipLevel = (depth) => NOCLIP_LEVELS[depth - 1] ?? null;

/** Frøet nivået lages fra: det faste for nivået, ellers fra NOCLIP_SEED. */
export function levelSeed(depth) {
  return noclipLevel(depth)?.seed ?? (NOCLIP_SEED + depth * 7919) >>> 0;
}
