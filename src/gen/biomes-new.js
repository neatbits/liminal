// Inngangsfunksjonene for de tre nye hovedtemaene (gen/index.js): T-banestasjonen, arkadehallen og supermarkedet.
// Hvert tema har tre planløsninger i gen/layouts.js og faller tilbake på én åpen sal når rommet er for lite. Ren logikk.
import { TILE } from '../core/level.js';
import { autoLights } from '../core/ops.js';
import { getTheme } from '../core/themes.js';
import { fillInterior } from './util.js';
import { buildLayout } from './layouts.js';
import { note } from './floorplan.js';

function make(level, rand, { layout, fallback, kind, doors, flicker = 0.05, broken = 0.05 }) {
  const wanted = layout === 'gallery' ? fallback : layout;
  if (buildLayout(level, rand, { wanted, doors, flicker, broken })) return;
  fillInterior(level, TILE.FLOOR);
  note({ level }, kind, { x0: 1, z0: 1, x1: level.w - 2, z1: level.h - 2 });
  autoLights(level, { spacing: getTheme(level.theme).lightSpacing, rand, flicker, broken });
}

export const subway = (level, rand, { layout } = {}) => make(level, rand, {
  layout, fallback: 'platforms', kind: 'subconcourse', doors: { closed: 0.3, ajar: 0.25, open: 0.45 }, flicker: 0.07, broken: 0.05,
});

export const arcade = (level, rand, { layout } = {}) => make(level, rand, {
  layout, fallback: 'arcadeFloor', kind: 'arcadefloor', doors: { closed: 0.25, ajar: 0.25, open: 0.5 }, flicker: 0.06, broken: 0.14,
});

export const supermarket = (level, rand, { layout } = {}) => make(level, rand, {
  layout, fallback: 'aisles', kind: 'marketfloor', doors: { closed: 0.35, ajar: 0.2, open: 0.45 }, flicker: 0.04, broken: 0.04,
});
