// Fargebehandlingen (grading) per tema og stemning, brukt i etterbehandlingens sluttpass (view3d/postfx.js) etter
// tonemappingen. Hvert tema får sin egen tone – Level 0 sykt gult, Poolrooms kaldt cyan, sykehuset kaldt grønt – og
// stemningen trekker den mot det avmettede og harde jo nærmere Nightmare. Små verdier: bildet skal se filmet ut, ikke
// filtrert. Ren logikk.
//
// lift: legges til i skyggene (løftede, tonede svarttoner), gain: ganges med høylysene, sat: metning (1 = uendret),
// contrast: rundt midttonen (1 = uendret).

export const NEUTRAL = Object.freeze({ lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, contrast: 1 });

export const GRADES = {
  backrooms: { lift: [0.022, 0.02, 0], gain: [1.05, 1.02, 0.84], sat: 1.1, contrast: 1.07 },
  pool: { lift: [0, 0.015, 0.026], gain: [0.95, 1.01, 1.05], sat: 0.93, contrast: 1.04 },
  office: { lift: [0.008, 0.015, 0.011], gain: [0.97, 1.02, 0.97], sat: 0.84, contrast: 1.05 },
  garage: { lift: [0.011, 0.011, 0.008], gain: [1.03, 1, 0.9], sat: 0.8, contrast: 1.1 },
  hotel: { lift: [0.018, 0.008, 0], gain: [1.07, 1, 0.88], sat: 1.04, contrast: 1.08 },
  basement: { lift: [0.011, 0.011, 0.009], gain: [1.02, 1, 0.93], sat: 0.74, contrast: 1.1 },
  playroom: { lift: [0, 0, 0.008], gain: [1, 1, 1], sat: 1.18, contrast: 1.05 },
  mall: { lift: [0.005, 0, 0.004], gain: [1.02, 0.98, 1.014], sat: 1.08, contrast: 1.03 },
  school: { lift: [0.022, 0.02, 0.015], gain: [1.03, 1, 0.93], sat: 0.84, contrast: 0.97 },
  ward: { lift: [0, 0.013, 0.011], gain: [0.95, 1.02, 1], sat: 0.74, contrast: 1.05 },
  airport: { lift: [0, 0.006, 0.018], gain: [0.97, 1, 1.05], sat: 0.92, contrast: 1.06 },
  store: { lift: [0.004, 0.004, 0], gain: [1.02, 1, 0.97], sat: 1.03, contrast: 1.03 },
  concrete: { lift: [0.011, 0.011, 0.015], gain: [0.98, 1, 1.03], sat: 0.7, contrast: 1.08 },
  meadow: { lift: [0.006, 0.006, 0.01], gain: [1.02, 1.01, 0.98], sat: 0.96, contrast: 1.03 }, // landskapet: varm sommerdag, litt dempet
  // De sjeldne nivåene (core/themes-rare.js): bleke dyner, kald cisterne, gulnet trapperom, lilla skumring på broen.
  dunes: { lift: [0.01, 0.009, 0.008], gain: [1.02, 1, 0.97], sat: 0.85, contrast: 1.02 },
  cistern: { lift: [0, 0.004, 0.008], gain: [0.96, 1, 1.04], sat: 0.8, contrast: 1.06 },
  stairwell: { lift: [0.008, 0.007, 0.004], gain: [1.02, 1, 0.95], sat: 0.85, contrast: 1.05 },
  bookstacks: { lift: [0.01, 0.01, 0.008], gain: [1, 1.01, 0.97], sat: 0.85, contrast: 1.04 }, // grått og disig (gen/book-stacks.js)
  skybridge: { lift: [0.008, 0.004, 0.014], gain: [1, 0.97, 1.04], sat: 0.95, contrast: 1.04 },
  // Flere (core/themes-rare-more.js): lilla skumring på parkeringsplassen, kald, blek snø og varmt dagslys i glassgården.
  library: { lift: [0.012, 0.008, 0.004], gain: [1.03, 1, 0.94], sat: 0.95, contrast: 1.02 }, // varmt og disig (gen/library.js)
  poolday: { lift: [0.008, 0.006, 0.006], gain: [1.03, 1, 0.96], sat: 1, contrast: 1.03 }, // varmt inne, snøen ute (gen/pool-day.js)
  lot: { lift: [0.008, 0.004, 0.014], gain: [1.02, 0.97, 1.03], sat: 0.95, contrast: 1.05 },
  whiteout: { lift: [0.012, 0.012, 0.014], gain: [0.98, 1, 1.02], sat: 0.8, contrast: 0.98 },
  sea: { lift: [0.01, 0.012, 0.014], gain: [0.97, 1, 1.02], sat: 0.75, contrast: 1.02 }, // disen over havet (gen/sea.js)
  atrium: { lift: [0.008, 0.007, 0.004], gain: [1.02, 1, 0.97], sat: 0.95, contrast: 1.03 },
  // De fem nye biomene (core/themes-new.js): kald metroflis, neon-arkade, klinisk supermarked, mosegrønn vinterhage, varm burgunder kino.
  subway: { lift: [0.004, 0.012, 0.011], gain: [0.96, 1.02, 1], sat: 0.88, contrast: 1.06 },
  arcade: { lift: [0.008, 0.004, 0.016], gain: [1.02, 0.98, 1.06], sat: 1.12, contrast: 1.08 },
  supermarket: { lift: [0.004, 0.008, 0.01], gain: [0.99, 1.01, 1.03], sat: 0.94, contrast: 1.03 },
  conservatory: { lift: [0.004, 0.012, 0.007], gain: [0.98, 1.03, 0.98], sat: 0.98, contrast: 1.02 },
  cinema: { lift: [0.016, 0.005, 0.006], gain: [1.05, 0.98, 0.92], sat: 1.04, contrast: 1.08 },
};

/** Stemningen: metningen og kontrasten ganges, skyggene løftes (forlatt: melkete) eller presses (Nightmare). */
export const MOOD_GRADES = {
  normal: { sat: 1, contrast: 1, lift: 0, gain: [1, 1, 1] },
  abandoned: { sat: 0.88, contrast: 0.97, lift: 0.008, gain: [1, 0.99, 0.97] },
  liminal: { sat: 0.96, contrast: 1, lift: 0, gain: [1, 1, 1] },
  uncanny: { sat: 0.82, contrast: 1.04, lift: -0.004, gain: [0.99, 0.99, 1.02] },
  nightmare: { sat: 0.66, contrast: 1.1, lift: -0.008, gain: [1.02, 0.95, 0.93] },
};

/** Fargebehandlingen for temaet i stemningen (mood: null i oversikten – bare temaets egen tone). */
export function gradeFor(themeId, mood = null) {
  const t = GRADES[themeId] ?? NEUTRAL;
  const m = (mood && MOOD_GRADES[mood]) || MOOD_GRADES.normal;
  return {
    lift: t.lift.map((v) => Math.max(0, v + m.lift)),
    gain: t.gain.map((v, i) => v * m.gain[i]),
    sat: t.sat * m.sat,
    contrast: t.contrast * m.contrast,
  };
}

/** Samme behandling som skyggeleggeren (view3d/postfx.js), for én farge 0–1 – til tester og verktøy. */
export function applyGrade([r, g, b], { lift, gain, sat, contrast }) {
  let c = [r, g, b].map((v, i) => v * gain[i] + lift[i] * (1 - v));
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  c = c.map((v) => l + (v - l) * sat);
  return c.map((v) => Math.min(1, Math.max(0, (v - 0.5) * contrast + 0.5)));
}
