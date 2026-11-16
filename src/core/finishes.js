// Saved finish values. 0/1 retain their original theme/tiles meaning.
export const FINISH = Object.freeze({ THEME: 0, TILES: 1, RETAIL: 2, ELECTRONICS: 3, ARCADE: 4, CAFE: 5, COURT: 6, LAWN: 7 });
export const FINISHES = [
  { value: FINISH.THEME, label: 'Theme default' },
  { value: FINISH.TILES, label: 'Tiles', plan: '#cdd2d6' },
  { value: FINISH.RETAIL, label: 'Department store', style: 0, plan: '#cbb6a2' },
  { value: FINISH.ELECTRONICS, label: 'Electronics', style: 1, plan: '#74899a' },
  { value: FINISH.ARCADE, label: 'Arcade', style: 2, plan: '#694294' },
  { value: FINISH.CAFE, label: 'Café', style: 3, plan: '#bd937c' },
  // Idrettsgulv (gymsalen, gen/furnish-institutions.js): bare gulvet, lyst lønnetre (textures/court.js); veggene er temaets.
  { value: FINISH.COURT, label: 'Sports floor', plan: '#d8ab70', floor: { tex: 'courtFloor', size: [2.4, 2.4], gloss: { amount: 0.1, grid: 1 } }, step: 'tile' },
  // Gress (plantebedene i glassgården, gen/atrium.js): bare gulvet, landskapets gress (textures/meadow.js), uten de enkelte stråene.
  { value: FINISH.LAWN, label: 'Grass', plan: '#7fa35c', floor: { tex: 'meadowGrass', size: [2.5, 2.5] }, step: 'carpet' },
];
export const clampFinish = value => FINISHES[Number(value)]?.value ?? FINISH.THEME;
export const isShopFinish = value => value >= FINISH.TILES && value <= FINISH.CAFE;
