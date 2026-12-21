// Utendørs temaer (samme format som i themes.js, under åpen himmel: core/terrain.js). Landskapet: gress, en grussti (belegget,
// FINISH.TILES), hvite stakittgjerder og noen få hvite trehus med saltak. Veggene er husenes kledning utvendig; inne har husene
// egne flater (`surfaces.house`). Taket (`surfaces.roof`) legges over hvert hus (world/house-roofs.js). `daylight`: himmel- og sollys
// (world/daylight.js) og hvor lys himmelkuppelen er (world/sky-dome.js). Takhøyden er veggene på husene.
export const OUTDOOR_THEMES = {
  meadow: {
    id: 'meadow',
    label: 'The Meadow',
    description: 'White picket fences, a gravel path and a few quiet houses under a summer sky.',
    outdoor: true,
    surfaces: {
      wall: { tex: 'sidingWhite', size: [2, 2] },
      base: null,
      floor: { tex: 'meadowGrass', size: [2.5, 2.5], meadow: true }, // meadow: blomsterflekker og variasjon (world/meadow-patches.js)
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'meadowGravel', size: [2, 2], caustics: true },
      house: {
        wall: { tex: 'wallpaperHome', size: [1.2, 1.2] },
        base: { h: 0.1, color: '#f1eee6' },
        floor: { tex: 'floorboards', size: [2, 2] },
        ceiling: { tex: 'plaster', size: [2, 2] },
      },
      roof: { tex: 'roofShingles', size: [3, 3] },
    },
    tiles: { floor: { tex: 'meadowGravel', size: [2, 2] }, step: 'concrete' }, // stien
    defaultHeight: 2.6,
    lightSpacing: 3,
    light: { color: '#ffe2b8', intensity: 0.55, falloff: 2.3, radius: 8, ambient: '#3a3328' },
    daylight: { sun: '#fff2dc', sunPower: 1.0, sky: '#b9cdeb', skyPower: 0.85, dome: 1.0 },
    fixture: { shape: 'disc', size: [0.4, 0.07, 0.4], color: '#fff0d8', glow: 2.6, frame: null },
    door: { frame: '#f4f2ec', leaf: 'doorPanelWhite', knob: '#c9a45a', handle: 'knob', model: 'exterior' },
    railing: { rail: '#f4f2ec', bars: '#f4f2ec', finish: 'paint' },
    window: { bars: true, frame: '#f4f2ec', sill: 0.9, head: 2.1 },
    fog: { color: '#aab4c4', density: 0.005 }, // disen langt ute: som himmelen rett over horisonten (world/sky-dome.js SKY.cut)
    exposure: 1.0,
    bloom: 0.25,
    water: { tint: '#3f5a52', absorb: [1.2, 0.8, 0.9], wave: 0.25 },
    sound: { hum: 0, buzz: 0, room: 0.004, reverb: 0.05, reverbTime: 0.6, step: 'carpet',
      eerie: ['footsteps', 'whisper', 'knocks', 'birds', 'swing', 'wind'] },
    plan: { floor: '#cfe0b4', water: '#9fc8d8' },
  },
};
