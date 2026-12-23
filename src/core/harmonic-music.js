// Generativ ambient-musikk (ren logikk): alle temaer deler den samme sjutoners G-durskalaen, stemt slik at
// lysrør-surret (100 Hz / 200 Hz i audio/engine.js) treffer grunntonen G2 nøyaktig. Hvert tema har sin egen
// modale farge og akkordrekkefølge, men på en felles 10-sekunders taktrytme – så overganger mellom to rom
// eller Noclip-soner alltid klinger rent sammen, og musikken starter aldri forfra om du går ut og inn igjen.

export const BAR_SECONDS = 10;
export const HUM_BASE_HZ = 100; // G2 låst til 100 Hz lysrørsurr (50 Hz strømnett)
const G2_MIDI = 43;

/** Konverterer MIDI-tone til Hz, stemt til 100 Hz = G2. */
export const midiToHz = (midi) => HUM_BASE_HZ * 2 ** ((midi - G2_MIDI) / 12);

// Alle toner i G-dur (G=7, A=9, B=11, C=0, D=2, E=4, F#=6) mellom MIDI 31 og 91.
const G_MAJOR_PCS = new Set([0, 2, 4, 6, 7, 9, 11]);
export const SCALE = Array.from({ length: 61 }, (_, i) => 31 + i).filter((m) => G_MAJOR_PCS.has(m % 12));

