// Varianter for hotell, parkeringshus, flyplass, kjeller og sykehus (spres inn i VARIANTS i gen/variants.js), så gjentatte besøk i
// disse temaene i Noclip og utforskingen får egen farge, lysstemning, tåke og tittelkort – på samme måte som kjøpesenteret og skolen.
// Ren data.
export const MORE_VARIANTS = {
  hotel: [
    { id: 'classic', weight: 3, looks: ['Burgundy', 'Ochre'] },
    { id: 'grand', name: 'The Grand Lobby', weight: 2, looks: ['Emerald', 'Burgundy'], height: [3.6, 4.4], bright: [1.1, 1.25], fog: [0.55, 0.8], open: 0.7 },
    { id: 'late', name: 'After Checkout', weight: 2, looks: ['Navy', 'Plum'], sky: 'dusk', bright: [0.58, 0.72], fog: [1.15, 1.45], tint: ['warm', null],
      lights: { broken: 0.14, flicker: 0.08 }, density: 0.75 },
    { id: 'amber', name: 'The Amber Wing', weight: 2, looks: ['Ochre', 'Burgundy'], height: [2.45, 2.75], bright: [0.78, 0.92], fog: [1.25, 1.55], tint: ['warm'] },
    { id: 'empty', name: 'Off-Season', weight: 2, looks: ['Emerald', 'Navy'], sky: 'overcast', bright: [0.88, 1.02], fog: [1.05, 1.3], tint: ['cold', null],
      lights: { thin: 0.25 }, density: 0.45 },
    { id: 'night', name: 'The Night Corridor', weight: 1, looks: ['Plum', 'Navy'], sky: 'night', bright: [0.46, 0.6], fog: [1.2, 1.5], tint: ['cold', 'lilac'],
      lights: { thin: 0.3, broken: 0.18, flicker: 0.12 }, density: 0.65 },
    { id: 'quiet', name: 'The Quiet Floor', weight: 1, looks: ['Burgundy', 'Emerald'], bright: [0.95, 1.1], fog: [0.75, 1], density: 0.35 },
  ],
  garage: [
    { id: 'classic', weight: 3, looks: ['Green', 'Yellow'] },
    { id: 'sodium', name: 'Sodium Deck', weight: 2, looks: ['Yellow', 'Red'], height: [2.5, 2.75], bright: [0.8, 0.95], fog: [1.2, 1.45], tint: ['warm'] },
    { id: 'wet', name: 'The Wet Deck', weight: 2, looks: ['Blue', 'Green'], bright: [0.74, 0.88], fog: [1.3, 1.6], tint: ['cold', 'teal'],
      lights: { thin: 0.15 } },
    { id: 'sublevel', name: 'Sub-Level B3', weight: 1, looks: ['Red', 'Blue'], height: [2.35, 2.6], bright: [0.54, 0.68], fog: [1.35, 1.65], tint: [null, 'green'],
      lights: { broken: 0.2, flicker: 0.12 }, density: 0.65 },
  ],
  airport: [
    { id: 'classic', weight: 3 },
    { id: 'fog', name: 'Grounded', weight: 2, sky: 'overcast', bright: [0.85, 0.98], fog: [1.55, 1.95], tint: ['cold', null] },
    { id: 'redeye', name: 'The Red-Eye', weight: 2, sky: 'night', bright: [0.5, 0.64], fog: [1.1, 1.4], tint: ['cold', 'warm'],
      lights: { thin: 0.3 }, density: 0.6 },
    { id: 'gate0', name: 'Terminal Zero', weight: 1, sky: 'dusk', bright: [0.8, 0.94], fog: [1.15, 1.4], tint: [null, 'teal'],
      lights: { flicker: 0.08 }, open: 0.5 },
    { id: 'dawn', name: 'First Flight', weight: 2, sky: 'golden', bright: [1.15, 1.3], fog: [0.5, 0.72], tint: ['warm', null], density: 0.55 },
  ],
  basement: [
    { id: 'classic', weight: 3 },
    { id: 'boiler', name: 'The Boiler Wing', weight: 2, bright: [0.72, 0.86], fog: [1.35, 1.7], tint: ['warm'],
      lights: { flicker: 0.12 } },
    { id: 'cold', name: 'Cold Storage', weight: 2, bright: [0.88, 1.02], fog: [0.75, 0.95], tint: ['cold'], density: 0.55 },
    { id: 'low', name: 'The Low Cellar', weight: 1, noclip: false, // 88 i Noclip er gangbroen i byen nå (gen/city-levels.js)
      height: [2.2, 2.4], bright: [0.56, 0.7], fog: [1.3, 1.6],
      lights: { broken: 0.18, flicker: 0.1 } },
    { id: 'service', name: 'Service Tunnel', weight: 1, noclip: false, // 98: kontoret på toppen (gen/city-levels.js)
      bright: [0.48, 0.62], fog: [1.35, 1.65], tint: ['green', 'cold'],
      lights: { thin: 0.25, broken: 0.22, flicker: 0.14 }, density: 0.6 },
  ],
  ward: [
    { id: 'classic', weight: 3, looks: ['Mint', 'Cream'], density: 1.25 },
    { id: 'sterile', name: 'The Bright Ward', weight: 2, looks: ['Blue', 'Cream'], bright: [1.15, 1.3], fog: [0.55, 0.75], tint: ['cold', null] },
    { id: 'old', name: 'The Closed Wing', weight: 2, noclip: false, /* 66 i Noclip er pakkehallen (gen/overlook-scenes-b.js) */ looks: ['Rose', 'Mint'], bright: [0.68, 0.82], fog: [1.25, 1.55], tint: ['warm', 'green'],
      lights: { broken: 0.12, flicker: 0.1 } },
    { id: 'night', name: 'Night Rounds', weight: 1, looks: ['Blue', 'Mint'], sky: 'night', bright: [0.48, 0.62], fog: [1.2, 1.5], tint: ['cold'],
      lights: { thin: 0.32, broken: 0.18, flicker: 0.12 }, density: 0.75 },
  ],
  subway: [
    { id: 'classic', weight: 3 },
    { id: 'lasttrain', name: 'The Last Train', weight: 2, bright: [0.62, 0.76], fog: [1.25, 1.55], tint: ['green', 'cold'],
      lights: { broken: 0.14, flicker: 0.12 } },
    { id: 'transfer', name: 'Deep Transfer', weight: 2, bright: [0.82, 0.96], fog: [1.15, 1.4], tint: ['teal', null], density: 0.8 },
  ],
  arcade: [
    { id: 'classic', weight: 3 },
    { id: 'afterhours', name: 'Last Credit', weight: 2, bright: [0.62, 0.78], fog: [1.2, 1.5], tint: ['lilac', 'cold'],
      lights: { thin: 0.3, flicker: 0.1 } },
    { id: 'retro', name: 'High Score', weight: 2, bright: [0.95, 1.12], fog: [0.8, 1.05], tint: ['warm', 'lilac'] },
  ],
  supermarket: [
    { id: 'classic', weight: 3, noclip: false }, // 3 i Noclip er T-banen inn til byen nå (gen/city-metro.js)
    { id: 'nightstock', name: 'Night Restock', weight: 2, bright: [0.68, 0.84], fog: [1.15, 1.45], tint: ['cold', null],
      lights: { thin: 0.25, broken: 0.1 } },
    { id: 'wholesale', name: 'Wholesale', weight: 2, height: [4.8, 5.6], bright: [1.08, 1.22], fog: [0.65, 0.9], open: 0.7 },
  ],
};
