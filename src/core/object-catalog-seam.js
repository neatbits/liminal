// Gjenstandene i overgangene med en scene i Noclip (gen/seam-pieces.js): heisen, kjølerommet, T-banevognen, svingdøra, kassa,
// sikkerhetskontrollen, fotoautomaten, scenen, rulleporten, speilene og trappene. Tegnes av world/props-seam-a.js, -b.js og -c.js.
// seam: varianten står i o.v (world/props.js propKey). shell: kledning man ikke støter i (core/objects.js objectColliders) – vegger,
// rammer og tepper som står inntil rutenes vegger, eller beveger seg; det man skal gå rundt (benkene, kassa, båndet), stenger som
// vanlig. thin: stenger for gåeren, men er så smal at den ikke stenger en hel rute i rutenettet (gen/zone-paths.js solidObjects).
// glass i delene: gjennomsiktig (world/objects.js). Ren data.

import { ccBy } from './object-credit.js';

const SECURITY = ccBy('Airport scene security  (Шереметьево)', 'leorismals2020', 'https://sketchfab.com/3d-models/airport-scene-security-62e557032b364094b60d9491dc79ef44',
  'https://sketchfab.com/leorismals2020', 'one piece cut out of the scene, shortened and optimized for real-time rendering');
const TRAIN = ccBy('Subway train interior', 'Lukas Hahn 3D', 'https://sketchfab.com/3d-models/subway-train-interior-f90d26d89ad44da4af508648f870a816',
  'https://sketchfab.com/specter', 'shortened, narrowed, back door removed, simplified and optimized for real-time rendering');

const shell = (label, build, size, more = {}) => ({ label, build, size, seam: true, shell: true, ...more });
const solid = (label, build, size, more = {}) => ({ label, build, size, seam: true, ...more });

