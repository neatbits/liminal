// Tingene brevene i Noclip snakker om (gen/story.js), bygget av enkle former og tegnede teksturer (world/props-story.js).
// Del av katalogen i object-catalog.js. De hører bare hjemme i Noclip-områdene, så de står ikke i møbleringen (PLANS). Ren data.

import { ccBy } from './object-credit.js';

export const STORY_OBJECTS = {
  // Kritt på veggen (Surveyorens merker og Ellis' egne); v = teksten i CHALK (gen/story.js). flat: ingen kontaktskygge.
  chalk: { label: 'Chalk writing', build: 'chalk', size: [1.7, 0.95, 0.01], mount: 'wall', lift: 0.8 },
  chalklow: { label: 'Chalk mark (low)', build: 'chalk', size: [0.5, 0.3, 0.01], mount: 'wall', lift: 0.06, small: true },
  chalkfloor: { label: 'Chalk on the floor', build: 'chalkfloor', size: [1.6, 0.004, 0.8], flat: true },
  peachtin: { label: 'Tin of peaches', file: 'canned_food', scale: 0.00087, size: [0.087, 0.12, 0.087], ...ccBy('Canned+Food', 'eyes360vr', 'https://sketchfab.com/3d-models/cannedfood-d4869195458541aead974fa95b6afbb7', 'https://sketchfab.com/eyes360vr', 'label repainted (peaches, no brand), simplified and optimized for real-time rendering') },
  blanket: { label: 'Folded blanket', build: 'blanket', size: [0.55, 0.09, 0.4] },
  bellstand: { label: 'Bell on a stand', build: 'bellstand', size: [0.5, 0.86, 0.5], surface: 0.76 },
  walldrawer: { label: 'Drawer in the wall', build: 'walldrawer', size: [0.54, 0.2, 0.05], mount: 'wall', lift: 0.85 },
  drawing: { label: "Child's drawing", build: 'drawing', size: [0.32, 0.24, 0.01], mount: 'wall', lift: 1.0 },
  receipt: { label: 'Receipt', build: 'receipt', size: [0.08, 0.01, 0.19], flat: true },
  letterrows: { label: 'A hundred letters', build: 'letterrows', size: [2.1, 0.03, 2.9], flat: true },
  // Flere ting fra brevene (gen/story-more.js, world/props-letters.js): skoene noen satte pent (8), pennen fra butikken (66), lapper
  // fra andre (10, 23, 43; v = teksten i NOTES, lest med E), utklippstavlene på sengene (41; v 1: «ELLIS – waiting»), prislappen på
  // lampen (48), avgangstavlen med gate 0 (62) og høyttaleren i taket over bassenget (26).
  shoes: { label: 'Pair of shoes', build: 'shoes', size: [0.26, 0.1, 0.29] },
  pen: { label: 'Ballpoint pen', build: 'pen', size: [0.15, 0.012, 0.012], flat: true },
  // Krittbiten på gulvet ved firkanten i lageret (gen/noclip.js): E tar den, og så kan man tegne (view3d/noclip-chalk.js).
  chalkstick: { label: 'Stick of chalk', build: 'chalkstick', size: [0.11, 0.022, 0.05], flat: true },
  note: { label: 'Note', build: 'note', size: [0.15, 0.004, 0.2], flat: true },
  clipboard: { label: 'Clipboard', build: 'clipboard', size: [0.23, 0.02, 0.32], flat: true },
  pricetag: { label: 'Price tag', build: 'pricetag', size: [0.05, 0.09, 0.004], flat: true },
  // Navnet på en pappeske i bodene (35; v = navnet i BOX_NAMES, gen/story-more.js): maskeringstape på forsiden av esken.
  boxname: { label: 'Name on a box', build: 'boxname', size: [0.35, 0.09, 0.004], flat: true },
  // Byens arkiv (gen/city-archive.js, world/props-archive.js): messingplakett, sammenrullet blåkopi og skjult UV-merke.
  cityplaque: { label: 'Municipal plaque', build: 'cityplaque', size: [0.76, 0.48, 0.035], mount: 'wall', lift: 1.32 },
  archiveslot: { label: 'Empty plaque mount', build: 'archiveslot', size: [0.76, 0.48, 0.025], mount: 'wall', lift: 1.32 },
  cityblueprint: { label: 'City blueprint', build: 'cityblueprint', size: [0.72, 0.05, 0.48], flat: true },
  archiveprojector: { label: '16mm slide projector', build: 'archiveprojector', size: [0.34, 0.46, 0.42] },
  tripodscreen: { label: 'Tripod projection screen', build: 'tripodscreen', size: [2.32, 2.42, 0.72] },
  uvmark: { label: 'Architect UV mark', build: 'uvmark', size: [1.35, 0.68, 0.01], mount: 'wall', lift: 1.15 },
  fidsgate0: { label: 'Departure board (gate 0)', build: 'fidsgate0', size: [1.5, 2.29, 0.3], glow: 0.12 },
  speaker: { label: 'Ceiling speaker', build: 'speaker', size: [0.32, 0.09, 0.32], mount: 'ceiling', flat: true },
  // Nøkkelen til en låst dør i Noclip (gen/noclip-things.js): pickup, så den tegnes for seg og kan tas (view3d/noclip-things.js).
  key: { label: 'Key', file: 'gold_key', scale: 0.0106, size: [0.08, 0.0077, 0.0251], flat: true, pickup: true, glowFrom: -1, /* messingen glimter av seg selv, så den 8 cm lange nøkkelen kan finnes i mørket */ ...ccBy('Old Gold Key', '3Dee', 'https://sketchfab.com/3d-models/old-gold-key-f5dc85be7a5041af8664c50959c89001', 'https://sketchfab.com/mellydeeis', 'laid flat, simplified and optimized for real-time rendering') },
  // Radioen som spiller langt borte i noen nivåer (gen/noclip-events.js); E slår den av og på (view3d/noclip-events.js).
  radio: { label: 'Old radio', file: 'old_radio', scale: 0.011, size: [0.339, 0.23, 0.145], ...ccBy('Old Radio', 'gorzi', 'https://sketchfab.com/3d-models/old-radio-60279aff8aae432a9933b9fb6374c2f1', 'https://sketchfab.com/gorzi90') },
  // En enslig gummiand på tørt gulv (gen/noclip-events.js og gen/special-rooms-more.js): samme CC0-modell som duck, uten floats.
  dryduck: { label: 'Rubber duck (dry)', file: 'rubber_duck', size: [0.214, 0.286, 0.3], throwable: true, buoyant: true, credit: 'Rubber Duck Toy – Poly Haven (CC0)' },
  // Den høye ved døren på nivå 100 (gen/zones.js): en skannet skulptur, malt svart i modellsteget (model.json color) – uten
  // kunstnerens maling og uten ansikt, som i brevene. Står (ingen skjelett å forme). Så høy at den nesten når taket i gangen (2,6 m).
  // Til de håndbygde scenene (gen/noclip-scenes.js, world/props-scenes.js): skoleklokka med visere som går etter den virkelige
  // tiden (live: world/live-clocks.js; nivå 29) og møblene under laken i dampbadet (nivå 74).
  schoolclock: { label: 'School clock', build: 'schoolclock', size: [0.36, 0.36, 0.045], mount: 'wall', lift: 2.05, live: true },
  sheetchair: { label: 'Chair under a sheet', build: 'sheetchair', size: [0.54, 0.97, 0.56] },
  sheetarmchair: { label: 'Armchair under a sheet', build: 'sheetarmchair', size: [0.96, 0.98, 0.9] },
  sheetsofa: { label: 'Sofa under a sheet', build: 'sheetsofa', size: [2.04, 0.95, 0.94] },
  sheetwardrobe: { label: 'Wardrobe under a sheet', build: 'sheetwardrobe', size: [1.2, 1.95, 0.64] },
  sheetpiano: { label: 'Piano under a sheet', build: 'sheetpiano', size: [1.56, 1.36, 0.66] },
  sheetlamp: { label: 'Lamp under a sheet', build: 'sheetlamp', size: [0.5, 1.67, 0.5] },
  tallone: {
    label: 'The tall one',
    file: 'long_man_standing',
    scale: 1.135, // modellen er 2,11 m høy
    size: [0.66, 2.4, 0.69],
    ...ccBy('Me Man by Viola Frey', 'alban', 'https://sketchfab.com/3d-models/me-man-by-viola-frey-3ce9887d389e430da7389d24c6e90aec', 'https://sketchfab.com/alban',
      'painted solid black (texture removed), simplified and optimized for real-time rendering'),
  },
};
