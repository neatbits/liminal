// De sjeldne nivåene (gen/rare-levels.js), som betongsalene: skjulte temaer (hidden) som bare finnes som et sjeldent nivå i den
// uendelige utforskingen – aldri i temalisten, blant de vanlige nivåene eller i Noclip. Samme format som core/themes.js.
// Sanddynene er under åpen himmel (outdoor, som landskapet: core/terrain.js), resten er inne.
export const RARE_THEMES = {
  // Gen/dunes.js: blek sand i myke dyner, åpen himmel, og noen dører som står for seg selv i kanten.
  dunes: {
    id: 'dunes',
    label: 'The Dunes',
    description: 'Pale sand in soft dunes, an open sky and a few doors standing on their own.',
    hidden: true,
    outdoor: true,
    fence: false, // ingen gjerde langs kanten (world/outdoor-fence.js): sanden fortsetter
    surfaces: {
      wall: { tex: 'plaster', size: [2, 2] },
      base: null,
      floor: { tex: 'sand', size: [3, 3] },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'sand', size: [3, 3] },
      house: {
        wall: { tex: 'plaster', size: [2, 2] },
        base: null,
        floor: { tex: 'sand', size: [3, 3] },
        ceiling: { tex: 'plaster', size: [2, 2] },
      },
      roof: { tex: 'plaster', size: [3, 3] },
    },
    tiles: { floor: { tex: 'sand', size: [3, 3] }, step: 'carpet' },
    defaultHeight: 2.6,
    lightSpacing: 4,
    light: { color: '#ffe8c8', intensity: 0.5, falloff: 2.3, radius: 8, ambient: '#3c352a' },
    daylight: { sun: '#fff1da', sunPower: 1.1, sky: '#c4cfe4', skyPower: 0.8, dome: 1.05 },
    fixture: { shape: 'disc', size: [0.4, 0.07, 0.4], color: '#fff0d8', glow: 2.4, frame: null },
    door: { frame: '#ece6da', leaf: 'doorPanelWhite', knob: '#b9a37a', handle: 'knob' },
    railing: { rail: '#ece6da', bars: '#ece6da', finish: 'paint' },
    window: { frame: '#ece6da', sill: 0.9, head: 2.1 },
    fog: { color: '#cfc8bf', density: 0.0055 }, // støvete dis i horisonten, der dynene utenfor forsvinner
    exposure: 1.0,
    bloom: 0.3,
    water: { tint: '#5a6a62', absorb: [1.2, 0.9, 0.9], wave: 0.2 },
    sound: { hum: 0, buzz: 0, room: 0.003, reverb: 0.03, reverbTime: 0.5, step: 'carpet',
      eerie: ['swing', 'rattle', 'birds', 'footsteps', 'whisper', 'knocks'] },
    plan: { floor: '#ece0c6', water: '#a9cbd6' },
  },

  // Gen/cistern.js: en enorm, mørk sal under bakken med en skog av tykke søyler i ankeldypt, stille vann. Lyset kommer bare
  // ned gjennom gitre i taket.
  cistern: {
    id: 'cistern',
    label: 'The Cistern',
    description: 'Still water to the ankles, a forest of pillars and light from grates far above.',
    hidden: true,
    surfaces: {
      wall: { tex: 'concreteWall', size: [2.5, 2.5] },
      base: null,
      floor: { tex: 'concreteFloor', size: [3, 3] },
      ceiling: { tex: 'concreteWall', size: [2.5, 2.5] },
      basin: { tex: 'concreteFloor', size: [3, 3], caustics: true },
    },
    defaultHeight: 6,
    lightSpacing: 8,
    light: { color: '#d4e2f4', intensity: 1.5, falloff: 2.4, radius: 13, ambient: '#1b2226' },
    fixture: { shape: 'panel', size: [1.1, 0.05, 1.1], color: '#eef6ff', glow: 2.4, frame: '#1d2022' }, // gitteret
    door: { frame: '#4a4d4c', leaf: 'doorSteel', knob: '#77797a', kick: true },
    railing: { rail: '#55595a', bars: '#55595a' },
    window: { bars: true },
    fog: { color: '#161c1f', density: 0.028 },
    exposure: 1.25,
    bloom: 0.55,
    water: { tint: '#1f2a2c', absorb: [1.5, 1.1, 1.0], wave: 0.06 },
    sound: { hum: 0.003, buzz: 0, room: 0.06, reverb: 0.85, reverbTime: 7, step: 'concrete',
      eerie: ['splash', 'pipes', 'transformer', 'boom', 'groan', 'footsteps'] },
    plan: { floor: '#c9cdcc', water: '#9fb9c2' },
  },

  // Gen/stairwell.js: et smalt trapperom der trappene går i sikksakk rundt en kjerne, etasje etter etasje, og alle dørene er låst.
  stairwell: {
    id: 'stairwell',
    label: 'The Stairwell',
    description: 'Flight after flight around a concrete core, and every door is locked.',
    hidden: true,
    surfaces: {
      wall: { tex: 'paintBeige', size: [2, 2] },
      wall2: { tex: 'garagePaint', size: [2, 1.1], split: 1.1, trim: { h: 0.05, color: '#3e4446' } }, // mørkere maling nederst
      base: null,
      floor: { tex: 'concreteFloor', size: [2, 2] },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'concreteFloor', size: [2, 2] },
    },
    defaultHeight: 2.8,
    lightSpacing: 4,
    light: { color: '#f2f0dc', intensity: 0.62, falloff: 2.5, radius: 6, ambient: '#2b2a25' },
    fixture: { shape: 'dome', size: [0.32, 0.1, 0.32], color: '#fbf6e2', glow: 2.3, frame: null },
    door: { frame: '#5d6466', leaf: 'doorSteel', knob: '#8b9091', kick: true },
    railing: { rail: '#3e4446', bars: '#3e4446', finish: 'paint' },
    window: { bars: true },
    fog: { color: '#191915', density: 0.05 },
    exposure: 1.05,
    bloom: 0.45,
    water: { tint: '#3a3a32', absorb: [1.3, 1.1, 1.1], wave: 0.2 },
    sound: { hum: 0.012, buzz: 0.08, room: 0.05, reverb: 0.6, reverbTime: 3.2, step: 'concrete',
      eerie: ['keys', 'tubestart', 'squeak', 'footsteps', 'knocks', 'creak'] },
    plan: { floor: '#d8d6cc', water: '#a9cbd6' },
  },

  // Gen/skybridge.js: en uendelig glassbro høyt over en tom by i skumringen (samme by som betongsalene, core/window-views.js).
  skybridge: {
    id: 'skybridge',
    label: 'The Skybridge',
    description: 'A glass bridge high above an empty city at dusk. It goes on for a long time.',
    hidden: true,
    surfaces: {
      wall: { tex: 'tileWallWhite', size: [1.5, 1.5] },
      base: { h: 0.1, color: '#2e3236' },
      floor: { tex: 'tileFloorGrey', size: [1.5, 1.5], gloss: { amount: 0.7, grid: 2 } },
      ceiling: { tex: 'ceilingTiles', size: [1.5, 1.5] },
      basin: { tex: 'tileFloorGrey', size: [1.5, 1.5] },
    },
    loopRepeats: [48], // utsikten gjentar seg hver 48. meter (core/window-views.js period): gangen (world/anomalies.js) flytter en så langt
    defaultHeight: 3.2,
    lightSpacing: 4,
    light: { color: '#f4ecff', intensity: 0.55, falloff: 2.4, radius: 7, ambient: '#232232' },
    fixture: { shape: 'panel', size: [1.2, 0.04, 0.3], color: '#f6f2ff', glow: 2.5, frame: '#cfd2d8' },
    door: { frame: '#3c4146', leaf: 'doorSteel', knob: '#9aa0a6', kick: true },
    railing: { rail: '#aeb4ba', bars: '#aeb4ba' },
    window: { sill: 0.08, head: 3.1, merge: true }, // glass fra gulv til tak, sammenhengende
    fog: { color: '#3c3a52', density: 0.012 },
    exposure: 1.1,
    bloom: 0.5,
    water: { tint: '#3a3a4a', absorb: [1.3, 1.1, 1.1], wave: 0.2 },
    sound: { hum: 0.01, buzz: 0.02, room: 0.03, reverb: 0.4, reverbTime: 2.4, step: 'tile',
      eerie: ['cardoor', 'tick', 'ball', 'footsteps', 'boom', 'groan'] },
    plan: { floor: '#dadde2', water: '#a9cbd6' },
  },
};
