// Leiren i Noclip (core/camp.js, gen/camp-site.js): sekken man tar med fra butikken, og det som pakkes ut når man slår leir – teltet,
// campinglykta, luftmadrassen (med puten innebygd) og sekken. Modeller fra Sketchfab (CC BY 4.0); puten for editoren er bygget
// (world/props-camp.js). Ren data.
import { ccBy } from './object-credit.js';

export const CAMP_OBJECTS = {
  campkit: { label: 'Backpack', file: 'backpack', scale: 0.00196, size: [0.33, 0.6, 0.474],
    ...ccBy('Backpack_02', 'denj666', 'https://sketchfab.com/3d-models/backpack-02-33bd9494e1f84ed1a2ee335ccbdb357a', 'https://sketchfab.com/denj666', 'simplified and optimized for real-time rendering') },
  tent: { label: 'Tent', file: 'tent', turn: -Math.PI / 2, size: [2.0, 1.29, 2.018],
    ...ccBy('Tent', 'Tactical_Gamer', 'https://sketchfab.com/3d-models/tent-9006af5d7af4491dbb573fdddaf8b30b', 'https://sketchfab.com/Tactical_Beard') },
  // Lykta: lyset sitter i glødenettet (glowAt). I leiren bakes det i sin egen kanal med lyktens farge (world/fire-tint.js), og lampene
  // i rommet slukkes når den er tent (core/camp.js); utenfor leiren lyser den fast.
  camplight: { label: 'Camp lantern', file: 'camp_light', size: [0.282, 0.385, 0.2], glow: 1.75, glowAt: 0.3, fire: true,
    ...ccBy('Lantern for Camping', 'Bottle', 'https://sketchfab.com/3d-models/lantern-for-camping-bdfe29f759de447f95d06495fe419adf', 'https://sketchfab.com/sodatsu83', 'glass globe removed, own label on the gas can, simplified and optimized for real-time rendering') },
  campmat: { label: 'Air mattress', file: 'inflatable_mattress', turn: Math.PI / 2, size: [0.663, 0.169, 1.898], flat: true,
    ...ccBy('Ribbed Inflatable matress', 'paulina.liskova', 'https://sketchfab.com/3d-models/ribbed-inflatable-matress-c5d2b99990e34252b7c6645ff82a5542', 'https://sketchfab.com/paulina.liskova', 'coloured, simplified and optimized for real-time rendering') },
  campillow: { label: 'Camp pillow', build: 'campillow', size: [0.5, 0.12, 0.32] },
};
