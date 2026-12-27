// Gjenstandene til museet i Noclip 83 (gen/museum.js), hotellene (gen/hotel-dress.js) og kinosalen (gen/cinema.js).
// Bygget i world/props-museum.js og world/props-hotel.js. Ren data. keepFront: «Make it wrong» snur den aldri (gen/wrong.js).

export const MUSEUM_OBJECTS = {
  museumplinth: { label: 'Museum plinth', build: 'museumplinth', size: [0.9, 1.55, 0.9] }, // o.v: tom, tomt glass, bare føttene igjen
  museumpanel: { label: 'Picture wall', build: 'museumpanel', size: [3.6, 2.9, 0.5] }, // o.v: merkene etter bildene
  lettercase: { label: 'Lit display case', build: 'lettercase', size: [0.9, 1.75, 0.9], glow: 1.5, glowAt: 1.95, glowColor: '#ffe2b0', keepFront: true },
  whalebones: { label: 'Whale skeleton', build: 'whalebones', size: [11.4, 3.6, 2.6], mount: 'ceiling', keepFront: true },
  // Hotellet
  hotelsconce: { label: 'Shaded wall lamp', build: 'hotelsconce', size: [0.3, 0.44, 0.24], mount: 'wall', lift: 1.55, glow: 0.42, glowAt: 0.3, glowColor: '#ffc98c' },
  keyrack: { label: 'Hotel key rack', build: 'keyrack', size: [2.2, 1.2, 0.16], mount: 'wall', lift: 1.1 },
  // Kinosalen
  steplight: { label: 'Aisle light', build: 'steplight', size: [0.3, 0.1, 0.12] },
};
