// Biblioteket (core/themes-library.js): planløsningene i gen/library-layouts.js – salene med hyllerader, lesesalene langs en gang
// og magasinet, alene eller to side om side. For små rom til dem blir én sal med hyllerader.
import { TILE } from '../core/level.js';
import { autoLights } from '../core/ops.js';
import { getTheme } from '../core/themes.js';
import { fillInterior } from './util.js';
import { buildLayout } from './layouts.js';
import { note } from './floorplan.js';

export function library(level, rand, { layout } = {}) {
  const wanted = layout === 'gallery' ? 'halls' : layout; // eksemplene (vary: false) får salene
  if (buildLayout(level, rand, { wanted, doors: { closed: 0.3, ajar: 0.3, open: 0.4 }, flicker: 0.04, broken: 0.04 })) return;
  fillInterior(level, TILE.FLOOR);
  note({ level }, 'stacks', { x0: 1, z0: 1, x1: level.w - 2, z1: level.h - 2 });
  autoLights(level, { spacing: getTheme(level.theme).lightSpacing, rand, flicker: 0.04, broken: 0.04 });
}
