// De hundre nivåene i Noclip: alltid de samme, i samme rekkefølge, så alle går gjennom det samme – og brev nr. n ligger alltid på
// nivå n (gen/letters.js), med tingene det snakker om (gen/story.js). Temaene (og variantene) er planlagt for mest mulig variasjon
// (gen/noclip-plan.js, laget av scripts/plan-noclip-levels.mjs): jevnt fordelt, alle variantene, og de første gangene et sted
// dukker opp der brevet sier det (det første bassenget på nivå 11, hotellet med bjella på 16, flyplassen på 25 …). Hvert nivå
// lages fra sitt eget frø (gen/zones.js); blir et nivå feil, gis det et annet frø i SEEDS. På nivå 100 står en dør i gangen ut, rett inn i butikken (gen/end-store.js).
// Variasjonen styres: planløsningene går på rundgang per tema (alle brukes, ingen to ganger på rad i samme tema), spesialrommene
// er fordelt jevnt fra nivå CALM.SPECIALS (gen/noclip-specials.js, laget av scripts/plan-noclip-specials.mjs), og de første
// nivåene er rolige (vanlige varianter og planløsninger, få motiver; stemningen følger dybden i gen/noclip.js noclipMood).
// Ren data og logikk.
import { LAYOUTS, isMaze } from './layouts.js';
import { SPECIAL_PLAN } from './noclip-specials.js';
import { VARIANTS } from './variants.js';
import { PLAN } from './noclip-plan.js'; // nivå 1–100: «tema» eller «tema:variant» (scripts/plan-noclip-levels.mjs)
import { planRhythm } from './noclip-rhythm.js';
import { MEZZANINE } from './mezzanine.js';
import { SCENE_LAYOUTS } from './noclip-scenes.js';

/** Frøet alle nivåene lages fra (levelSeed). */
export const NOCLIP_SEED = 1984;

/** De rolige første nivåene: ingen motiver til og med NONE, høyst ett til og med ONE, ingen spesialrom før SPECIALS. */
export const CALM = { NONE: 5, ONE: 10, SPECIALS: 11 };

/**
 * Rekkefølgen planløsningene brukes i per tema: den vanlige først, de mest uvante sist, så de første
 * gangene et tema dukker opp, er de rolige. Temaer som ikke står her, bruker LAYOUTS i katalogens rekkefølge.
 */
const LAYOUT_ORDER = {
  // Mest store, firkantede rom (rooms); ikke salen med bakke ned (gen/zones.js zoneLevel). Labyrintene (maze, canyon, softmaze,
  // canals og hotellets staff) står i rundgangen bare så de andre nivåene ble der de var: withoutMazes bytter dem ut.
  backrooms: ['rooms', 'pillars', 'rooms', 'halls', 'classic', 'rooms', 'canyon', 'lowrooms', 'rooms'],
  playroom: ['classic', 'softmaze', 'ballsea', 'tower', 'blacklight', 'trampolines'], // trampolineparken bare for variantene som er bygget for den (OWN_ONLY)
  // Poolrooms: alle åtte på de ni nivåene. Katedralen, The Deep End (to ganger) og dampbadet har sin egen; de fem andre nivåene
  // får resten i denne rekkefølgen: konkurransehallen til The Lido (18), og det grunne bassenget (86) blir strandbassenget.
  pool: ['classic', 'competition', 'canals', 'lagoon', 'beach', 'cathedral', 'abyss', 'bathhouse'],
};

/** Rundgangen slik den ble lagt, med labyrintene: den bestemmer fortsatt nivåene, så de andre nivåene står der de sto. */
const roundOf = (theme) => LAYOUT_ORDER[theme] ?? Object.keys(LAYOUTS[theme] ?? {}).filter((id) => id !== 'slope');

/** Planløsningene i temaets rundgang i Noclip (ikke salen med bakke ned, gen/zones.js zoneLevel, og ingen labyrinter). */
export const noclipLayouts = (theme) => roundOf(theme).filter((id) => !isMaze(theme, id));

/** Planløsninger som bare kommer med en variant som er bygget for dem, ikke i rundgangen. */
const OWN_ONLY = ['trampolines'];

/**
 * Planløsninger som er bestemt for et nivå, utenom rundgangen: Level 0 med bakken ned i salen (gen/level0-layouts.js slope) er det
 * første nivået man kommer inn i (gen/zones.js legger den høye enden i vest). Mezzaninen (gen/mezzanine.js) er et nivå for seg.
 */
