// Biblioteket (samme format som i themes.js): store saler med rader av bokhyller, lesesaler med lange bord og et magasin med
// tette hyller (gen/library.js, gen/library-layouts.js). Gammelt, mønstret teppe, varm gips, takplater med lyspaneler og et
// varmt, disig lys som henger i lufta mellom hyllene.
export const LIBRARY_THEMES = {
  library: {
    id: 'library',
    label: 'The Library',
    description: 'Rows of wooden shelves under warm, humming panels. The carpet is older than the books, and the next hall is always lit.',
    surfaces: {
      wall: { tex: 'libraryWall', size: [2, 2] },
      base: { h: 0.12, color: '#6b4a30' }, // gulvlist i tre
      floor: { tex: 'libraryCarpet', size: [4, 4] },
      ceiling: { tex: 'libraryCeiling', size: [2.4, 2.4] },
      basin: { tex: 'libraryCarpet', size: [3, 3] },
    },
    defaultHeight: 3,
    lightSpacing: 4,
    light: { color: '#ffc68c', intensity: 0.72, falloff: 2.6, radius: 10, ambient: '#3a2c20' },
    bounce: { power: 1.6, color: '#94584a' }, // fra teppet (world/bounce.js)
    fixture: { shape: 'panel', size: [1.2, 0.04, 0.6], color: '#fff0da', glow: 3, frame: '#b8ad98' },
    door: { frame: '#6b4a30', leaf: 'doorVeneer', knob: '#c9a45a', handle: 'lever' },
    railing: { rail: '#6b4a30', bars: '#6b4a30', finish: 'wood' },
    fog: { color: '#a87a50', density: 0.035 }, // varm dis mellom hyllene
    exposure: 1.05,
    bloom: 0.5,
    bloomRadius: 0.5, // myk glød rundt panelene, som i disen på bildet
    water: { tint: '#5a4636', absorb: [1.1, 0.9, 0.8], wave: 0.2 },
    sound: { hum: 0.04, buzz: 0.12, room: 0.03, reverb: 0.3, reverbTime: 1.6, step: 'carpet',
      eerie: ['footsteps', 'whisper', 'knocks', 'squeak', 'tick', 'doorclose'] }, // hjulet på en boktralle, en klokke og en dør langt borte
    plan: { floor: '#e2cfc4', water: '#a9c4cc' },
  },
};
