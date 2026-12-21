// Register for de 15 skreddersydde bakkenivå-rommene i Noclip (gen/craft-levels-a.js og -b.js):
// erstatter gjentakende mezzanin- og sikksakk-/skråbro-baner med varierte romsekvenser, pustepauser,
// vindushaller mot betongbyen og ekte bakkenivå-opplevelser (base = 0 m). Ren logikk.
import { CRAFT_A } from './craft-levels-a.js';
import { CRAFT_B } from './craft-levels-b.js';

const BUILDERS = { ...CRAFT_A, ...CRAFT_B };

export const CRAFT_DEPTHS = Object.freeze(Object.keys(BUILDERS).map(Number).sort((a, b) => a - b));

/** Har nivå nr. depth et skreddersydd bakkenivå-rom? */
export const isCraftLevel = (depth) => !!BUILDERS[depth];

/** Bygger skreddersydd bakkenivå nr. depth, eller null. */
export function craftRoomLevel(depth, rand, name, opts = {}) {
  const fn = BUILDERS[depth];
  return fn ? fn(rand, name, opts) : null;
}