// Scenene fra brevene (gen/noclip-scenes.js) tar plassen i rundgangen; lagunen, som rundgangen ga nivå 63, får grotten på 26 (som
// varianten ønsker seg) i stedet for den vanlige, som også står på 11. Nivå 41 er sengeposten med rader av senger (brev 41:
// «every bed made perfectly and a clipboard on each one», gen/story-more.js); den byttet plass med den vanlige på 53. Nivå 35 er
// bodene i kjelleren (brev 35: «Storage cages, every one locked, each with a cardboard box inside and a name on the box»); de
// byttet plass med den vanlige kjelleren på 50 (der bokgangen står nå: STACKS_WAS). Det åpne kontorlandskapet, som rundgangen ga
// nivå 2 (nå scenen med de like rommene), står på 85 i stedet for cellekontoret, som også står på 7.
const FIXED_LAYOUTS = { 1: 'slope', 26: 'lagoon', 35: 'storage', 41: 'nightingale', 53: 'classic', 85: 'open', [MEZZANINE.DEPTH]: 'mezzanine', ...SCENE_LAYOUTS };

/**
 * Biblioteket (gen/library.js) står på tre nivåer der planen hadde noe annet (gen/noclip-plan.js): uten spesialrom, ting fra
 * brevet, telefon eller lås, og der brevet ikke nevner stedet. Rundgangen for de andre temaene regnes med det som sto der
 * (`was`), så alle andre nivåer beholder planløsningene sine; biblioteket får sine tre etter tur (salene, lesesalene, magasinet).
 */
export const LIBRARY_LEVELS = {
  21: { was: 'office:retro', layout: 'halls' },
  30: { was: 'office:night', layout: 'reading' },
  93: { was: 'hotel', layout: 'closed' },
};
/**
 * De tre nye hovedtemaene (T-banen, arkadehallen og supermarkedet) står på tre nivåer hver – ett per planløsning – der
 * planen hadde en duplikatvariant; rundgangen regnes med `was` som før, så alle andre nivåer beholder sine planløsninger.
 */
export const NEW_BIOME_LEVELS = {
  9: { was: 'backrooms:classic', layout: 'arcadeFloor' },
  10: { was: 'garage:classic', layout: 'platforms' },
  34: { was: 'pool:deep', layout: 'ticketHall' },
  51: { was: 'office:classic', layout: 'warehouse' },
  60: { was: 'backrooms:harsh', layout: 'lanes' },
  73: { was: 'office:daylight', layout: 'backroom' },
  76: { was: 'airport:redeye', layout: 'underpass' },
  99: { was: 'school:classic', layout: 'backofhouse' },
};
/**
 * Bokgangen (gen/book-stacks.js, brev 50: «I keep finding blank sheets») står der et kjellernivå var: rundgangen regnes med kjelleren,
 * så de andre kjellernivåene beholder planløsningene sine.
 */
const STACKS_WAS = { 50: 'basement' };
/** Havet (gen/sea.js, brev 78: «nothing is humming») står der et sykehusnivå var: rundgangen regnes som før. */
const SEA_WAS = { 78: 'ward' };
/** Flyturen over betongbyen (gen/flight.js) står der et parkeringsnivå var. */
const FLIGHT_WAS = { 39: 'garage:wet' };
/** Det våte parkeringshuset flyttet fra 39 til 58, der et vanlig sto: planløsningen og rundgangen regnes som før. */
const VARIANT_WAS = { 58: 'garage:classic' };
/** Gymsalen (65) og pakkehallen (66, gen/overlook-scenes-b.js) står der et lekerom og et sykehus var: rundgangen og gangene regnes som før. */
const HALL_WAS = { 65: 'playroom:neon', 66: 'ward:old' };
/** Kinosalen (28), svømmehallen bak glass (55) og vinterhagen (61): nye sjeldne biomer i Noclip. */
const RARE_NEW_WAS = { 28: 'backrooms:harsh', 55: 'playroom:pickup', 61: 'office:cubicles' };
/** Nivåene man går i betongbyen (gen/city-levels.js) står der utsiktsnivåer i en skole og to kjellere var: rundgangen regnes som før. */
const CITY_WAS = { 3: 'mall:classic', 43: 'school:grey', 88: 'basement:low', 98: 'basement:service' }; // 3: T-banen, der supermarkedet med reolene sto
const OWN_WAS = { ...STACKS_WAS, ...SEA_WAS, ...FLIGHT_WAS, ...RARE_NEW_WAS, ...CITY_WAS };
const FIXED_THEME = { ...LIBRARY_LEVELS, ...NEW_BIOME_LEVELS };
const PLAN_WAS = PLAN.map((entry, i) => FIXED_THEME[i + 1]?.was ?? OWN_WAS[i + 1] ?? HALL_WAS[i + 1] ?? VARIANT_WAS[i + 1] ?? entry);

