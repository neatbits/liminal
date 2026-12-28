// Generativ ambient-musikk (ren logikk): alle temaer deler den samme sjutoners G-durskalaen, stemt slik at
// lysrør-surret (100 Hz / 200 Hz i audio/engine.js) treffer grunntonen G2 nøyaktig. Hvert tema har sin egen
// klangfamilie med distinkte instrumenter, rytmemønstre (arpeggio, vuggevise, 80-tallspuls, vals, kor-orgel,
// dyp drone), basslinje og ekko – på en felles 10-sekunders taktrytme så overganger mellom rom alltid klinger rent.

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

// Akkorder utelukkende fra G-durskalaen, for tydelige modale og stemningsfulle farger per miljø.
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
  G5: [31, 43, 50, 55, 62],
  Am11: [33, 45, 50, 55, 60, 64],
  Fsm7b5: [42, 54, 57, 60, 64],
};

/**
 * Hver musikalsk familie: akkordliste, klangstemmer, mønster (sparse | arp | pulse | arp80s | lullaby | waltz),
 * filter, ekko (nivå, tid, feedback), båndsvaj og melodisk spenn.
 */
export const FAMILIES = Object.freeze({
  backrooms: {
    chords: [CHORDS.Cmaj9, CHORDS.Bm7, CHORDS.Am9, CHORDS.D6sus],
    padVoice: 'organ', noteVoice: 'ep', pattern: 'sparse',
    cutoff: 820, echo: 0.36, delay: 0.62, fb: 0.40, wow: 16, gain: 0.9, noteRange: [60, 76], density: 3,
  },
  pool: {
    chords: [CHORDS.Gmaj9, CHORDS.Em9, CHORDS.Cmaj9, CHORDS.D6sus],
    padVoice: 'pad', noteVoice: 'bell', pattern: 'arp',
    cutoff: 1450, echo: 0.56, delay: 0.72, fb: 0.48, wow: 5, gain: 0.86, noteRange: [67, 88], density: 5,
  },
  mall: {
    chords: [CHORDS.C69, CHORDS.G6, CHORDS.Am9, CHORDS.D6sus],
    padVoice: 'ep', noteVoice: 'synth', pattern: 'pulse', bass: true,
    cutoff: 1220, echo: 0.34, delay: 0.46, fb: 0.34, wow: 12, gain: 0.85, noteRange: [64, 81], density: 5,
  },
  arcade: {
    chords: [CHORDS.Em9, CHORDS.Cmaj9, CHORDS.Gmaj9, CHORDS.D6sus],
    padVoice: 'synth', noteVoice: 'synth', pattern: 'arp80s', bass: true,
    cutoff: 1650, echo: 0.32, delay: 0.375, fb: 0.36, wow: 7, gain: 0.82, noteRange: [62, 83], density: 7,
  },
  playroom: {
    chords: [CHORDS.G6, CHORDS.Cmaj9, CHORDS.Am11, CHORDS.D6sus],
    padVoice: 'pad', noteVoice: 'musicbox', pattern: 'lullaby',
    cutoff: 1550, echo: 0.44, delay: 0.54, fb: 0.42, wow: 15, gain: 0.84, noteRange: [74, 91], density: 5,
  },
  hotel: {
    chords: [CHORDS.Em9, CHORDS.Am9, CHORDS.Bm7, CHORDS.Cmaj9],
    padVoice: 'ep', noteVoice: 'ep', pattern: 'waltz', bass: true,
    cutoff: 960, echo: 0.42, delay: 0.58, fb: 0.40, wow: 10, gain: 0.86, noteRange: [60, 79], density: 4,
  },
  library: {
    chords: [CHORDS.Am9, CHORDS.Em7, CHORDS.Cmaj9, CHORDS.G6],
    padVoice: 'organ', noteVoice: 'harp', pattern: 'waltz',
    cutoff: 1120, echo: 0.38, delay: 0.52, fb: 0.36, wow: 6, gain: 0.84, noteRange: [62, 81], density: 4, slow: true,
  },
  school: {
    chords: [CHORDS.Dsus4, CHORDS.Am9, CHORDS.G6, CHORDS.Em7],
    padVoice: 'glass', noteVoice: 'bell', pattern: 'sparse',
    cutoff: 1080, echo: 0.48, delay: 0.68, fb: 0.44, wow: 8, gain: 0.82, noteRange: [64, 83], density: 3,
  },
  city: {
    chords: [CHORDS.G5, CHORDS.D6sus, CHORDS.Em9, CHORDS.Cmaj9],
    padVoice: 'pad', noteVoice: 'glass', pattern: 'sparse', bass: true,
    cutoff: 1150, echo: 0.54, delay: 0.84, fb: 0.48, wow: 6, gain: 0.86, noteRange: [62, 83], density: 3, slow: true,
  },
  night: {
    chords: [CHORDS.Bm7, CHORDS.Em7, CHORDS.Fsm7b5, CHORDS.Am9],
    padVoice: 'drone', noteVoice: 'bell', pattern: 'sparse', bass: true,
    cutoff: 580, echo: 0.60, delay: 0.88, fb: 0.50, wow: 7, gain: 0.80, noteRange: [55, 74], density: 2, slow: true,
  },
  subway: {
    chords: [CHORDS.Em7, CHORDS.Bm7, CHORDS.Dsus4, CHORDS.Em9],
    padVoice: 'drone', noteVoice: 'ep', pattern: 'pulse', bass: true,
    cutoff: 740, echo: 0.48, delay: 0.50, fb: 0.42, wow: 5, gain: 0.78, noteRange: [55, 74], density: 3, slow: true,
  },
  outdoor: {
    chords: [CHORDS.G6, CHORDS.Dsus4, CHORDS.Cmaj9, CHORDS.Gmaj9],
    padVoice: 'pad', noteVoice: 'harp', pattern: 'arp',
    cutoff: 1700, echo: 0.28, delay: 0.48, fb: 0.30, wow: 3, gain: 0.82, noteRange: [67, 86], density: 4,
  },
  dunes: {
    chords: [CHORDS.G5, CHORDS.Am11, CHORDS.Dsus4, CHORDS.Em9],
    padVoice: 'glass', noteVoice: 'harp', pattern: 'sparse', bass: true,
    cutoff: 1280, echo: 0.52, delay: 0.80, fb: 0.46, wow: 4, gain: 0.80, noteRange: [64, 86], density: 2, slow: true,
  },
});

