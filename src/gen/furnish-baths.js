// Badehusets rom (gen/pool-halls.js bathhouse), møblert etter funksjonen (gen/furnish-rooms.js): dusjene langs veggene og en benk
// å legge håndkleet på. Garderobene bruker skolens (gen/furnish-institutions.js changing); boblebadene og badstuene er bygget
// av planløsningen selv. Ren logikk.
import { edges, alongWalls } from './room-tools.js';

const MAX_SHOWERS = 8;

function showers(level, rand, r) {
  const spots = edges(level, r, r.fronts);
  const n = Math.min(MAX_SHOWERS, Math.max(2, Math.floor(spots.length / 2)));
  alongWalls(level, rand, spots, [...Array(n).fill('shower'), 'indoorbench']);
}

export const BATH_ROOMS = { showers };
