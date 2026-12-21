// Gjenstandene i flyplassterminalen (core/themes-airport.js), bygget av enkle former i world/props-airport.js. Møbleres
// etter rommets funksjon (gen/furnish-airport.js): gater, innsjekking, bagasjehall og den lange gangen.
import { ccBy } from './object-credit.js';

export const AIRPORT_OBJECTS = {
  fids: { label: 'Departure board', build: 'fids', size: [1.5, 2.29, 0.3], glow: 0.12 },
  // Avgangstavla på veggen: tre søyler med avganger malt inn (scripts/departures-art.mjs), nesten alle forsinket (gen/furnish-airport.js).
  departureboard: { label: 'Departures board', file: 'airport_departures', scale: 0.09, size: [1.634, 1.108, 0.101], mount: 'wall', lift: 1.9, ...ccBy('Airport Departure Board', 'Ellis Fossett', 'https://sketchfab.com/3d-models/airport-departure-board-82849aebd85c4c3c85b455c1e9f41037', 'https://sketchfab.com/ellisfossett504', 'departures painted on the screens, optimized for real-time rendering') },
  carousel: { label: 'Baggage carousel', build: 'carousel', size: [6, 0.75, 2.4] },
  stanchion: { label: 'Queue barrier', build: 'stanchion', size: [1, 0.95, 0.3] },
  checkin: { label: 'Check-in desk', build: 'checkin', size: [2.6, 1.43, 0.9] },
  luggagecart: { label: 'Luggage cart', build: 'luggagecart', size: [0.6, 0.96, 0.9] },
};