/** Deterministisk PRNG (mulberry32) per familienavn og taktnummer. */
function barRng(family, bar) {
  let s = Math.imul(bar + 104729, 2654435761) ^ 0x9e3779b9;
  for (let i = 0; i < family.length; i++) s = Math.imul(s ^ family.charCodeAt(i), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Akkorder utelukkende fra G-durskalaen, for ulike modale farger.
const CHORDS = {
  Gmaj9: [43, 55, 62, 66, 69],
  Cmaj9: [36, 48, 55, 59, 62, 64],
  Em9: [40, 52, 59, 62, 66],
  Bm7: [35, 47, 54, 57, 62],
  D6sus: [38, 50, 57, 59, 64],
  Am9: [33, 45, 52, 55, 59, 64],
  G6: [43, 55, 59, 62, 64],
  C69: [36, 48, 55, 57, 62],
  Dsus4: [38, 50, 55, 57, 62],
  Em7: [40, 52, 55, 59, 62],
};

/** Hver musikalsk familie: akkordliste, filter, ekko, båndsvaj og melodisk spenn. */
export const FAMILIES = Object.freeze({
  backrooms: {
    chords: [CHORDS.Cmaj9, CHORDS.Bm7, CHORDS.Am9, CHORDS.D6sus],
    padVoice: 'ep',
    noteVoice: 'ep',
    cutoff: 880,
    echo: 0.35,
    wow: 14,
    gain: 0.9,
    noteRange: [64, 79],
    density: 3,
  },
  pool: {
    chords: [CHORDS.Gmaj9, CHORDS.Em9, CHORDS.Cmaj9, CHORDS.D6sus],
    padVoice: 'pad',
    noteVoice: 'bell',
    cutoff: 1350,
    echo: 0.5,
    wow: 5,
    gain: 0.85,
    noteRange: [67, 86],
    density: 4,
  },
  city: {
    chords: [CHORDS.D6sus, CHORDS.Gmaj9, CHORDS.Em9, CHORDS.Cmaj9],
    padVoice: 'pad',
    noteVoice: 'bell',
    cutoff: 1100,
    echo: 0.45,
    wow: 7,
    gain: 0.85,
    noteRange: [62, 81],
    density: 2,
  },
  mall: {
    chords: [CHORDS.C69, CHORDS.G6, CHORDS.Am9, CHORDS.D6sus],
    padVoice: 'ep',
    noteVoice: 'ep',
    cutoff: 1050,
    echo: 0.3,
    wow: 11,
    gain: 0.85,
    noteRange: [64, 81],
    density: 4,
  },
  hotel: {
    chords: [CHORDS.Em9, CHORDS.Am9, CHORDS.Bm7, CHORDS.Cmaj9],
    padVoice: 'ep',
    noteVoice: 'bell',
    cutoff: 920,
    echo: 0.4,
    wow: 9,
    gain: 0.85,
    noteRange: [62, 79],
    density: 3,
  },
  night: {
    chords: [CHORDS.Bm7, CHORDS.Em7, CHORDS.Cmaj9, CHORDS.Am9],
    padVoice: 'pad',
    noteVoice: 'bell',
    cutoff: 620,
    echo: 0.55,
    wow: 6,
    gain: 0.8,
    noteRange: [55, 74],
    density: 2,
    slow: true,
  },
  outdoor: {
    chords: [CHORDS.G6, CHORDS.Dsus4, CHORDS.Cmaj9, CHORDS.Gmaj9],
    padVoice: 'pad',
    noteVoice: 'harp',
    cutoff: 1500,
    echo: 0.25,
    wow: 3,
    gain: 0.8,
    noteRange: [67, 84],
    density: 3,
  },
  subway: {
    chords: [CHORDS.Em7, CHORDS.Bm7, CHORDS.Dsus4, CHORDS.Em9],
    padVoice: 'pad',
    noteVoice: 'bell',
    cutoff: 720,
    echo: 0.5,
    wow: 4,
    gain: 0.75,
    noteRange: [55, 76],
    density: 2,
    slow: true,
  },
});

const THEME_MAP = {
  backrooms: 'backrooms', office: 'backrooms', attic: 'backrooms', corridor: 'backrooms',
  pool: 'pool', poolday: 'pool', waterpark: 'pool', bath: 'pool', cistern: 'pool',
  city: 'city', brutal: 'city', concrete: 'city', rooftop: 'city', overpass: 'city',
  mall: 'mall', store: 'mall', showroom: 'mall', arcade: 'mall', laundromat: 'mall', airport: 'mall',
  hotel: 'hotel', lobby: 'hotel', hallway: 'hotel', lounge: 'hotel', library: 'hotel', conservatory: 'hotel',
  night: 'night', dark: 'night', cellar: 'night', basement: 'night', server: 'night', hospital: 'night',
  meadow: 'outdoor', dunes: 'outdoor', whiteout: 'outdoor', park: 'outdoor', courtyard: 'outdoor',
  subway: 'subway', parking: 'subway', tunnel: 'subway', garage: 'subway', warehouse: 'subway',
};

/** Velger musikalsk familie fra tema-id. */
export function familyForTheme(themeId) {
  if (!themeId) return 'backrooms';
  const id = String(themeId).toLowerCase();
  if (THEME_MAP[id]) return THEME_MAP[id];
  if (/pool|water|bath|swim/.test(id)) return 'pool';
  if (/city|brut|town|street|tower/.test(id)) return 'city';
  if (/mall|shop|store|air|term/.test(id)) return 'mall';
  if (/hotel|home|room|lib|hall|lounge/.test(id)) return 'hotel';
  if (/night|dark|cellar|base|hosp|void/.test(id)) return 'night';
  if (/sub|park|tun|gar|ware|ind/.test(id)) return 'subway';
  if (/mead|dune|snow|white|out|sky|sea|beach/.test(id)) return 'outdoor';
  return 'backrooms';
}

/** Deterministisk akkordvandring uten umiddelbar gjentakelse. */
function pickChord(family, list, bar) {
  let idx = 0;
  const step = Math.max(0, bar);
  for (let i = 1; i <= step; i++) {
    const r = barRng(family + ':ch', i)();
    const delta = r < 0.55 ? 1 : r < 0.8 ? 2 : list.length - 1;
    idx = (idx + delta) % list.length;
  }
  return list[idx];
}

/**
 * Planlegger hendelsene i én 10-sekunders takt for en familie.
 * @returns {{ bar: number, family: string, chord: number[], events: Array<{ midi: number, offset: number, dur: number, vol: number, pan: number, voice: string }> }}
 */
export function planBar(family, barIndex) {
  const cfg = FAMILIES[family] ?? FAMILIES.backrooms;
  const chordBar = cfg.slow ? barIndex >> 1 : barIndex;
  const chord = pickChord(family, cfg.chords, chordBar);
  const rand = barRng(family, barIndex);
  const events = [];

  // Holdt akkord (i sakte familier spilles den bare på partalls-takter og klinger over to takter).
  if (!cfg.slow || (barIndex & 1) === 0) {
    const dur = cfg.slow ? BAR_SECONDS * 1.9 : BAR_SECONDS * 0.92;
    const stagger = cfg.padVoice === 'ep' ? 0.08 : 0.02;
    chord.forEach((midi, i) => {
      events.push({
        midi,
        offset: i * stagger,
        dur,
        vol: cfg.padVoice === 'ep' ? 0.024 : 0.018,
        pan: ((i / Math.max(1, chord.length - 1)) - 0.5) * 0.5,
        voice: cfg.padVoice,
      });
    });
  }

  // Sparsom, trinnvis melodi i G-durskalaen.
  const [lo, hi] = cfg.noteRange;
  const notes = SCALE.filter((m) => m >= lo && m <= hi);
  const count = Math.max(1, Math.round(cfg.density * (0.6 + rand() * 0.8)));
  let cur = Math.floor(notes.length * (0.35 + rand() * 0.3));
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const slot = Math.floor(rand() * 16);
    if (used.has(slot)) continue;
    used.add(slot);
    const step = [-2, -1, -1, 1, 1, 2][Math.floor(rand() * 6)];
    cur = Math.max(0, Math.min(notes.length - 1, cur + step));
    events.push({
      midi: notes[cur],
      offset: (slot / 16) * BAR_SECONDS + rand() * 0.04,
      dur: 1.4 + rand() * 1.8,
      vol: 0.032 + rand() * 0.014,
      pan: (rand() - 0.5) * 1.2,
      voice: cfg.noteVoice,
    });
  }

  return { bar: barIndex, family, chord, events };
}
