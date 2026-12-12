// De gjemte endene i Pool Day (view3d/pool-rest.js): seks ender i egne farger, lagt rundt i hallen – bak palmen, oppå peisen, under en
// benk, bak planten i hjørnet på terrassen, ved foten av trappen og på sidebordet i peiskroken. Finner man en (E), settes den på benken
// under tavla, og den huskes (core/pool-keep.js hidden). Plassene regnes ut fra gjenstandene i hallen (gen/pool-day.js). Ren logikk.
import { objectPose } from './object-pose.js';
import { secondColor } from './pool-ducks.js';

const duck = (id, label, color, pattern) => ({ id, label, color, second: secondColor(color), pattern });

/** Endene, og hvor hver ligger: ved en gjenstand (of: id i hallen, og at: ruten den står i) – oppå den (top) eller ved siden av (off: [x, z] m). */
export const HIDDEN = Object.freeze([
  { ...duck('copper', 'Copper', '#b8733a', 0), of: 'pottedpalm', at: [2, 17], off: [-0.85, -0.2] },
  { ...duck('ember', 'Ember', '#a0182c', 7), of: 'fireplace', at: [1, 24], top: true, off: [0, 0.4] }, // oppå hylla over peisen, ut mot den ene enden
  { ...duck('pearl', 'Pearl', '#ece6f4', 2), of: 'indoorbench', at: [12, 26], off: [0.1, 0.05], under: true },
  { ...duck('jade', 'Jade', '#3f9e6e', 1), of: 'palmplant', at: [33, 2], off: [0.55, -0.5] },
  { ...duck('silver', 'Silver', '#b9c0c8', 6), of: 'yucca', at: [34, 24], off: [-0.75, -0.9] },
  { ...duck('ink', 'Ink', '#23304f', 3), of: 'sidetable', at: [2, 26], top: true, off: [0.32, 0] },
]);

export const hiddenById = (id) => HIDDEN.find((h) => h.id === id) ?? null;

/** Plassen til den gjemte anda h i rommet level: { x, y, z, yaw }, eller null om gjenstanden ikke er der. */
export function hiddenSpot(level, h) {
  const o = (level.objects ?? []).find((q) => q.id === h.of && q.x === h.at[0] && q.z === h.at[1]);
  if (!o) return null;
  const p = objectPose(level, o);
  const [ox, oz] = h.off ?? [0, 0];
  return { x: p.x + ox, y: h.top ? p.y + p.h : p.y, z: p.z + oz, yaw: (h.id.length * 1.7) % (Math.PI * 2) };
}

/**
 * Hyllen der de funne står: oppå benken under tavla (indoorbench mot østveggen), på rad langs den. slot 0–5; null uten benken.
 */
export function shelfSpot(level, slot) {
  const o = (level.objects ?? []).find((q) => q.id === 'indoorbench' && q.rot === 1);
  if (!o) return null;
  const p = objectPose(level, o);
  const along = (slot - (HIDDEN.length - 1) / 2) * 0.2;
  return { x: p.x, y: p.y + p.h, z: p.z + along, yaw: -Math.PI / 2 }; // vender ut i hallen (mot vest)
}
