// Gjenstander bygget av enkle former for stedene i Noclip 4–8, 19 og 26 (gen/scene-carwash.js, scene-party.js, scene-countdown.js,
// scene-corridor.js, scene-beds.js, scene-passage.js, scene-waterpark.js): bilvasken, selskapsrommene, butikkfrontene, serverrommet og
// badelandet. Tegnes av world/props-carwash.js, props-party.js, props-shopfront.js og props-waterpark.js. Ren data.

import { ccBy } from './object-credit.js';

export const PLACE_OBJECTS = {
  // Bilvasken: ny komplett bilvaskportal med spinnende sidebørster og toppvals som går opp og ned (walk: gåbar gjennom).
  carwashportal: {
    label: 'Car wash portal',
    file: 'car_wash',
    scale: 0.96,
    size: [3.82, 3.36, 2.88],
    walk: true,
    washRig: true,
    ...ccBy('Car wash portal - Free 3D Model', 'Horrd', 'https://sketchfab.com/3d-models/car-wash-portal-free-3d-model-afbdd8b5bfde48e0afbebf65fcc0e870', 'https://sketchfab.com/horrd'),
  },
  // Bilvasken: valsene står, portalen henger fra taket med stolpene ned langs veggene (overhang, så den stenger ikke midt i hallen).
  washbrush: { label: 'Car wash brush', build: 'washbrush', size: [0.95, 2.6, 0.95] },
  washarch: { label: 'Car wash gantry', build: 'washarch', size: [0.6, 0.72, 0.36], mount: 'ceiling' },
  floorarrow: { label: 'Floor arrow', build: 'floorarrow', size: [0.8, 0.005, 1.6], flat: true },
  washsign: { label: 'Car wash sign', build: 'washsign', size: [1.7, 0.7, 0.16], mount: 'wall', lift: 2.1, glow: 0.18, glowAt: 0.3 },
  boomgate: { label: 'Barrier', build: 'boomgate', size: [0.4, 1.1, 0.4] },
  // Selskapsrommene i lekelandet: ballongene og vimplene, det dekkede bordet (står oppå et bord), kakeesken og skiltet ved døren.
  balloons: { label: 'Balloons', build: 'balloons', size: [0.3, 2.7, 0.3] },
  bunting: { label: 'Bunting', build: 'bunting', size: [3, 0.5, 0.05], mount: 'wall', lift: 2.0 },
  partyset: { label: 'Party table setting', build: 'partyset', size: [1.6, 0.17, 0.74] },
  cakebox: { label: 'Cake box', build: 'cakebox', size: [0.35, 0.17, 0.35] },
  partysign: { label: 'Party room sign', build: 'partysign', size: [0.72, 0.44, 0.03], mount: 'wall', lift: 1.5 },
  // Butikkfrontene: rullegitteret med skiltet over (o.v: butikken, o.state: nede, halvveis oppe, slukket), prisskiltet og serverskapet.
  stairgate: { label: 'Security gate', build: 'stairgate', size: [3.0, 2.4, 0.12] }, // gitteret øverst i trappene (Noclip 44)
  shutter: { label: 'Shop shutter', build: 'shutter', size: [3.0, 3.24, 0.36], mount: 'wall', glow: 0.12, glowAt: 2.9 },
  bedsign: { label: 'Price sign', build: 'bedsign', size: [0.32, 1.12, 0.22] },
  serverrack: { label: 'Server rack', build: 'serverrack', size: [0.6, 2.04, 0.96] },
  // Badelandet: høyttaleren og blokkene står fast i vannet (inWater), livredderstolen og mikrofonen på land.
  lifeguard: { label: 'Lifeguard chair', build: 'lifeguard', size: [1.0, 2.35, 1.1] },
  paspeaker: { label: 'Speaker pole', build: 'paspeaker', size: [0.5, 3.95, 1.0], inWater: true },
  microphone: { label: 'Microphone', build: 'microphone', size: [0.15, 0.32, 0.16] },
  rock: { label: 'Artificial rock', build: 'rock', size: [2.3, 1.7, 1.9] },
  rockpool: { label: 'Rock in water', build: 'rock', size: [2.3, 1.7, 1.9], inWater: true, sink: 0.8 },
  // Fossen står på bunnen 1,2 m under vannflaten (WATERFALL_BASE i world/props-waterfall.js).
  waterfall: { label: 'Waterfall', build: 'waterfall', size: [4.6, 5.4, 2.4], inWater: true, sink: 1.2 },
};
