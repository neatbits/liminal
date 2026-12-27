// Innredningen i supermarkedet (gen/market-kit.js, gen/furnish-biomes.js): reoler, kjøl og frys med varer, pallreoler, handlevogner
// og skilt. Bygget i world/props-market.js og props-market-more.js. glowColor: det kalde lyset fra kjølen og frysen. Ren data.
const cold = { glowAt: 1.5, glowOut: 0.6, glowColor: '#d8efff' };

export const MARKET_OBJECTS = {
  marketaisle: { label: 'Stocked aisle shelf', build: 'marketaisle', size: [1.98, 1.86, 0.98] }, // o.v: avdelingen (AISLE_GOODS)
  chillerwall: { label: 'Dairy chiller', build: 'chillerwall', size: [1.98, 2.16, 0.87], glow: 0.5, ...cold },
  freezerdoors: { label: 'Freezer cabinet', build: 'freezerdoors', size: [1.98, 2.16, 0.85], glow: 0.45, ...cold },
  producestand: { label: 'Fruit & veg stand', build: 'producestand', size: [1.84, 1.17, 0.98] },
  promostack: { label: 'Special offer stack', build: 'promostack', size: [1.12, 1.72, 1.12] }, // o.v: 0 fersken, 1 mais
  palletrack: { label: 'Pallet rack', build: 'palletrack', size: [2.9, 3.8, 1.1] },
  palletracktall: { label: 'Tall pallet rack', build: 'palletracktall', size: [2.9, 5.1, 1.1] },
  palletstack: { label: 'Pallet of boxes', build: 'palletstack', size: [1.15, 1.19, 0.97] },
  shoppingcart: { label: 'Shopping trolley', build: 'shoppingcart', size: [0.57, 1.02, 0.95] },
  cartrow: { label: 'Row of trolleys', build: 'cartrow', size: [0.57, 1.02, 2.15] },
  deptsign: { label: 'Department sign', build: 'deptsign', size: [2.46, 2.36, 0.11], mount: 'ceiling' }, // o.v: DEPARTMENTS; høye saler
};