export const SEAM_OBJECTS = {
  // Heisen: rammen med etasjetallet utenfor, dørbladene som glir, kabinen og tallet inne over døra ut.
  liftportal: shell('Lift door frame', 'liftportal', [3.0, 2.4, 0.08]),
  liftdoor: shell('Lift door', 'liftdoor', [0.5, 2.1, 0.04]),
  liftcab: shell('Lift car', 'liftcab', [3.0, 2.35, 2.0]),
  liftnum: shell('Lift floor display', 'liftnum', [0.36, 0.16, 0.03]),
  // Kjølerommet: skiltet over døra, plaststrimlene og fordamperen i taket på den kalde siden.
  coldsign: shell('Cold store sign', 'coldsign', [0.9, 0.3, 0.04]),
  stripbar: shell('Strip curtain rail', 'stripbar', [1.0, 0.08, 0.08]),
  pvcstrip: shell('Plastic strip', 'pvcstrip', [0.22, 2.0, 0.008]),
  frostunit: shell('Cooling unit', 'frostunit', [1.2, 0.45, 0.5]),
  // T-banevognen: veggene med vinduene, benkene, og lyset fra et tog som passerer ute i tunnelen.
  // Vogna er en modell (setene er dens egne); setene stenger som usynlige bokser der modellens benker står (hidden).
  traincar: { label: 'Train carriage', file: 'subway_train_interior', scale: 0.0092, size: [3.075, 2.938, 6.02], seam: true, shell: true, ...TRAIN },
  trainbench: { label: 'Train seats', size: [1.4, 0.95, 0.46], seam: true, hidden: true },
  trainstreak: shell('Passing lights', 'trainstreak', [1.4, 0.45, 0.01]),
  // Svingdøra: trommelen med glassbuene, vingene som går rundt, navet og glassveggen ved siden av.
  revdrum: shell('Revolving door drum', 'revdrum', [2.3, 2.45, 3.0]),
  revwings: shell('Revolving door wings', 'revwings', [2.0, 2.25, 2.0]),
  revcore: solid('Revolving door post', 'revcore', [0.22, 2.3, 0.22], { thin: true }),
  revpane: solid('Glass wall', 'revpane', [0.4, 2.3, 0.08], { thin: true }),
  // Kassa: disken med båndet og skanneren, godterihylla og kurvene.
  checkout: solid('Checkout', 'checkout', [3.6, 1.0, 0.9]),
  candyrack: solid('Candy rack', 'candyrack', [1.8, 1.3, 0.45]),
  basketstack: solid('Shopping baskets', 'basketstack', [0.5, 0.62, 0.38]),
  // Sikkerhetskontrollen: røntgenbåndet, bordet med plastkassene, portalen, den grønne lampen og glassveggene.
  xraybelt: { label: 'X-ray belt', file: 'xray_belt', scale: 0.45, turn: Math.PI / 2, size: [3.783, 1.312, 0.979], seam: true, ...SECURITY },
  traytable: solid('Tray table', 'traytable', [0.6, 0.86, 0.45]),
  detector: { label: 'Metal detector', file: 'security_portal', scale: 0.55, size: [1.353, 2.266, 0.726], seam: true, shell: true, ...SECURITY },
  detlamp: shell('Detector lamp', 'detlamp', [0.3, 0.08, 0.1]),
  secscreen: solid('Glass screen', 'secscreen', [0.9, 1.3, 0.06]),
  // Fotoautomaten: fronten, forhengene, innsiden med kameraet og baksiden der bildene kommer ut.
  boothfront: shell('Photo booth', 'boothfront', [1.6, 2.5, 0.07]),
  boothcurtain: shell('Booth curtain', 'boothcurtain', [0.98, 1.98, 0.03]),
  boothinside: shell('Photo booth inside', 'boothinside', [1.0, 2.1, 2.0]),
  boothback: shell('Photo booth back', 'boothback', [1.6, 2.5, 0.07]),
  // Scenen: tauene bak, spøkelseslyset (lyser: glow), teppet, rammen, gulvet, spotlyset, mikrofonen og rampelyset.
  flyrail: shell('Fly rail', 'flyrail', [2.2, 3.0, 0.3]),
  ghostlight: shell('Ghost light', 'ghostlight', [0.5, 1.75, 0.5], { glow: 0.55, glowAt: 1.62 }),
  stagecurtain: shell('Stage curtain', 'stagecurtain', [1.6, 3.3, 0.18]),
  proscenium: shell('Proscenium', 'proscenium', [3.0, 3.35, 0.14]),
  stageboards: shell('Stage floor', 'stageboards', [3.45, 0.02, 3.0], { flat: true }),
  spotbeam: shell('Spotlight beam', 'spotbeam', [1.5, 3.3, 1.5]),
  micstand: shell('Microphone stand', 'micstand', [0.3, 1.55, 0.3]),
  footlights: shell('Footlights', 'footlights', [3.0, 0.1, 0.2]),
  // Rulleporten (begge sider), påkjøringsvernet, oljeflekken, skiltet og kjeglen.
  rollshutter: shell('Roller door', 'rollshutter', [3.0, 2.6, 0.08]),
  wallguard: shell('Wall guard', 'wallguard', [0.25, 1.1, 0.14]),
  oilstain: shell('Oil stain', 'oilstain', [1.2, 0.004, 0.9], { flat: true }),
  nopark: shell('No parking sign', 'nopark', [0.9, 0.4, 0.02]),
  trafficcone: shell('Traffic cone', 'trafficcone', [0.36, 0.7, 0.36]),
  // Speilgangen: mirror = glasset (bredde, høyde, midten over bunnen) for world/mirrors.js.
  tallmirror: shell('Tall mirror', 'tallmirror', [0.86, 2.1, 0.05], { mirror: [0.78, 1.95, 1.06] }),
  // Trappene: plakatrammene langs rulletrappen, etasjeskiltene og håndlistene.
  adframe: shell('Poster frame', 'adframe', [0.75, 1.05, 0.05]),
  floorsign: shell('Floor sign', 'floorsign', [0.5, 0.34, 0.03]),
  stairrail: shell('Stair handrail', 'stairrail', [3.0, 1.85, 0.08]),
  // Taubanen i byen (gen/city-cablecar.js): kabinen som går over kløften med en (view3d/cable-car.js flytter den).
  // Kabinen i taubanen (Noclip 91, view3d/cable-car.js): man står inne i den, så teksturen er 2048 (3dmodels/cable_car/model.json).
  cablecab: { label: 'Cable car', file: 'cable_car', scale: 1.45, size: [2.7, 5.475, 1.531], seam: true, shell: true,
    ...ccBy('Rusty Cableway wagon Low Poly Game Ready', 'Sain Zhu', 'https://sketchfab.com/3d-models/rusty-cableway-wagon-low-poly-game-ready-ab93ce83584645ea8850269e4ce1bbc8', 'https://sketchfab.com/zhukaev97', 'scaled and optimized for real-time rendering') },
};
