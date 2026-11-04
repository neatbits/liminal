// Skygge i kroker (ambient occlusion) for de bakte flatene (surfaces.js, mesher.js): mørkere inntil vegger, i
// innvendige hjørner og der gulv møter vegg og tak. Regnet fra avstanden til kanten, så skyggen er tett og myk (REACH)
// uansett hvor tett hjørnepunktene ligger – flatene får en ekstra punktrekke CUT inn fra en kant som stenger (cuts),
// ellers ville den lineære overgangen mellom punktene blitt et bredt bånd. Ren logikk.

export const EDGE = {
  REACH: 0.5, // m: så langt ut fra kanten rekker skyggen
  CUT: 0.18, // m: den ekstra punktrekken inn fra en kant som stenger
  FLOOR: 0.42, // hvor mye mørkere gulvet er helt inntil en vegg
  CEILING: 0.32,
  BASIN: 0.28,
  WALL_FOOT: 0.42, // veggen nederst mot gulvet
  WALL_TOP: 0.3, // og øverst mot taket
  CORNER: 0.4, // veggen i et innvendig hjørne (loddrett kant)
};

/** Skyggen avstanden d fra en kant: k helt inntil, borte ved REACH (kvadratisk, så den er tett ved kanten). */
export const falloff = (d, k, reach = EDGE.REACH) => (d >= reach ? 0 : k * (1 - d / reach) ** 2);

/**
 * Lysfaktoren i punktet (x, z) på en flate i ruten (cx, cz). closes(x, z): om naboruten stenger (vegg, høyere gulv,
 * lavere tak). k: skyggen inntil kanten. Kanter rett ut (vest/øst og nord/sør) ganges sammen, så innvendige hjørner
 * blir mørkere; et utvendig hjørne (bare diagonalen stenger) teller for seg. Samme verdi fra begge rutene langs en
 * rutegrense, så det blir ingen skjøt.
 */
export function edgeShade(cx, cz, x, z, closes, k) {
  if (!k) return 1;
  const c = (ox, oz) => closes(cx + ox, cz + oz);
  const gap = [x - cx, cx + 1 - x, z - cz, cz + 1 - z]; // til vest, øst, nord, sør
  const dx = Math.min(c(-1, 0) ? gap[0] : Infinity, c(1, 0) ? gap[1] : Infinity);
  const dz = Math.min(c(0, -1) ? gap[2] : Infinity, c(0, 1) ? gap[3] : Infinity);
  let shade = (1 - falloff(dx, k)) * (1 - falloff(dz, k));
  for (const ox of [-1, 1]) {
    for (const oz of [-1, 1]) {
      if (!c(ox, oz) || c(ox, 0) || c(0, oz)) continue;
      shade *= 1 - falloff(Math.hypot(gap[ox < 0 ? 0 : 1], gap[oz < 0 ? 2 : 3]), k);
    }
  }
  return Math.max(shade, 1 - k * 1.3); // et innvendig hjørne blir ikke helt svart
}

/**
 * Som edgeShade, for et punkt uten kjent rute (formede hjørner): ruten punktet ligger i som ikke selv stenger – eller,
 * inne i en veggrute som er åpnet mot et hjørne, den ruten selv (dens naboer avgjør).
 */
export function edgeShadeAt(x, z, closes, k) {
  const e = 1e-6;
  for (const cz of new Set([Math.floor(z - e), Math.floor(z + e)])) {
    for (const cx of new Set([Math.floor(x - e), Math.floor(x + e)])) {
      if (!closes(cx, cz)) return edgeShade(cx, cz, x, z, closes, k);
    }
  }
  return edgeShade(Math.floor(x), Math.floor(z), x, z, closes, k);
}

/**
 * Delepunktene (0–1) langs en rute med S like deler, pluss CUT inn fra en side som stenger (lo: ved 0, hi: ved 1).
 * len: rutens lengde i meter (en vegg som er kortere enn to kutt, får bare endene).
 */
export function cuts(S, lo, hi, len = 1) {
  const c = EDGE.CUT / len;
  const out = Array.from({ length: S + 1 }, (_, i) => i / S);
  if (c < 0.4) {
    if (lo) out.push(c);
    if (hi) out.push(1 - c);
  }
  return [...new Set(out.map((t) => Math.round(t * 1e6) / 1e6))].sort((a, b) => a - b);
}
