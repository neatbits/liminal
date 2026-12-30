// Første tur i Noclip: korte hint i butikken, ett om gangen – gå og se deg rundt, lommelykten, E, og hvor lageret er. Hvert
// hint står til man har gjort det (eller en stund har gått), og så kommer neste. Bare første gang (loadRuns().noclip.intro).
// Ren logikk; view3d/noclip-intro.js viser dem.

/** text: [mus og tastatur, berøring]. done(f): gjort, med f = { walked (m), turned (rad), flash (lommelykten har vært på), used (E) }. */
export const INTRO = [
  { id: 'walk', text: ['WASD to walk · move the mouse to look around', 'Left thumb to walk · right thumb to look around'],
    done: (f) => f.walked > 4 && f.turned > 0.8, min: 6, max: 35 },
  { id: 'flash', text: ['F – flashlight', 'Tap the light button for your flashlight'], done: (f) => f.flash, min: 5, max: 18 },
  { id: 'use', text: ['E – open doors, take down letters', 'Tap Use to open doors and take down letters'], done: (f) => f.used, min: 5, max: 15 },
  { id: 'store', text: ['Home & Home — just a small furniture store. Walk around outside or step in; the storeroom is at the back.', 'Home & Home — just a small furniture store. Walk around outside or step in; the storeroom is at the back.'],
    done: () => false, min: 10, max: 10 },
];

/**
 * Neste steg: { index, elapsed } etter dt sekunder med faktaene f. Et steg er ferdig når det er gjort (og har stått minst `min`
 * sekunder) eller har stått i `max`. index === INTRO.length: ferdig.
 */
export function stepIntro({ index, elapsed }, dt, f) {
  const step = INTRO[index];
  if (!step) return { index, elapsed };
  const t = elapsed + dt;
  if ((t >= step.min && step.done(f)) || t >= step.max) return { index: index + 1, elapsed: 0 };
  return { index, elapsed: t };
}

/** Teksten for steget (touch: berøring). */
export const introText = (index, touch = false) => INTRO[index]?.text[touch ? 1 : 0] ?? null;
