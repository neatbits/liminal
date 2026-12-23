// Innredningen i butikkene i kjøpesenteret (gen/mall-shops.js), én familie per butikktype: parfymeri, leketøy, herreklær, godteri,
// varehus og kafé. Bygget av enkle former i world/props-boutique.js og props-boutique-more.js. glowColor: fargen på lyset fra
// montrene (glow), som står på selv om butikken er stengt. Ren data.
const wall = { glowAt: 1.5, glowOut: 0.55 }; // lyset fra monteren, litt foran varene

export const SHOP_OBJECTS = {
  perfumewall: { label: 'Perfume display', build: 'perfumewall', size: [1.84, 2.25, 0.4], glow: 0.42, glowColor: '#ffd9da', ...wall },
  perfumebar: { label: 'Perfume counter', build: 'perfumebar', size: [1.5, 1.42, 0.7], glow: 0.08, glowAt: 1.2, glowColor: '#ffe0d8' },
  toywall: { label: 'Toy shelves', build: 'toywall', size: [1.84, 2.1, 0.45], glow: 0.4, glowColor: '#fff0cc', ...wall },
  toytable: { label: 'Toy train table', build: 'toytable', size: [1.5, 0.86, 1] },
  suitrail: { label: 'Suit rail', build: 'suitrail', size: [1.84, 2.25, 0.62], glow: 0.42, glowColor: '#ffe0b8', ...wall },
  mannequin: { label: 'Mannequin', build: 'mannequin', size: [0.56, 1.72, 0.42] }, // o.v: 0–2 dress, 3–5 kjole
  sweetwall: { label: 'Pick & mix wall', build: 'sweetwall', size: [1.84, 2.15, 0.45], glow: 0.42, glowColor: '#fff2e6', ...wall },
  sweetbar: { label: 'Sweet jars', build: 'sweetbar', size: [1.1, 1.62, 1.1] },
  handbagwall: { label: 'Handbag display', build: 'handbagwall', size: [1.84, 2.25, 0.4], glow: 0.42, glowColor: '#ffe9c8', ...wall },
  goodstable: { label: 'Display table with goods', build: 'goodstable', size: [1.3, 1.02, 0.9] }, // o.v: 0 varehus, 1 herreklær, 2 leketøy
  cakecase: { label: 'Cake counter', build: 'cakecase', size: [1.7, 1.3, 0.72], glow: 0.4, glowAt: 1.5, glowOut: 0.35, glowColor: '#ffe2b4' },
  menuboard: { label: 'Café menu', build: 'menuboard', size: [1.6, 0.8, 0.05], mount: 'wall', lift: 1.75 },
  recordwall: { label: 'Record display', build: 'recordwall', size: [1.84, 2.25, 0.44], glow: 0.42, glowColor: '#ffe0a8', ...wall },
  recordbin: { label: 'Vinyl browse bin', build: 'recordbin', size: [1.34, 1.02, 0.84] },
  listeningbar: { label: 'Listening station', build: 'listeningbar', size: [1.44, 1.38, 0.62], glow: 0.24, glowAt: 1.3, glowOut: 0.3, glowColor: '#ffdca0' },
  jewelwall: { label: 'Jewellery & clock display', build: 'jewelwall', size: [1.84, 2.25, 0.4], glow: 0.42, glowColor: '#fff0c8', ...wall },
  jewelcase: { label: 'Glass jewellery vitrine', build: 'jewelcase', size: [1.32, 1.2, 0.68], glow: 0.22, glowAt: 1.15, glowColor: '#fff2cc' },
  clockstand: { label: 'Showcase pendulum clock', build: 'clockstand', size: [0.72, 2.16, 0.52] },
  shopposter: { label: 'Shop poster', build: 'shopposter', size: [0.8, 1.1, 0.04], mount: 'wall', lift: 1.25 }, // o.v: butikktypen
  plinth: { label: 'Window display', build: 'plinth', size: [0.6, 1.35, 0.6] }, // o.v: butikktypen
};
