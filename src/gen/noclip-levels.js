// De hundre nivåene i Noclip: alltid de samme, i samme rekkefølge, så alle går gjennom det samme – og brev nr. n ligger alltid på
// nivå n (gen/letters.js), med tingene det snakker om (gen/story.js). Temaene (og variantene) er planlagt for mest mulig variasjon
// (gen/noclip-plan.js, laget av scripts/plan-noclip-levels.mjs): jevnt fordelt, alle variantene, og de første gangene et sted
// dukker opp der brevet sier det (det første bassenget på nivå 11, hotellet med bjella på 16, flyplassen på 25 …). Hvert nivå
// lages fra sitt eget frø (gen/zones.js); blir et nivå feil, gis det et annet frø i SEEDS. På nivå 100 er det en dør i stedet for en gang videre: tilbake til butikken.
// Variasjonen styres: planløsningene går på rundgang per tema (alle brukes, ingen to ganger på rad i samme tema), spesialrommene
// er fordelt jevnt fra nivå CALM.SPECIALS (gen/noclip-specials.js, laget av scripts/plan-noclip-specials.mjs), og de første
// nivåene er rolige (vanlige varianter og planløsninger, få motiver; stemningen følger dybden i gen/noclip.js noclipMood).
// Ren data og logikk.
import { LAYOUTS } from './layouts.js';
import { SPECIAL_PLAN } from './noclip-specials.js';
import { VARIANTS } from './variants.js';
import { PLAN } from './noclip-plan.js'; // nivå 1–100: «tema» eller «tema:variant» (scripts/plan-noclip-levels.mjs)

/** Frøet alle nivåene lages fra (levelSeed). */
export const NOCLIP_SEED = 1984;

/** De rolige første nivåene: ingen motiver til og med NONE, høyst ett til og med ONE, ingen spesialrom før SPECIALS. */
export const CALM = { NONE: 5, ONE: 10, SPECIALS: 11 };

/**
 * Rekkefølgen planløsningene brukes i per tema: den vanlige først, de mest uvante sist (labyrinten i Level 0), så de første
 * gangene et tema dukker opp, er de rolige. Temaer som ikke står her, bruker LAYOUTS i katalogens rekkefølge.
 */
const LAYOUT_ORDER = {
  // Mest store, firkantede rom (rooms), labyrinten sjelden og sist; ikke salen med bakke ned (gen/zones.js zoneLevel).
  backrooms: ['rooms', 'pillars', 'rooms', 'halls', 'classic', 'rooms', 'canyon', 'lowrooms', 'rooms', 'maze'],
  playroom: ['classic', 'softmaze', 'ballsea', 'tower', 'blacklight'],
};

/** Frø for enkeltnivåer som må lages på nytt (nivå → frø), når et nivå ble feil. */
const SEEDS = {
  1: 533548, // store rom i moderat størrelse (61 × 63 ga en veltet stol i en stolhaug som ikke fikk plass, og tungt lyskart)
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
    const order = LAYOUT_ORDER[theme] ?? Object.keys(LAYOUTS[theme] ?? {}).filter((id) => id !== 'slope');
    // Den neste i rundgangen som varianten vil ha og som ikke er den samme som forrige eller neste gang; rundgangen fortsetter etter den.
    for (let step = 0; !chosen && step < order.length; step++) {
      const k = (next[theme] ?? 0) + step;
      const id = order[k % order.length];
      if ((wish[id] ?? 1) < 1 || (order.length > 2 && (id === last[theme] || id === ahead))) continue;
      next[theme] = k + 1;
      chosen = id;
    }
    last[theme] = chosen;
    return chosen ?? null;
  });
}

const LAYOUT_PLAN = layoutSchedule();

export const NOCLIP_LEVELS = PLAN.map((entry, i) => {
  const [theme, variant = null] = entry.split(':');
  const depth = i + 1;
  return { depth, theme, variant, seed: SEEDS[depth] ?? null, layout: LAYOUT_PLAN[i], special: SPECIAL_PLAN[depth] ? [SPECIAL_PLAN[depth]] : null,
    maxMotifs: depth <= CALM.NONE ? 0 : depth <= CALM.ONE ? 1 : null };
});

/** Hvor mange nivåer det er; på det siste fører en dør tilbake til butikken. */
export const LAST_LEVEL = NOCLIP_LEVELS.length;

/** Nivå nr. depth (1 = Level 0 ved butikken), eller null utenfor de hundre. */
export const noclipLevel = (depth) => NOCLIP_LEVELS[depth - 1] ?? null;

/** Frøet nivået lages fra: det faste for nivået, ellers fra NOCLIP_SEED. */
export function levelSeed(depth) {
  return noclipLevel(depth)?.seed ?? (NOCLIP_SEED + depth * 7919) >>> 0;
}
