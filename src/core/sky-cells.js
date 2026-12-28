// Rutene under åpen himmel: i flyturen (gen/flight.js, level.flight) lufta rundt salene og balkongene ut i den, ellers terrassene ut
// mot byen (gen/terraces.js). De har ikke noe tak (taket i ruten er merket OPEN, høyere enn noe tak et nivå ellers kan ha:
// core/level.js HEIGHT_MAX), og i flyturen har lufta (gulvet i 0) heller ikke noe gulv – byen ligger langt nede
// (world/flight-city.js). Veggene fra en slik rute står bare opp til takene på salene (terrassene: til taket på bygget), og
// aldri mot kanten av kartet. Ren logikk.

export const OPEN = 250; // dm: taket i en rute under åpen himmel (høyere enn noe tak i et nivå)

/** Under åpen himmel (en balkong, en terrasse eller lufta)? */
export const skyCell = (level, i) => level.ceilings[i] >= OPEN;

/** Lufta i flyturen: under åpen himmel, uten gulv. */
export const voidCell = (level, i) => !!level.flight && skyCell(level, i) && level.floors[i] === 0;

const roofs = new WeakMap(); // ceilings → taket på bygget (terrassene endres ikke etter at nivået er laget)

/** Taket på bygget rundt terrassene (m): det høyeste taket under tak; null uten ruter under åpen himmel. */
export function openRoof(level) {
  if (level.flight) return level.flight.roof;
  if (roofs.has(level.ceilings)) return roofs.get(level.ceilings);
  let [top, open] = [level.height ?? 3, false];
  for (const c of level.ceilings) {
    if (c >= OPEN) open = true;
    else top = Math.max(top, c / 10);
  }
  const roof = open ? top : null;
  roofs.set(level.ceilings, roof);
  return roof;
}

/** Kanten av kartet sett fra flyturen: gangene i endene og radene ytterst (der står ingen vegg mot lufta). */
export function skyBorder(level, x, z, margin) {
  return x < margin || x >= level.w - margin || z < 1 || z >= level.h - 1;
}

/** Hvor høyt en vegg ved (x, z) står mot lufta: til takene på salene, eller til taket på tårnrommet på taket ved salen (gen/flight.js); ved en terrasse til taket på bygget. */
export function skyTop(level, x, z) {
  const h = level.flight?.rooftop?.house;
  if (h && x >= h[0] - 1 && x <= h[2] + 1 && z >= h[1] - 1 && z <= h[3] + 1) return level.flight.rooftop.top;
  const out = level.poolDay?.outdoor?.deck;
  if (out && x >= out.x0 && x <= out.x1 && z >= out.z0 && z <= out.z1) return 2.5; // lav 0,7 m steinkant rundt utebassenget
  return openRoof(level);
}
