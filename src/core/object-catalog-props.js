// Flere importerte gjenstander (CC BY 4.0): flipperspill, kofferter, pappkasser, rullestol, kantinebord, kritt-tavle, basketkurv på stolpe,
// resultattavle og ting fra en kontorpakke (vannkjøler, høyt skap, skuffeseksjon, krakk, bordtelefon og en liten kaktus). Mål etter scale og turn.
// Kontorpakken og pappkassene er delt i enkeltmodeller (stabelen i kildefila svevde: bare to av kassene er med) i modellsteget (model.json split). Se docs/models.md. Ren data.
import { ccBy } from './object-credit.js';

const OFFICE_PACK = ['Office Props Pack', 'seenoise', 'https://sketchfab.com/3d-models/office-props-pack-260ff7a37a674505903708a0dc513e7e', 'https://sketchfab.com/seenoise'];
const BOXES = ['Cardboard Boxes', 'JuanCarlos CR', 'https://sketchfab.com/3d-models/cardboard-boxes-713484d8f2284528bbd28ad41e197b24', 'https://sketchfab.com/juancarloscr'];
const SPLIT = 'taken out of the pack, scaled and optimized for real-time rendering';

export const PROP_OBJECTS = {
  pinball: {
    label: 'Pinball machine', file: 'pinball_machine', size: [0.72, 2.0, 1.36],
    ...ccBy('Pinball Machine', 'Ranguel', 'https://sketchfab.com/3d-models/pinball-machine-cc2a49ca2ad14910abce89b5a78bb09f', 'https://sketchfab.com/Ranguel',
      'glass and ball removed, simplified and optimized for real-time rendering'),
  },
  luggage: {
    label: 'Luggage', file: 'three_luggage_models', scale: 0.27, size: [1.66, 0.94, 0.61],
    ...ccBy('Luggage', 'Niels Philipsen', 'https://sketchfab.com/3d-models/luggage-9b266e1dcb7f430597a8689e5602ad7e', 'https://sketchfab.com/n.philipsen',
      'scaled, simplified and optimized for real-time rendering'),
  },
  cardbox: { label: 'Cardboard box', file: 'cardboard_box', scale: 0.6, size: [0.44, 0.44, 0.44], ...ccBy(...BOXES, SPLIT) },
  cardboxbig: { label: 'Large cardboard box', file: 'cardboard_box_big', scale: 0.6, size: [0.57, 0.59, 0.46], ...ccBy(...BOXES, SPLIT) },
  wheelchair: {
    label: 'Wheelchair', file: 'wheel_chair', scale: 0.224, size: [0.71, 0.92, 0.98],
    ...ccBy('Modern Manual Wheelchair – Realistic Hospital', 'Areebacat123', 'https://sketchfab.com/3d-models/modern-manual-wheelchair-realistic-hospital-e92f4c638edb43429b428e1bfaa84cd7', 'https://sketchfab.com/Areebacat123'),
  },
  cafeteriatable: {
    label: 'Cafeteria table', file: 'school_cafeteria_table', size: [3.67, 0.75, 1.3],
    ...ccBy('School Cafeteria Table', 'Avot', 'https://sketchfab.com/3d-models/school-cafeteria-table-e0a0be3011da4e19963467d20daeaf61', 'https://sketchfab.com/avot'),
  },
  chalkboard: {
    label: 'Chalkboard', file: 'chalk_board', scale: 0.435, size: [2.4, 1.49, 0.12], mount: 'wall', lift: 0.75,
    ...ccBy('Chalkboard', 'FrodoUndead', 'https://sketchfab.com/3d-models/chalkboard-7ca01a2834384d1a9205e2919a7acb30', 'https://sketchfab.com/FrodoUndead'),
  },
  // Gymsalen (gen/furnish-gym.js): kurven på stolpe står med ringen (3,05 m over gulvet) `rim` meter foran midten av fotavtrykket,
  // over kurven i baneoppmerkingen; resultattavla henger på veggen (sifrene lyser i kilden: model.json glow), og der blir det ikke
  // vindu (keepWall, gen/windows.js).
  hoopstand: {
    label: 'Basketball hoop (stand)', file: 'basketball_hoop', scale: 0.01807, size: [1.915, 4.05, 1.758], rim: 0.506, hoop: true, // hoop: plate, ring og stolpe for ballene (core/hoops.js)
    ...ccBy('Basketball Hoop', 'Thomas Weeden', 'https://sketchfab.com/3d-models/basketball-hoop-957fbe6ae01147a092ce778dcac9c3ae', 'https://sketchfab.com/thomasweeden',
      'scaled and optimized for real-time rendering'),
  },
  // Basketballen: en løs kule i fysikken (world/softphysics.js) som man plukker opp med E og kaster (throwable, view3d/ball-carry.js).
  basketball: {
    label: 'Basketball', file: 'basket_ball', scale: 0.1226, size: [0.24, 0.24, 0.239], loose: { mass: 0.6, com: 0.12, radius: 0.12, restitution: 0.76 }, throwable: true,
    ...ccBy('Basket Ball', 'vvesy', 'https://sketchfab.com/3d-models/basket-ball-5f9da304f5a44196804068647abae104', 'https://sketchfab.com/vvesy',
      'simplified and optimized for real-time rendering'),
  },
  scoreboard: {
    label: 'Scoreboard', file: 'school_score_board', scale: 0.12, turn: -Math.PI / 2, size: [2.324, 1.444, 0.071], mount: 'wall', lift: 2.4, keepWall: true,
    ...ccBy('School Score Board Sign', 'Fezy', 'https://sketchfab.com/3d-models/school-score-board-sign-6bda945c77254716978a2a437b9b4776', 'https://sketchfab.com/Fezy',
      'mounting hardware on the back removed, lit digits given their glow colour, simplified and optimized for real-time rendering'),
  },
  watercooler: { label: 'Water cooler', file: 'water_cooler', scale: 0.164, size: [0.33, 1.4, 0.34], ...ccBy(...OFFICE_PACK, SPLIT) },
  filecabinet: { label: 'Storage cabinet', file: 'file_cabinet', scale: 0.22, size: [0.49, 1.33, 0.68], ...ccBy(...OFFICE_PACK, SPLIT) },
  drawerunit: { label: 'Drawer unit', file: 'drawer_unit', scale: 0.22, size: [0.81, 0.67, 0.44], ...ccBy(...OFFICE_PACK, SPLIT) },
  stool: { label: 'Stool', file: 'office_stool', scale: 0.22, size: [0.55, 0.96, 0.53], ...ccBy(...OFFICE_PACK, SPLIT) },
  deskphone: { label: 'Desk phone', file: 'desk_phone', scale: 0.22, size: [0.3, 0.11, 0.3], ...ccBy(...OFFICE_PACK, SPLIT) },
  cactus: { label: 'Small cactus', file: 'desk_cactus', scale: 0.22, size: [0.1, 0.16, 0.1], ...ccBy(...OFFICE_PACK, SPLIT) },
};
