// Tingene brevene i Noclip snakker om (gen/story.js), bygget av enkle former og tegnede teksturer (world/props-story.js).
// Del av katalogen i object-catalog.js. De hører bare hjemme i Noclip-områdene, så de står ikke i møbleringen (PLANS). Ren data.

import { ccBy } from './object-credit.js';

export const STORY_OBJECTS = {
  // Kritt på veggen (Surveyorens merker og Ellis' egne); v = teksten i CHALK (gen/story.js). flat: ingen kontaktskygge.
  chalk: { label: 'Chalk writing', build: 'chalk', size: [1.7, 0.95, 0.01], mount: 'wall', lift: 0.8 },
  chalklow: { label: 'Chalk mark (low)', build: 'chalk', size: [0.5, 0.3, 0.01], mount: 'wall', lift: 0.06, small: true },
  chalkfloor: { label: 'Chalk on the floor', build: 'chalkfloor', size: [1.6, 0.004, 0.8], flat: true },
  peachtin: { label: 'Tin of peaches', build: 'peachtin', size: [0.2, 0.12, 0.12] },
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
  fidsgate0: { label: 'Departure board (gate 0)', build: 'fidsgate0', size: [1.5, 2.29, 0.3], glow: 0.12 },
  speaker: { label: 'Ceiling speaker', build: 'speaker', size: [0.32, 0.09, 0.32], mount: 'ceiling', flat: true },
  // Nøkkelen til en låst dør i Noclip (gen/noclip-things.js): pickup, så den tegnes for seg og kan tas (view3d/noclip-things.js).
  key: { label: 'Key', build: 'doorkey', size: [0.08, 0.008, 0.032], flat: true, pickup: true },
  // Radioen som spiller langt borte i noen nivåer (gen/noclip-events.js); E slår den av og på (view3d/noclip-events.js).
  radio: { label: 'Old radio', build: 'radio', size: [0.34, 0.2, 0.12] },
  // En enslig gummiand på tørt gulv (gen/noclip-events.js og gen/special-rooms-more.js): samme CC0-modell som duck, uten floats.
  dryduck: { label: 'Rubber duck (dry)', file: 'rubber_duck', size: [0.214, 0.286, 0.3], credit: 'Rubber Duck Toy – Poly Haven (CC0)' },
  // Den høye ved døren på nivå 100 (gen/zones.js): en skannet skulptur, malt svart i modellsteget (model.json color) – uten
  // kunstnerens maling og uten ansikt, som i brevene. Står (ingen skjelett å forme). Så høy at den nesten når taket i gangen (2,6 m).
  tallone: {
    label: 'The tall one',
    file: 'long_man_standing',
    scale: 1.135, // modellen er 2,11 m høy
    size: [0.66, 2.4, 0.69],
    ...ccBy('Me Man by Viola Frey', 'alban', 'https://sketchfab.com/3d-models/me-man-by-viola-frey-3ce9887d389e430da7389d24c6e90aec', 'https://sketchfab.com/alban',
      'painted solid black (texture removed), simplified and optimized for real-time rendering'),
  },
};
