// Døgnet over de hundre nivåene i Noclip: vinduene viser dag i starten, så gyllen time, skumring og natt mot slutten (butikken man
// kommer til etter nivå 100 er lørdag ettermiddag igjen, gen/noclip-ending.js). Hvert nivå får en blanding av to tider
// (`level.skyBlend`, core/windows.js skyOf), så nabonivåene nesten er like. De sjeldne nivåene har sin egen himmel. Ren logikk.
import { getTheme } from '../core/themes.js';

/** [nivå, tid]: tiden ligger fast fram til neste punkt begynner å blande inn. Etter det siste: det siste. */
export const ARC = [[1, 'day'], [38, 'day'], [60, 'golden'], [74, 'dusk'], [86, 'night']];

/** Blandingen for nivå `depth`: { from, to, t }. */
export function noclipSky(depth) {
  const k = ARC.findIndex(([d]) => d > depth);
  if (k <= 0) return { from: ARC.at(k < 0 ? -1 : 0)[1], to: ARC.at(k < 0 ? -1 : 0)[1], t: 0 };
  const [[d0, from], [d1, to]] = [ARC[k - 1], ARC[k]];
  return { from, to, t: Math.round(((depth - d0) / (d1 - d0)) * 100) / 100 };
}

/** Den nærmeste av de faste tidene (himmelkuppelen, glasstaket og sidepanelet kjenner bare dem). */
export const nearestSky = ({ from, to, t }) => (t < 0.5 ? from : to);

/** Landskapet blir aldri mørkere enn skumring: om natta var feltet nesten svart, og det er der man skal finne veien. */
export const OUTDOOR_LATEST = 'dusk';

/**
 * Setter døgnets himmel på nivået (og etasjene over). Landskapet får den nærmeste faste tiden (kuppelen og dagslyset har bare dem),
 * høyst OUTDOOR_LATEST; nivåer uten vinduer får den også, så det står riktig i sidepanelet.
 */
export function applyNoclipSky(level, depth) {
  const blend = noclipSky(depth);
  for (const l of [level, ...(level.storeys ?? [])]) {
    l.sky = nearestSky(blend);
    if (getTheme(l.theme)?.outdoor) {
      if (l.sky === 'night') l.sky = OUTDOOR_LATEST;
      delete l.skyBlend;
    } else l.skyBlend = blend;
  }
  return level;
}
