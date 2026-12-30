// Saved finish values. 0/1 retain their original theme/tiles meaning.
export const FINISH = Object.freeze({ THEME: 0, TILES: 1, RETAIL: 2, ELECTRONICS: 3, ARCADE: 4, CAFE: 5, COURT: 6, LAWN: 7, PERFUME: 8, TOYS: 9, MENSWEAR: 10, SWEETS: 11, RECORDS: 12, JEWELRY: 13, ASPHALT: 14 });
export const FINISHES = [
  { value: FINISH.THEME, label: 'Theme default' },
  { value: FINISH.TILES, label: 'Tiles', plan: '#cdd2d6' },
  { value: FINISH.RETAIL, label: 'Department store', style: 0, plan: '#cbb6a2' },
  { value: FINISH.ELECTRONICS, label: 'Electronics', style: 1, plan: '#74899a' },
  { value: FINISH.ARCADE, label: 'Arcade', style: 2, plan: '#694294' },
  { value: FINISH.CAFE, label: 'Café', style: 3, plan: '#bd937c' },
  // Idrettsgulv (gymsalen, gen/furnish-institutions.js): bare gulvet, lyst lønnetre (textures/court.js); veggene er temaets.
  { value: FINISH.COURT, label: 'Sports floor', plan: '#d8ab70', floor: { tex: 'courtFloor', size: [2.4, 2.4], gloss: { amount: 0.1, grid: 1 } }, step: 'tile' },
  // Gress (plantebedene i glassgården, gen/atrium.js, og plenen rundt Home & Home): bare gulvet, landskapets gress.
  { value: FINISH.LAWN, label: 'Grass', plan: '#7fa35c', floor: { tex: 'meadowGrass', size: [2.5, 2.5] }, step: 'carpet' },
  { value: FINISH.PERFUME, label: 'Perfumery', style: 4, plan: '#dd93a8' },
  { value: FINISH.TOYS, label: 'Toy shop', style: 5, plan: '#e3b445' },
  { value: FINISH.MENSWEAR, label: 'Menswear', style: 6, plan: '#4c6b57' },
  { value: FINISH.SWEETS, label: 'Sweet shop', style: 7, plan: '#9ad3bf' },
  { value: FINISH.RECORDS, label: 'Record shop', style: 8, plan: '#d89b44' },
  { value: FINISH.JEWELRY, label: 'Jewellery & watches', style: 9, plan: '#2c416b' },
  // Utendørs asfalt (parkeringsplassen rundt møbelbutikken Home & Home): bare gulvet.
  { value: FINISH.ASPHALT, label: 'Asphalt', plan: '#5a5c60', floor: { tex: 'asphalt', size: [3, 3] }, step: 'tile' },
];
export const clampFinish = value => FINISHES[Number(value)]?.value ?? FINISH.THEME;
export const isShopFinish = value => value === FINISH.TILES || FINISHES[value]?.style !== undefined;
