// Modeller som brukes andre steder enn som gjenstander i katalogen (core/objects.js): bjørnen som går forbi i utsikten i Pool Day
// (world/alpine-bear.js). About-siden viser krediteringen sammen med gjenstandene (src/about.js). Ren data.
import { ccBy } from './object-credit.js';

export const BEAR_MODEL = {
  label: 'Bear in the view at Pool Day',
  file: 'bear_animated_walk',
  ...ccBy('Bear Walk', 'LostBoyz2078', 'https://sketchfab.com/3d-models/bear-walk-ac9dd35ccb8b4b71804e2c30715d93db', 'https://sketchfab.com/LostModels2025',
    'drawn from the side into a small picture in the view, and optimized for real-time rendering'),
};
