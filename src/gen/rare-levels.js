// De sjeldne nivåene i den uendelige utforskingen (gen/endless.js), hvert med sitt skjulte tema (core/themes-rare.js): sjeldne,
// fra Level 2, aldri to like på rad. Betongsalene (gen/concrete-halls.js) har sin egen sjanse som før; de andre deler RARE_CHANCE.
// I Noclip står de på faste plasser (gen/noclip-plan.js) og bygges av gen/zone-own.js. Se docs/rare-levels.md. Ren logikk.
import { dunesLevel, DUNES_THEME } from './dunes.js';
import { cisternLevel, CISTERN_THEME } from './cistern.js';
import { stairwellLevel, STAIRWELL_THEME } from './stairwell.js';
import { skybridgeLevel, SKYBRIDGE_THEME } from './skybridge.js';
import { lotLevel, LOT_THEME } from './empty-lot.js';
import { whiteoutLevel, WHITEOUT_THEME } from './whiteout.js';
import { atriumLevel, ATRIUM_THEME } from './atrium.js';
import { stacksLevel, STACKS_THEME } from './book-stacks.js';
import { conservatoryLevel, CONSERVATORY_THEME } from './conservatory.js';
import { cinemaLevel, CINEMA_THEME } from './cinema.js';

export const RARE_CHANCE = 0.08; // til sammen, for de åtte under (betongsalene i tillegg: 0,05)

/** id → { theme, build(rand, name, scale) }. */
export const RARE_LEVELS = {
  dunes: { theme: DUNES_THEME, build: dunesLevel },
  cistern: { theme: CISTERN_THEME, build: cisternLevel },
  stairwell: { theme: STAIRWELL_THEME, build: (rand, name) => stairwellLevel(rand, name) },
  skybridge: { theme: SKYBRIDGE_THEME, build: (rand, name) => skybridgeLevel(rand, name) },
  lot: { theme: LOT_THEME, build: lotLevel },
  whiteout: { theme: WHITEOUT_THEME, build: whiteoutLevel },
  atrium: { theme: ATRIUM_THEME, build: atriumLevel },
  bookstacks: { theme: STACKS_THEME, build: (rand, name) => stacksLevel(rand, name) }, // bokgangen (gen/book-stacks.js)
  conservatory: { theme: CONSERVATORY_THEME, build: conservatoryLevel }, // vinterhagen (gen/conservatory.js)
  cinema: { theme: CINEMA_THEME, build: cinemaLevel }, // kinosalen (gen/cinema.js)
};

export const RARE_THEMES_IDS = Object.values(RARE_LEVELS).map((r) => r.theme);

/** Et av de sjeldne nivåene (ikke det samme temaet som forrige nivå): { level, theme }. */
export function rareLevel(rand, name, scale = 1, prevTheme = null) {
  const options = Object.values(RARE_LEVELS).filter((r) => r.theme !== prevTheme);
  const pick = options[Math.floor(rand() * options.length)];
  return { level: pick.build(rand, name, scale), theme: pick.theme };
}
