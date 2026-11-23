// Pool Day (gen/pool-day.js, view3d/pool-day.js): en varm svømmehall i fjellet, med glassvegg mot snøen og hyttene. Skjult tema:
// bare i Pool Day, ikke i lister, generering eller Noclip. Lyse naturstein på gulvet, kalkpuss, et tak av treribber og varmt lys.
// Ren data, del av THEMES i themes.js.

export const POOLDAY_THEMES = {
  poolday: {
    id: 'poolday',
    label: 'Pool Day',
    description: 'A warm pool hall in the mountains. Snow outside, nobody else here.',
    hidden: true,
    surfaces: {
      wall: { tex: 'plaster', size: [2, 2] },
      // Ribbepanel i eik nederst på veggene, med en smal, mørk hylle på toppen (textures/spa.js).
      wall2: { tex: 'spaSlats', size: [1, 1], split: 2.4, trim: { h: 0.05, color: '#5b3d26' } },
      base: { h: 0.12, color: '#7d6a58' },
      floor: { tex: 'mallStone', size: [2, 2], gloss: { amount: 0.45, grid: 8 } },
      ceiling: { tex: 'hotelWood', size: [2, 2] },
      basin: { tex: 'poolTilesBlue', size: [1, 1] },
    },
    defaultHeight: 6,
    lightSpacing: 4,
    light: { color: '#ffe3c4', intensity: 0.85, falloff: 3.2, radius: 12, ambient: '#8c7c6a' },
    fixture: { shape: 'disc', size: [0.36, 0.05, 0.36], color: '#fff1dc', glow: 2.4, frame: '#3b3530' },
    door: { frame: '#3b3530', leaf: 'doorVeneer', knob: '#c9a45a', handle: 'lever' },
    railing: { rail: '#3b3530', bars: '#3b3530' },
    // Glass fra rett over gulvet helt opp under taket, med smale, mørke rammer: utsikten er det man er her for (core/window-views.js alpine).
    // head over taket: glasset går overalt opp til 25 cm under taket (core/windows.js), også over hallgulvet – like høyt som ved terrassen.
    window: { bars: false, merge: true, flush: true, inset: 0.025, depth: 0.1, sill: 0.3, head: 9, frame: '#3b3530' },
    fog: { color: '#c9bfb2', density: 0.012 },
    exposure: 1.05,
    bloom: 0.3,
    water: { tint: '#3a9fb2', absorb: [0.9, 0.32, 0.22], wave: 0.4 },
    // Ingen lysrørsurr (varme downlights), og bare rolige småting: drypp og et sluk som gurgler – ikke plask eller banking i rørene, som
    // får en til å lure på om noen er der. Vannet, boblene, strålene, båndet og vinden har egne kilder (gen/pool-day.js soundSpots).
    sound: { hum: 0, buzz: 0, room: 0.022, drips: true, reverb: 0.5, reverbTime: 3.2, step: 'tile', eerie: ['drip', 'drip', 'gurgle'], eerieGain: 0.3 },
    plan: { floor: '#e9dccb', water: '#8ccbe0' },
  },
};
