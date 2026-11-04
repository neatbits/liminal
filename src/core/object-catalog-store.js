// Bilene og det klassiske møbelsettet (CC BY 4.0). Bilene står parkert utenfor butikken i Noclip (world/parked-cars.js) og
// kan settes i parkeringshus; settet står i butikkens utstillinger, i hotellets lobby og i stuene. Mål etter scale og turn.
import { ccBy } from './object-credit.js';

export const STORE_OBJECTS = {
  sedan: {
    label: 'Car',
    file: 'car_1',
    scale: 0.0078, // kildefilen er i centimeter og 6 m lang
    size: [2.044, 1.393, 4.686],
    ...ccBy('Dirty car', '3D Error 404', 'https://sketchfab.com/3d-models/dirty-car-da77a8c75ddd4d7a8391912ba35735b8', 'https://sketchfab.com/3DError404'),
  },
  smallcar: {
    label: 'Small car',
    file: 'car_2',
    scale: 0.68,
    size: [1.756, 1.198, 3.973],
    ...ccBy('Small price car', 'Oliv1e', 'https://sketchfab.com/3d-models/small-price-car-67c84e4d30ae42fda22c0a0c7526df26', 'https://sketchfab.com/Oliv1e',
      'seats and steering wheel removed, scaled and optimized for real-time rendering'),
  },
  classicsofa: {
    label: 'Classic sofa',
    file: 'classic_sofa',
    scale: 0.01,
    size: [1.929, 0.968, 0.942],
    ...ccBy('Sofa - Classic furniture set.', 'chris_models', 'https://sketchfab.com/3d-models/sofa-classic-furniture-set-dfbfbf514a3943939b2ffad7c4571099', 'https://sketchfab.com/chris_models'),
  },
  classicarmchair: {
    label: 'Classic armchair',
    file: 'classic_armchair',
    scale: 0.01,
    turn: Math.PI / 2, // setet vender mot −x i kildefilen
    size: [0.808, 0.946, 0.932],
    ...ccBy('Sofa - Classic furniture set.', 'chris_models', 'https://sketchfab.com/3d-models/sofa-classic-furniture-set-dfbfbf514a3943939b2ffad7c4571099', 'https://sketchfab.com/chris_models'),
  },
  classictable: {
    label: 'Coffee table',
    file: 'classic_table',
    scale: 0.01,
    size: [1.266, 0.489, 0.689],
    surface: 0.489,
    ...ccBy('Sofa - Classic furniture set.', 'chris_models', 'https://sketchfab.com/3d-models/sofa-classic-furniture-set-dfbfbf514a3943939b2ffad7c4571099', 'https://sketchfab.com/chris_models'),
  },
};