/** Frø for enkeltnivåer som må lages på nytt (nivå → frø), når et nivå ble feil. */
const SEEDS = {
  1: 533548, // (valgt da nivå 1 var store rom: 61 × 63 ga en veltet stol i en stolhaug som ikke fikk plass; bakken får 69 × 40)
};

/**
 * Planløsningen hvert nivå får: neste i temaets rundgang. En variant som er bygget for én planløsning (vekt 3 eller mer, som
 * The Deep End og avgrunnen), får den; ellers hoppes det over dem varianten nesten aldri har (vekt under 1).
 */
function layoutSchedule() {
  const parsed = PLAN_WAS.map((entry) => {
    const [theme, variant] = entry.split(':');
    const wish = VARIANTS[theme]?.find((v) => v.id === variant)?.layouts ?? {};
    return { theme, wish, own: Object.entries(wish).find(([, weight]) => weight >= 3)?.[0] ?? null };
  });
  const next = {};
  const last = {};
  return parsed.map(({ theme, wish, own }, i) => {
    const ahead = parsed.slice(i + 1).find((p) => p.theme === theme)?.own; // neste gang temaet kommer, om varianten bestemmer
    let chosen = own;
    const order = roundOf(theme);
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

/**
 * Labyrintene (gen/layouts.js isMaze) er ute av Noclip: der rundgangen ga en, får nivået den første i temaets rundgang som
 * varianten vil ha og som ikke er den samme som forrige eller neste gang temaet kommer. Bare de nivåene endres.
 */
function withoutMazes(plan) {
  const parsed = PLAN_WAS.map((entry) => entry.split(':'));
  const out = [...plan];
  out.forEach((id, i) => {
    const [theme, variant] = parsed[i];
    if (!id || !isMaze(theme, id)) return;
    const wish = VARIANTS[theme]?.find((v) => v.id === variant)?.layouts ?? {};
    const near = (from, step) => {
      for (let k = from + step; k >= 0 && k < out.length; k += step) if (parsed[k][0] === theme) return out[k];
      return null;
    };
    const [before, after] = [near(i, -1), near(i, 1)];
    out[i] = noclipLayouts(theme).find((c) => !OWN_ONLY.includes(c) && (wish[c] ?? 1) >= 1 && c !== before && c !== after) ?? null;
  });
  return out;
}

const LAYOUT_PLAN = withoutMazes(layoutSchedule());
const RHYTHM_PLAN = planRhythm(PLAN.length); // størrelse og tetthet (gen/noclip-rhythm.js)
// Aulaen på 69 i stor størrelse ble et platå 5 m oppe bak amfiet som man ikke nådde (89 % av gulvet når man i vanlig størrelse):
// 69 og 70 bytter størrelse, så blokken har de samme størrelsene og rytmen holder (ikke tre vanlige på rad).
export const OWN_SIZE = { 69: 'medium', 70: 'large' };

export const NOCLIP_LEVELS = PLAN.map((entry, i) => {
  const [theme, variant = null] = entry.split(':');
  const depth = i + 1;
  return { depth, theme, variant, seed: SEEDS[depth] ?? null, layout: FIXED_LAYOUTS[depth] ?? FIXED_THEME[depth]?.layout ?? (OWN_WAS[depth] ? null : LAYOUT_PLAN[i]), special: SPECIAL_PLAN[depth] ? [SPECIAL_PLAN[depth]] : null,
    maxMotifs: depth <= CALM.NONE ? 0 : depth <= CALM.ONE ? 1 : null, ...RHYTHM_PLAN[i], ...(OWN_SIZE[depth] ? { size: OWN_SIZE[depth] } : {}) };
});

/** Hvor mange nivåer det er; på det siste fører en dør rett inn i butikken (gen/end-store.js). */
export const LAST_LEVEL = NOCLIP_LEVELS.length;

/** Nivå nr. depth (1 = Level 0 ved butikken), eller null utenfor de hundre. */
export const noclipLevel = (depth) => NOCLIP_LEVELS[depth - 1] ?? null;

/** Temaet gangene mellom nivåene planlegges etter (gen/seam-kinds.js): det som sto der, for salene som fikk et nytt. */
export const seamTheme = (depth) => HALL_WAS[depth]?.split(':')[0] ?? noclipLevel(depth)?.theme;

/** Frøet nivået lages fra: det faste for nivået, ellers fra NOCLIP_SEED. */
export function levelSeed(depth) {
  return noclipLevel(depth)?.seed ?? (NOCLIP_SEED + depth * 7919) >>> 0;
}