const THEME_MAP = {
  backrooms: 'backrooms', office: 'backrooms', attic: 'backrooms', corridor: 'backrooms',
  pool: 'pool', poolday: 'pool', waterpark: 'pool', bath: 'pool',
  mall: 'mall', store: 'mall', showroom: 'mall', supermarket: 'mall', laundromat: 'mall',
  arcade: 'arcade',
  playroom: 'playroom',
  hotel: 'hotel', lobby: 'hotel', hallway: 'hotel', lounge: 'hotel',
  library: 'library', bookstacks: 'library', museum: 'library', cinema: 'library',
  school: 'school', ward: 'school', hospital: 'school', airport: 'school',
  city: 'city', brutal: 'city', concrete: 'city', rooftop: 'city', overpass: 'city', skybridge: 'city',
  night: 'night', dark: 'night', cellar: 'night', basement: 'night', cistern: 'night', server: 'night',
  subway: 'subway', parking: 'subway', tunnel: 'subway', garage: 'subway', warehouse: 'subway',
  meadow: 'outdoor', conservatory: 'outdoor', atrium: 'outdoor', park: 'outdoor', courtyard: 'outdoor',
  dunes: 'dunes', sea: 'dunes', whiteout: 'dunes', lot: 'dunes',
};

/** Velger musikalsk familie fra tema-id. */
export function familyForTheme(themeId) {
  if (!themeId) return 'backrooms';
  const id = String(themeId).toLowerCase();
  if (THEME_MAP[id]) return THEME_MAP[id];
  if (/pool|water|bath|swim/.test(id)) return 'pool';
  if (/arcade|neon/.test(id)) return 'arcade';
  if (/play|toy|kid|nurs/.test(id)) return 'playroom';
  if (/city|brut|town|street|tower|bridge/.test(id)) return 'city';
  if (/mall|shop|store|market/.test(id)) return 'mall';
  if (/lib|book|muse|cine/.test(id)) return 'library';
  if (/school|ward|hosp|air|term/.test(id)) return 'school';
  if (/hotel|home|room|hall|lounge/.test(id)) return 'hotel';
  if (/night|dark|cellar|base|cist|void/.test(id)) return 'night';
  if (/sub|park|tun|gar|ware|ind/.test(id)) return 'subway';
  if (/dune|snow|white|sea|ocean|lot/.test(id)) return 'dunes';
  if (/mead|cons|atr|out|sky|garden/.test(id)) return 'outdoor';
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

/** Genererer melodiske/rytmiske toner etter familiens mønster (alle toner låst i G-durskalaen). */
function addPattern(events, cfg, chord, notes, rand) {
  const push = (midi, offset, dur, vol, pan, voice = cfg.noteVoice) => {
    events.push({ midi, offset, dur, vol, pan, voice });
  };
  if (cfg.pattern === 'arp') {
    // Glitrende bølge-arpeggio fra akkordtonene (Poolrooms, eng, vinterhage).
    const pool = chord.map((m) => (m < 60 ? m + 24 : m + 12)).filter((m) => m <= 91);
    const steps = 4 + Math.floor(rand() * 3);
    const startSlot = Math.floor(rand() * 4);
    for (let i = 0; i < steps; i++) {
      const m = pool[(i + Math.floor(rand() * 2)) % pool.length] ?? notes[0];
      push(m, ((startSlot + i * 2) / 16) * BAR_SECONDS + rand() * 0.03, 2.2 + rand() * 1.4, 0.026 + rand() * 0.01, ((i / Math.max(1, steps - 1)) - 0.5) * 1.1);
    }
    return;
  }
  if (cfg.pattern === 'arp80s') {
    // Rolig 80-talls synthwave-arpeggio med fast puls (Arkadehallen).
    const triad = chord.slice(-4).map((m) => (m < 62 ? m + 12 : m));
    const slots = [0, 2, 3, 5, 8, 10, 11, 13];
    slots.forEach((slot, k) => {
      if (rand() < 0.18) return;
      const m = triad[k % triad.length];
      push(m, (slot / 16) * BAR_SECONDS, 0.95 + rand() * 0.55, 0.028 + (k % 2 ? 0 : 0.008), ((k % 4) - 1.5) * 0.35);
    });
    return;
  }
  if (cfg.pattern === 'lullaby') {
    // Skjør spilledåse-frase i 3/4-preg (Lekerommet).
    const beats = [0, 2, 4, 6, 9, 11, 13];
    let cur = Math.floor(notes.length * (0.4 + rand() * 0.3));
    for (const slot of beats) {
      if (rand() < 0.32) continue;
      cur = Math.max(0, Math.min(notes.length - 1, cur + [-2, -1, 1, 2][Math.floor(rand() * 4)]));
      push(notes[cur], (slot / 16) * BAR_SECONDS + rand() * 0.02, 1.8 + rand() * 1.2, 0.026 + rand() * 0.01, (rand() - 0.5) * 0.9);
    }
    return;
  }
  if (cfg.pattern === 'waltz') {
    // Stille 3/4-salongpiano / harpe (Hotell, bibliotek).
    const root = chord[0] + 12;
    const upper = chord.slice(2);
    for (const barHalf of [0, 0.5]) {
      const base = barHalf * BAR_SECONDS;
      if (rand() < 0.85) push(root, base + 0.05, 1.9, 0.022, -0.35, cfg.padVoice === 'organ' ? 'harp' : 'ep');
      const a = upper[Math.floor(rand() * upper.length)];
      const b = upper[Math.floor(rand() * upper.length)];
      if (a) push(a, base + BAR_SECONDS * 0.16, 1.7, 0.026, 0.25);
      if (b && rand() < 0.75) push(b, base + BAR_SECONDS * 0.32, 1.9, 0.024, 0.45);
    }
    return;
  }
  if (cfg.pattern === 'pulse') {
    // Varm, myk puls i kjøpesenter og T-bane + sparsom overstemme.
    const pulseRoot = chord[0] + 12;
    for (let k = 0; k < 4; k++) {
      if (rand() < 0.15) continue;
      push(pulseRoot, (k / 4) * BAR_SECONDS + 0.04, 1.6, 0.020, (k % 2 ? 0.25 : -0.25), 'ep');
    }
  }
  // Sparsom, trinnvis melodi i G-durskalaen (brukes alene i sparse og som overstemme i pulse).
  const count = Math.max(1, Math.round(cfg.density * (0.6 + rand() * 0.75)));
  let cur = Math.floor(notes.length * (0.35 + rand() * 0.3));
  const used = new Set();
  for (let i = 0; i < count; i++) {
    const slot = Math.floor(rand() * 16);
    if (used.has(slot)) continue;
    used.add(slot);
    const step = [-2, -1, -1, 1, 1, 2][Math.floor(rand() * 6)];
    cur = Math.max(0, Math.min(notes.length - 1, cur + step));
    push(notes[cur], (slot / 16) * BAR_SECONDS + rand() * 0.04, 1.5 + rand() * 1.9, 0.030 + rand() * 0.014, (rand() - 0.5) * 1.15);
  }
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

  // Holdt akkord (i sakte familier spilles den på partallstakter og klinger over to takter).
  if (!cfg.slow || (barIndex & 1) === 0) {
    const dur = cfg.slow ? BAR_SECONDS * 1.92 : BAR_SECONDS * 0.92;
    const stagger = cfg.padVoice === 'ep' || cfg.padVoice === 'synth' ? 0.07 : 0.025;
    chord.forEach((midi, i) => {
      events.push({
        midi,
        offset: i * stagger,
        dur,
        vol: cfg.padVoice === 'ep' || cfg.padVoice === 'organ' ? 0.023 : 0.018,
        pan: ((i / Math.max(1, chord.length - 1)) - 0.5) * 0.55,
        voice: cfg.padVoice,
      });
    });
    if (cfg.bass) {
      const bassNote = chord[0] >= 43 ? chord[0] - 12 : chord[0];
      events.push({ midi: bassNote, offset: 0.01, dur: dur * 0.95, vol: 0.028, pan: 0, voice: 'drone' });
    }
  }

  const [lo, hi] = cfg.noteRange;
  const notes = SCALE.filter((m) => m >= lo && m <= hi);
  addPattern(events, cfg, chord, notes.length ? notes : SCALE.slice(12, 24), rand);
  return { bar: barIndex, family, chord, events };
}
