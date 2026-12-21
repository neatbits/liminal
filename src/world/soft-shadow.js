// Myke skyggekanter i lyskartene (grafikkplanen, fase 2: «Myke, fysiske skygger»): en armatur er ikke et punkt, så
// skyggen av en dørkarm eller et veggstykke får en halvskygge der bare en del av lampen synes. Lyskartene
// (world/lightmapper.js, field.sampleFresh) prøver siktlinjen mot midten og hjørnene av armaturen og bruker andelen
// som synes. Først midten og to motsatte hjørner: er alle enige (nesten overalt), er punktet helt i lys eller helt i
// skygge; bare i kanten prøves de to andre hjørnene. Lyset i hjørnene (uten lyskart) har fortsatt én siktlinje.
// Ren logikk.

export const SOFT = {
  MAX: 0.45, // m: hjørnene holdes inne i lampens rute (siktlinjen går gjennom rutenettet)
  SHARE: 0.8, // så stor del av armaturen som lyser (glasset, ikke rammen)
};

/** Halve utstrekningen [x, z] av den lysende flaten for en armatur (theme.fixture.size = [bredde, høyde, dybde]). */
export function lampSpread(fixture) {
  const [w = 0, , d = 0] = fixture?.size ?? [];
  const half = (v) => Math.min(SOFT.MAX, (v / 2) * SOFT.SHARE);
  return [half(w), half(d)];
}

/**
 * Hvor mye av lampen som synes fra et punkt (0–1).
 * @param see (x, z) → sant når siktlinjen fra punktet til lampen i (x, z) er fri
 * @param l lyskilden ({ x, z, spread: [hx, hz] })
 */
export function lampVisibility(see, l) {
  const [hx, hz] = l.spread;
  const c = see(l.x, l.z) ? 1 : 0;
  if (!hx && !hz) return c;
  const a = see(l.x - hx, l.z - hz) ? 1 : 0;
  const b = see(l.x + hx, l.z + hz) ? 1 : 0;
  if (a === c && b === c) return c;
  const d = see(l.x + hx, l.z - hz) ? 1 : 0;
  const e = see(l.x - hx, l.z + hz) ? 1 : 0;
  return (c + a + b + d + e) / 5;
}
