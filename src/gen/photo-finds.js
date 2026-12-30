// 8 feltfotografi-motiver i Noclip: tar du bilde (P / Fotomodus) på disse stedene, henges polaroidbildet
// fysisk opp på korktavlen inne i Home & Home neste gang du er i butikken. Ren logikk.
import { isCityLevel } from './city-levels.js';
import { FLIGHT } from './flight.js';

export const PHOTO_FINDS = Object.freeze([
  {
    id: 'storefront', title: 'Home & Home', subtitle: 'The small store outside the grid',
    hint: 'Take a photo at Home & Home before stepping through the storeroom wall.',
    match: ({ depth, theme }) => depth === 0 && theme === 'store',
  },
  {
    id: 'level0', title: 'The First Hall', subtitle: 'Level 1 · Damp carpet & hum',
    hint: 'Photograph the yellow corridors of Level 1.',
    match: ({ depth }) => depth === 1,
  },
  {
    id: 'metro', title: 'Line 0 to Meridian', subtitle: 'Level 3 · Empty transit',
    hint: 'Take a photo on the metro level into the city (Level 3).',
    match: ({ depth, theme }) => depth === 3 || theme === 'subway',
  },
  {
    id: 'poolrooms', title: 'Still Water', subtitle: 'Tiled Poolrooms',
    hint: 'Capture any Poolrooms level during a Noclip walk.',
    match: ({ depth, theme }) => depth > 0 && theme === 'pool',
  },
  {
    id: 'modelcity', title: 'Scale 1:200', subtitle: 'Level 38 · Miniature Meridian',
    hint: 'Photograph the scale model city on Level 38.',
    match: ({ depth }) => depth === 38,
  },
  {
    id: 'flight', title: 'Above the Concrete Sea', subtitle: 'Level 39 · Microlight crossing',
    hint: 'Snap a photo during the flight over the concrete city (Level 39).',
    match: ({ depth }) => depth === FLIGHT.DEPTH,
  },
  {
    id: 'skyline', title: 'Concrete Horizon', subtitle: 'Sector 0 Overlook',
    hint: 'Photograph any of the high concrete city overlooks (Levels 22, 40, 88, 91, 98).',
    match: ({ depth }) => depth > 3 && depth !== 38 && isCityLevel(depth),
  },
  {
    id: 'enddoor', title: 'The Door Back', subtitle: 'Level 100 · End of the trail',
    hint: 'Photograph Level 100 before stepping back into Saturday.',
    match: ({ depth }) => depth === 100,
  },
]);

/** Finner første uoppdagede (eller matchende) fotomotiv for nåværende sted i Noclip. */
export function matchPhotoFind(ctx, collected = new Set()) {
  const fresh = PHOTO_FINDS.find((f) => !collected.has(f.id) && f.match(ctx));
  return fresh ?? PHOTO_FINDS.find((f) => f.match(ctx)) ?? null;
}
