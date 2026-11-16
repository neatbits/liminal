// Kroppen man går i (view3d/player-body.js): modellen og krediteringen, som About-siden viser sammen med gjenstandene (src/about.js).
// Ren data.
import { ccBy } from './object-credit.js';

export const PLAYER_MODEL = {
  label: 'Your body',
  file: 'male_rigged',
  ...ccBy('Michael - LOD Man character', 'Egunoff', 'https://sketchfab.com/3d-models/michael-lod-man-character-907fbe4567d84fc383a47797a5429c78', 'https://sketchfab.com/egunoff',
    'the most detailed level only, posed in code (walking, sitting, crouching) and optimized for real-time rendering'),
};
