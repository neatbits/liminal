// Uendelige nivåer: når man går gjennom en dør til ingensteds i gåmodus, havner man i et
// nytt, generert rom med et annet tema – «Level 1», «Level 2» … Av og til er det en lang korridor
// som er lengre innenfra enn utenfra. Aldri det samme rommet igjen, og ingen vei tilbake. Ren logikk.
import { ROAM_THEMES, getTheme } from '../core/themes.js';
import { generateLevel } from './index.js';
import { corridorLevel, CORRIDOR_THEMES } from './corridors.js';
import { hallsLevel, HALLS_THEME } from './concrete-halls.js';
import { rareLevel, RARE_CHANCE, RARE_THEMES_IDS } from './rare-levels.js';
import { variedDims } from './sizes.js';
import { pickTint } from '../core/tints.js';
import { addFloors } from './mixed-floors.js';
import { levelTraits, levelName } from './variants.js';
import { mulberry32 } from '../core/rng.js';

const TINT_CHANCE = 0.25; // så ofte et nytt rom får en egen lysfarge (core/tints.js)
const HALLS_CHANCE = 0.05; // betongsalene (gen/concrete-halls.js): sjeldne, fra Level 2, aldri to ganger på rad

/** Neste tema: et annet enn det forrige, tilfeldig blant resten. */
export function nextTheme(prev, rand) {
  const options = ROAM_THEMES.filter((id) => id !== prev);
  return options[Math.floor(rand() * options.length)];
}

/**
 * Nivå nummer `depth` (1, 2, …) etter et rom med temaet `prevTheme`. Har alltid utganger videre, og
 * er alltid et nytt rom med et annet tema enn det forrige. corridor: en lang gang med fast mønster
 * (uendelig i gåmodus); odds.corridor = sjansen (fra stemningen, gen/moods.js), odds.rare = false: ingen sjeldne nivåer (og heller ikke uten avvik). scale = størrelsen
 * på nye rom og korridorer (gen/sizes.js, 1 = Medium).
 * Sjelden (HALLS_CHANCE, øverst i samme trekning, så de andre sjansene er uendret): betongsalene. Rett under dem (RARE_CHANCE)
 * et av de andre sjeldne nivåene (gen/rare-levels.js: dynene, cisternen, trapperommet, glassbroen), aldri etter et sjeldent nivå.
 * @returns {{ level, label, kind: 'room' | 'corridor' | 'halls' | 'rare' }}
 */
export function nextLevel(depth, prevTheme, rand, odds = { corridor: 0.2 }, scale = 1, forced = null) {
  const r = rand();
  if (!forced && r < odds.corridor) {
    const options = CORRIDOR_THEMES.filter((id) => id !== prevTheme);
    const theme = options[Math.floor(rand() * options.length)];
    return { level: corridorLevel(theme, rand, `Level ${depth}`, scale), label: getTheme(theme).label, kind: 'corridor' };
  }
  if (!forced && depth >= 2 && prevTheme !== HALLS_THEME && r >= 1 - HALLS_CHANCE) {
    return { level: hallsLevel(rand, `Level ${depth}`, scale), label: getTheme(HALLS_THEME).label, kind: 'halls' };
  }
  const rarePrev = prevTheme === HALLS_THEME || RARE_THEMES_IDS.includes(prevTheme);
  const rareOk = odds.rare !== false && (odds.loops > 0 || odds.corridor > 0); // bare der stemningen har avvik (ikke Normal)
  if (!forced && depth >= 2 && !rarePrev && rareOk && r >= 1 - HALLS_CHANCE - RARE_CHANCE && r < 1 - HALLS_CHANCE) {
    const { level, theme } = rareLevel(rand, `Level ${depth}`, scale, prevTheme);
    return { level, label: getTheme(theme).label, kind: 'rare' };
  }
  const theme = forced ?? nextTheme(prevTheme, rand); // forced: et bestemt tema (Noclip: Level 0 først)
  const seed = 1 + Math.floor(rand() * 1e9);
  // Varianten og personligheten (gen/variants.js) bestemmes først: de kan gjøre nivået mye større eller mindre.
  const traits = levelTraits(theme, mulberry32(seed ^ 0x7a17));
  const [w, h] = variedDims(theme, scale * traits.scale, rand);
  const level = generateLevel({ theme, w, h, seed, name: `Level ${depth}`, traits });
  if (rand() < TINT_CHANCE && !level.tint) level.tint = pickTint(rand); // varianten kan ha valgt en selv
  if (odds.floors !== false) addFloors(level, rand); // floors: false (The Descent: én etasje, trappene går ned mellom nivåene) – ellers opptil tre etasjer, oftest med hvert sitt tema (gen/mixed-floors.js)
  return { level, label: levelName(level), kind: 'room' }; // variantens navn («The Grotto»), ellers temaets
}
