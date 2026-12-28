// Flere sjeldne nivåer (gen/rare-levels.js; de første står i themes-rare.js): skjulte temaer (hidden) som bare finnes som et
// sjeldent nivå i den uendelige utforskingen og på faste plasser i Noclip. Samme format som core/themes.js.
// Parkeringsplassen, snøfeltet og havet er under åpen himmel (outdoor, core/terrain.js); glassgården er inne, med kjøpesenterets atrium
// (`atrium`: glasskuppel, fontener med kant og glassrekkverk). `daylight.own`: dagslyset i temaet er allerede tiden på døgnet, så
// himmelens lys (world/sky-dome.js SKY_TIMES) ganges ikke inn i det bakte lyset – ellers ble gatelyktene like mørke som resten.
export const MORE_RARE_THEMES = {
  // Gen/empty-lot.js: en enorm, tom parkeringsplass i skumringen, gatelykter over oppmalte felt og en butikk med lys i vinduene.
  lot: {
    id: 'lot',
    label: 'The Empty Lot',
    description: 'A car park at dusk that goes on and on, the lamps already lit, and a shop at the far end.',
    hidden: true,
    outdoor: true,
    fence: false, // ingen gjerde langs kanten (world/outdoor-fence.js): asfalten fortsetter inn i disen
    roofPitch: 0.12, // butikken har et nesten flatt tak (core/houses.js)
    surfaces: {
      wall: { tex: 'blockWall', size: [0.8, 1.6] },
      base: null,
      floor: { tex: 'asphalt', size: [3, 3] },
      ceiling: { tex: 'ceilingTiles', size: [1.2, 1.2] },
      basin: { tex: 'asphalt', size: [3, 3] },
      house: {
        wall: { tex: 'mallWall', size: [2, 2] },
        base: { h: 0.1, color: '#5a5e62' },
        floor: { tex: 'retailFloor', size: [2.4, 2.4] },
        ceiling: { tex: 'ceilingTiles', size: [1.2, 1.2] },
      },
      roof: { tex: 'asphalt', size: [3, 3] },
    },
    defaultHeight: 9, // høyt nok til at lyset fra gatelyktene (6,5 m) ikke stenges av «taket» over plassen
    lightSpacing: 4,
    light: { color: '#ffc98e', intensity: 1.6, falloff: 5, radius: 11, ambient: '#17151f' }, // kort rekkevidde: en lyskjegle under hver lykt
    daylight: { sun: '#ff9e7a', sunPower: 0.22, sky: '#6f6aa0', skyPower: 0.32, dome: 1, own: true },
    fixture: { shape: 'panel', size: [1.2, 0.04, 0.3], color: '#f6f8ff', glow: 3, frame: '#b8bcc0' },
    door: { frame: '#3c4146', leaf: 'doorSteel', knob: '#9aa0a6', kick: true },
    railing: { rail: '#5d6466', bars: '#5d6466' },
    window: { frame: '#3c4146', sill: 0.6, head: 2.4, merge: true, posts: 1.4, transom: 2.0 },
    fog: { color: '#3b3450', density: 0.011 },
    exposure: 1.15,
    bloom: 0.55,
    water: { tint: '#3a3a4a', absorb: [1.3, 1.1, 1.1], wave: 0.2 },
    sound: { hum: 0.01, buzz: 0.06, room: 0.002, reverb: 0.05, reverbTime: 0.8, step: 'concrete',
      eerie: ['cardoor', 'printer', 'trolley', 'muzak', 'footsteps', 'boom', 'whisper'] }, // printer: kvitteringen fra kassen i butikken
    plan: { floor: '#9a9aa0', water: '#a9cbd6' },
  },

  // Gen/whiteout.js: hvit, myk snø i tett tåke, en rekke gatelykter som viser veien og et busskur der den slutter.
  whiteout: {
    id: 'whiteout',
    label: 'The Whiteout',
    description: 'Soft snow in a white fog, a row of lamp posts to follow and a bus shelter where they end.',
    hidden: true,
    outdoor: true,
    fence: false,
    surfaces: {
      wall: { tex: 'plaster', size: [2, 2] },
      base: null,
      floor: { tex: 'snow', size: [3, 3] },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'snow', size: [3, 3] },
      house: {
        wall: { tex: 'plaster', size: [2, 2] },
        base: null,
        floor: { tex: 'snow', size: [3, 3] },
        ceiling: { tex: 'plaster', size: [2, 2] },
      },
      roof: { tex: 'plaster', size: [3, 3] },
    },
    tiles: { floor: { tex: 'snow', size: [3, 3] }, step: 'snow' },
    defaultHeight: 4,
    lightSpacing: 4,
    light: { color: '#fff2dc', intensity: 0.9, falloff: 3, radius: 10, ambient: '#969da6' },
    daylight: { sun: '#ffffff', sunPower: 0.08, sky: '#f4f7fb', skyPower: 1.28, dome: 1, own: true },
    fixture: { shape: 'disc', size: [0.4, 0.07, 0.4], color: '#fff0d8', glow: 2.4, frame: null },
    door: { frame: '#d8dde2', leaf: 'doorPanelWhite', knob: '#a8adb2', handle: 'knob' },
    railing: { rail: '#d8dde2', bars: '#d8dde2' },
    window: { frame: '#d8dde2', sill: 0.9, head: 2.1 },
    fog: { color: '#f2f5f8', density: 0.05 }, // tett: man ser bare den neste lykten
    exposure: 1.12,
    bloom: 0.3,
    water: { tint: '#5a6a72', absorb: [1.2, 0.9, 0.9], wave: 0.2 },
    sound: { hum: 0, buzz: 0, room: 0.001, reverb: 0.02, reverbTime: 0.4, step: 'snow',
      eerie: ['swing', 'squeak', 'wind', 'whisper', 'footsteps', 'boom'] },
    plan: { floor: '#f2f4f6', water: '#a9cbd6' },
  },

  // Gen/sea.js: to kaier av betong i disen, åpent hav mellom og et lys over havnen på den andre siden. Ingen åser utenfor kartet
  // (sea): havet går videre til horisonten (world/sea.js seaRing).
  sea: {
    id: 'sea',
    label: 'The Crossing',
    description: 'Two concrete quays in the haze, open sea between them and a light over the harbour on the far side.',
    hidden: true,
    outdoor: true,
    sea: true,
    fence: false,
    surfaces: {
      wall: { tex: 'concreteWall', size: [2, 2] },
      base: null,
      floor: { tex: 'concreteFloor', size: [3, 3] },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'concreteWall', size: [3, 3] },
      house: {
        wall: { tex: 'concreteWall', size: [2, 2] },
        base: null,
        floor: { tex: 'concreteFloor', size: [3, 3] },
        ceiling: { tex: 'plaster', size: [2, 2] },
      },
      roof: { tex: 'concreteWall', size: [3, 3] },
    },
    defaultHeight: 4,
    lightSpacing: 4,
    light: { color: '#ffd9a8', intensity: 0.9, falloff: 3, radius: 9, ambient: '#565e64' },
    daylight: { sun: '#dfe4e8', sunPower: 0.05, sky: '#c2cbd1', skyPower: 0.85, dome: 1, own: true },
    fixture: { shape: 'disc', size: [0.4, 0.07, 0.4], color: '#fff0d8', glow: 2.4, frame: null },
    door: { frame: '#8c9296', leaf: 'doorPanelWhite', knob: '#a8adb2', handle: 'lever' },
    railing: { rail: '#8c9296', bars: '#8c9296' },
    window: { frame: '#8c9296', sill: 0.9, head: 2.1 },
    fog: { color: '#a9b3b9', density: 0.0085 }, // lett havdis: god sikt mot fyret, byen langs kaien og de ytre moloene
    exposure: 1.0,
    bloom: 0.4,
    water: { tint: '#1f2e33', absorb: [1.7, 1.05, 0.95], wave: 0.55 },
    sound: { hum: 0, buzz: 0, room: 0.001, reverb: 0.02, reverbTime: 0.4, step: 'concrete',
      eerie: ['rattle', 'announce', 'cardoor', 'boom', 'whisper', 'footsteps'] }, // rigg som klirrer, en ferje som roper opp, en bil på kaien
    plan: { floor: '#9a9ea2', water: '#4a6670' },
  },

  // Gen/atrium.js: en innendørs hage under en glasskuppel – trær, fontener, rulletrapper opp til balkonger der ingen er, og dagslys
  // som aldri endrer seg.
  atrium: {
    id: 'atrium',
    label: 'The Atrium',
    description: 'A garden under glass: trees, fountains and escalators up to balconies where nobody is.',
    hidden: true,
    atrium: true, // glasskuppel, fontener med kant og glassrekkverk, som i kjøpesenteret (men egen stein og ikke speilgulv)
    // Egen stein (textures/atrium.js): varme sandsteinsheller på gulvet, i veggfoten og i fontenen – matt, ikke kjøpesenterets blanke
    // fliser og speilgulv – og hvitt tak.
    surfaces: {
      wall: { tex: 'plaster', size: [2, 2] },
      wall2: { tex: 'atriumStone', size: [2.4, 2.4], split: 1.2, trim: { h: 0.05, color: '#a89878' } },
      base: null,
      floor: { tex: 'atriumStone', size: [2.4, 2.4], gloss: { amount: 0.15, grid: 1 } },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'atriumStone', size: [2.4, 2.4], caustics: true },
    },
    defaultHeight: 9.6,
    lightSpacing: 4,
    light: { color: '#fff3e2', intensity: 1.05, falloff: 3.4, radius: 12, ambient: '#7a746a' }, // lyst: dagslys under glass
    fixture: { shape: 'disc', size: [0.5, 0.05, 0.5], color: '#fff8ea', glow: 3, frame: null },
    door: { frame: '#b8a98c', leaf: 'doorFlatCream', knob: '#c9ced2', kick: true },
    railing: { rail: '#b8a078', bars: '#547773', finish: 'brass', barsFinish: 'paint' },
    fog: { color: '#d6d0c2', density: 0.009 },
    exposure: 1.2,
    bloom: 0.45,
    water: { tint: '#456d69', absorb: [0.65, 0.42, 0.36], wave: 0.1 },
    sound: { hum: 0.008, buzz: 0, room: 0.03, reverb: 0.7, reverbTime: 5, step: 'tile',
      eerie: ['splash', 'birds', 'typing', 'chime', 'footsteps', 'muzak', 'whisper'] }, // typing: fra et kontor bak balkongen
    plan: { floor: '#ece4d4', water: '#789e96' },
  },

  // Gen/book-stacks.js: en smal gang mellom bokhyller som går 14 m opp, én rekke lysrør langt der oppe, dis, og en åpen bok på
  // gulvet. Gangen gjentar seg (world/anomalies.js): veggene, teppet og lysene går opp i LOOP meter.
  bookstacks: {
    id: 'bookstacks',
    label: 'The Stacks',
    description: 'A narrow aisle between shelves that go up into the haze. It goes on for a long time.',
    hidden: true,
    surfaces: {
      wall: { tex: 'bookWall', size: [2, 2] }, // hyllene er veggen (textures/library.js)
      base: null,
      floor: { tex: 'libraryCarpet', size: [4, 4] },
      ceiling: { tex: 'plaster', size: [2, 2] },
      basin: { tex: 'libraryCarpet', size: [4, 4] },
    },
    loopRepeats: [48], // gangen flytter en 48 m (world/anomalies.js): veggen (2 m), teppet (4 m) og lysene (3 m) går opp i det
    defaultHeight: 14,
    lightSpacing: 3,
    light: { color: '#e6f0d8', intensity: 1.15, falloff: 3.4, radius: 15, ambient: '#201e19' }, // høyt oppe: må nå ned til teppet
    fixture: { shape: 'tube', size: [1.3, 0.07, 0.14], color: '#eef8e4', glow: 4.5, frame: '#3a3a34' },
    door: { frame: '#4e301b', leaf: 'doorVeneer', knob: '#c9a45a', handle: 'lever' },
    railing: { rail: '#4e301b', bars: '#4e301b', finish: 'wood' },
    fog: { color: '#5a5a4c', density: 0.085 }, // tett dis: lysrørene forsvinner oppover og bortover
    exposure: 1.05,
    bloom: 0.6,
    bloomRadius: 0.5,
    water: { tint: '#3a3a30', absorb: [1.2, 1, 0.9], wave: 0.2 },
    sound: { hum: 0.05, buzz: 0.14, room: 0.02, reverb: 0.55, reverbTime: 3.2, step: 'carpet',
      eerie: ['footsteps', 'whisper', 'tubestart', 'transformer', 'keys'] }, // et lysrør som tenner, et trafoskap, nøkler langt borte
    plan: { floor: '#d6c8c0', water: '#a9c4cc' },
  },
};
