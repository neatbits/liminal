// Gangene mellom områdene i Noclip (gen/zones.js): hvordan overgangen fra ett nivå til det neste ser ut. Begge områdene har
// den samme gangen ved kanten (de ligger oppå hverandre), så typen bestemmes av overgangen – nr. t går fra nivå t til t + 1 – og
// begge sider bygger den likt. De første er alltid den vanlige (brev 7: «a corridor that is always exactly the same. Three
// wide, eight long, two lights»); deretter går typene på rundgang, de mørke først når lysene begynner å dø (Abandoned, nivå 13).
// Ren data og logikk.

/** rows: bredde (2–3, så lappen nås fra midt i gangen), ceil: takhøyde i dm, lamps: kolonnene med lys (0–7 fra vest). */
export const SEAM_KINDS = {
  classic: { rows: 3, ceil: 26, lamps: [2, 5] },
  doorway: { rows: 3, ceil: 26, lamps: [1, 6], doorway: true }, // en døråpning der det ene stedet slutter
  narrow: { rows: 2, ceil: 23, lamps: [3] }, // smal og lav, ett lys
  tall: { rows: 3, ceil: 42, lamps: [2, 5] }, // høy, som en sjakt
  arch: { rows: 3, ceil: 30, lamps: [1, 6], doorway: true, arch: true }, // en bue der skjøten er
  low: { rows: 3, ceil: 22, lamps: [4] }, // lavt tak, så vidt over hodet
  flicker: { rows: 3, ceil: 26, lamps: [2, 5], flicker: true, from: 13 }, // lysene blinker
  dark: { rows: 3, ceil: 26, lamps: [], from: 13 }, // ingen lys: lommelykten
};

/**
 * Trapper: noen overganger går opp eller ned (LIFT, tre trinn à STAIR_RISE), så man over en rekke nivåer klatrer
 * oppover og senere går ned igjen. Hvert nivå er fortsatt én flat etasje (ikke tyngre å tegne); trappen står i gangen på den
 * nederste siden av skjøten. [første overgang, antall, retning].
 */
export const LIFT = 1.8;
export const LIFT_STEPS = 3; // trinn (ruter) i trappen: den ytterste ruten mot skjøten er flat, der lappen henger (gen/letters.js)
export const LIFT_RUNS = [[13, 3, 1], [22, 2, -1], [30, 4, 1], [41, 3, -1], [52, 3, 1], [60, 2, -1], [67, 4, 1], [78, 3, -1], [86, 3, -1], [93, 2, 1]];
SEAM_KINDS.stairs = { rows: 3, ceil: 26, lamps: [1, 6] }; // trappen opp eller ned (lift), med tak over den høyeste delen

/** Retningen på overgang nr. t: 1 = opp en etasje, −1 = ned, 0 = flatt. */
export function seamLift(t) {
  const run = LIFT_RUNS.find(([first, n]) => t >= first && t < first + n);
  return run ? run[2] : 0;
}

/** Overgangene før denne er alltid den vanlige. */
export const SAME_UNTIL = 8;
const ORDER = ['doorway', 'narrow', 'classic', 'tall', 'flicker', 'arch', 'classic', 'low', 'dark', 'doorway', 'classic', 'narrow', 'arch', 'tall', 'classic', 'dark', 'low', 'flicker'];

/** Typen på overgang nr. t (fra nivå t til t + 1), som id. last: overgangen inn til nivå 100 og gangen ut der er vanlige. */
export function seamKind(t, last = 100) {
  if (t < SAME_UNTIL || t >= last - 1) return 'classic';
  const kind = ORDER[(t - SAME_UNTIL) % ORDER.length];
  return (SEAM_KINDS[kind].from ?? 0) > t ? 'classic' : kind; // de mørke først fra nivå `from`; før det den vanlige
}

/** Hele beskrivelsen av overgang nr. t: med trapp (lift ≠ 0) er typen alltid stairs. */
export function seamSpec(t, last) {
  const lift = t < last - 1 ? seamLift(t) : 0;
  const kind = lift ? 'stairs' : seamKind(t, last);
  return { kind, ...SEAM_KINDS[kind], lift };
}
