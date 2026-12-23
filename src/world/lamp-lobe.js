// Formen på lyset fra en armatur (grafikkplanen, fase 2: «Armaturer med form», «Lyset følger armaturen»): hvor mye en
// lampe sender i hver retning, regnet ut fra vinkelen under vannrett. En innfelt panelarmatur er en flat, lysende flate
// som vender ned (Lambert: cos av vinkelen fra loddlinjen), så taket rundt den får nesten ikke noe direkte lys; en
// skivelampe stikker litt ned og lyser litt til siden; en plafond (glasskuppel) lyser godt til sidene; et bart lysrør
// lyser rundt seg, også opp i taket. Rett ned gir alle 1, så lysflekken under lampen er like sterk som før.
// `omni` er andelen som går i alle retninger (glasset, kanten, refleksen i armaturen), `power` hvor smalt resten er.
// Ren logikk.

export const LOBES = {
  panel: { omni: 0.09, power: 1.3 },
  disc: { omni: 0.16, power: 1.65 },
  dome: { omni: 0.48, power: 1.05 },
  tube: { omni: 0.72, power: 1 },
  pool: { omni: 0.28, power: 0.9, upScale: 0.32 }, // undervannslys: sterkt i bassenget, dempet opp gjennom vannflaten
};

/** Formen for temaets armatur (theme.fixture), eller null (lyser likt i alle retninger). fixture.lobe overstyrer. */
export function lobeFor(fixture) {
  if (!fixture) return null;
  if (fixture.lobe !== undefined) return fixture.lobe;
  return LOBES[fixture.shape] ?? null;
}

/**
 * Hvor mye av lampens lys som går mot et punkt (0–1).
 * @param down cos av vinkelen fra loddlinjen ned: (lampens høyde − punktets) / avstand. 1 = rett under, 0 = vannrett, < 0 = over.
 */
export function lobeEmit(lobe, down) {
  if (!lobe) return 1;
  if (down < 0 && lobe.upScale != null) return lobe.omni * lobe.upScale;
  const toward = down > 0 ? (lobe.power === 1 ? down : down ** lobe.power) : 0;
  return lobe.omni + (1 - lobe.omni) * toward;
}
