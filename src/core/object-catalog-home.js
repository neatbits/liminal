// Ting fra et hjem (CC BY 4.0, «Trailer Park Props» delt i enkeltmodeller i modellsteget, model.json split): kjøkkenet,
// stua og bakgården. Husene i landskapet, kjelleren, hotellets personalrom og Noclip. Pakker med andres varemerker
// (frokostblanding, kaffe, salt, brødristeren) er ikke tatt med. Mål etter scale og turn, med forsiden mot +z. Ren data.
import { ccBy } from './object-credit.js';

const PARK = ['Trailer Park Props', 'Elbolillo', 'https://sketchfab.com/3d-models/trailer-park-props-009a2ada8f874aa2bb643a60f2fbcae4', 'https://sketchfab.com/Elbolilloduro',
  'taken out of the pack, scaled and optimized for real-time rendering'];
const park = (label, file, scale, size, extra = {}) => ({ label, file, ...(scale === 1 ? {} : { scale }), size, ...extra, ...ccBy(...PARK) });

export const HOME_OBJECTS = {
  fusebox: park('Fuse box', 'fuse_box', 1, [0.431, 0.787, 0.283], { mount: 'wall', lift: 1.1 }),
  alarmclock: { ...park('Alarm clock', 'alarm_clock', 0.5, [0.107, 0.146, 0.057]), live: { cover: true, radius: 0.36, cy: 0.42 } },
  kettle: park('Kettle', 'kettle', 0.6, [0.197, 0.196, 0.214]),
  // Komfyren, kjøleskapet og stolene vender mot ±x i kildefilen.
  stove: park('Stove', 'stove', 0.75, [0.461, 0.902, 0.507], { turn: Math.PI / 2, surface: 0.902 }),
  fridge: park('Fridge', 'fridge', 0.85, [0.703, 1.799, 0.621], { turn: Math.PI / 2 }),
  trashcan: park('Trash can', 'trash_can', 0.85, [0.696, 0.869, 0.716]),
  garbagebag: park('Garbage bag', 'garbage_bag', 0.8, [0.601, 0.644, 0.733]),
  clothesline: park('Clothesline', 'clothesline', 1, [2.304, 1.992, 0.045]),
  vase: park('Vase', 'vase', 1, [0.263, 0.414, 0.256]),
  figurine: park('Figurine', 'figurine', 1, [0.246, 0.181, 0.102]),
  plaidarmchair: park('Plaid armchair', 'plaid_armchair', 0.9, [0.875, 0.997, 0.664], { turn: Math.PI / 2 }),
  foldingchair: park('Folding chair', 'folding_chair', 0.75, [0.419, 0.904, 0.411], { turn: Math.PI / 2 }),
  homelamp: park('Lamp', 'home_lamp', 0.75, [0.4, 0.582, 0.389]),
};
