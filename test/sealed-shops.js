// Felles for testene av kjøpesenteret: stengte butikker med hel glassfront (gen/mall-shop-layout.js closedGlass) er lukket med vilje,
// så de teller ikke som rom man ikke kommer til. Alt annet skal henge sammen.
import { labelRegions } from '../src/gen/util.js';
import { SHOPFRONT } from '../src/core/shopfronts.js';

/** Størrelsen på de delene man ikke kan gå til, og som heller ikke er en stengt butikk bak glass. */
export function strayRegions(level) {
  const { labels, sizes } = labelRegions(level);
  const main = sizes.indexOf(Math.max(...sizes));
  const glazed = new Set();
  const { w } = level;
  labels.forEach((k, i) => {
    if (k < 0) return;
    for (const j of [i - w, i + w]) if (labels[j] < 0 && level.meta[j] & SHOPFRONT) glazed.add(k);
  });
  return sizes.filter((_, k) => k !== main && !glazed.has(k));
}
