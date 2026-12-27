// To håndbygde brev-scener i Noclip nær slutten (gen/noclip-scenes.js), hver med sin sperreting (gateSpot: gen/gate-items.js):
// – nivå 89, ikke ennå (brev 89: «I didn't open it. Not yet.»): en sykehusavdeling om natten, med salene, vaktrommet og en lang,
//   mørk sidegang som ender i én grå dør under én lampe – den samme som døren på nivå 100. Den går ikke opp: «Not yet.»
// – nivå 99, lampene (brev 99: «If the store is empty, wait by the lamps.»): lageret bak et supermarked om natten, pallreoler
//   til taket, og langs midtgangen lamper på nattbord, alle tent, som viser veien ut. Ved utgangen en disk med en klokke å ringe på.
// Ren logikk.
import { TILE, LIGHT } from '../core/level.js';
import { fillRect } from './util.js';
import { hall, lightGrid, put, fit, door, lamp } from './scene-kit.js';
import { bedside } from './furnish-ward.js';

export const NOT_YET = { SIZE: [64, 32], HEIGHT: 2.8, HALL: [14, 16], BRANCH: [29, 31], END: 3, BRIGHT: 0.85 };

/** 89: avdelingen, sidegangen og den grå døren. */
export function notYetLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, HALL: [hz0, hz1], BRANCH: [bx0, bx1], END, BRIGHT } = NOT_YET;
  const { level, x0, x1, z0, z1 } = hall('ward', SIZE, HEIGHT, name, margin);
  const [cx0, cx1] = [x0 + 4, x1 - 4];
  fillRect(level, cx0, z0, cx1, z1, TILE.WALL);
  fillRect(level, cx0, hz0, cx1, hz1, TILE.FLOOR); // gangen tvers gjennom
  // Sidegangen mot nord, mørk hele veien, med døren innerst under én lampe.
  fillRect(level, bx0, END, bx1, hz0 - 1, TILE.FLOOR);
  const bx = Math.floor((bx0 + bx1) / 2);
  put(level, 'walldoor', bx, END, 0, { gateSpot: true });
  lamp(level, bx, END + 1);
  // Vaktrommet: en åpen nisje mot gangen med skranken, en datavogn og en rullestol.
  fillRect(level, cx0 + 2, hz0 - 3, cx0 + 12, hz0 - 1, TILE.FLOOR);
  put(level, 'receptiondesk', cx0 + 7, hz0 - 2, 0);
  put(level, 'computercart', cx0 + 3, hz0 - 3, 0);
  put(level, 'wheelchair', cx0 + 11, hz0 - 3, 0);
  lamp(level, cx0 + 7, hz0 - 3);
  // Salene i sør: oppredde senger langs begge langveggene, og ett lys midt i hver.
  const wards = [[cx0 + 1, cx0 + 15], [cx0 + 21, cx1 - 1]];
  for (const [wx0, wx1] of wards) {
    const [wz0, wz1] = [hz1 + 2, z1 - 1];
    fillRect(level, wx0, wz0, wx1, wz1, TILE.FLOOR);
    const dx = Math.floor((wx0 + wx1) / 2);
    door(level, dx, hz1 + 1);
    for (let x = wx0 + 1; x <= wx1 - 1; x += 3) {
      const k = (x - wx0 - 1) / 3;
      if (Math.abs(x - dx) > 1) {
        put(level, 'hospitalbed', x, wz0, 0);
        bedside(level, x, wz0, 0, { number: k + 1, curtain: x + 1 < wx1 && Math.abs(x + 1.5 - dx) > 1 ? k % 2 : null });
      }
      put(level, 'hospitalbed', x, wz1, 2);
      bedside(level, x, wz1, 2, { number: k + 6, curtain: x + 1 < wx1 ? (k + 1) % 2 : null, drip: k === 2 });
    }
    lamp(level, dx, Math.floor((wz0 + wz1) / 2));
  }
  // Båren som står igjen i gangen, og lysene der: glisne, ett som blinker.
  put(level, 'gurney', cx0 + 30, hz0, 1);
  for (let x = cx0 + 2, n = 0; x <= cx1; x += 6, n++) lamp(level, x, hz0 + 1, n === 3 ? LIGHT.FLICKER : LIGHT.ON);
  lightGrid(level, [x0, z0, cx0 - 1, z1], [4, 6], [1, 2]);
  lightGrid(level, [cx1 + 1, z0, x1, z1], [4, 6], [1, 2]);
  level.bright = BRIGHT;
  return level;
}

export const LAMPS = { SIZE: [66, 34], HEIGHT: 4.2, AISLE: [13, 19], RACKS: [4, 9, 23, 28], STEP: 3, BRIGHT: 0.7 };

/** 99: lageret, reolene, lampene langs midtgangen og disken med klokka ved utgangen. */
export function lampsLevel(rand, name, { margin = 8 } = {}) {
  const { SIZE, HEIGHT, AISLE: [az0, az1], RACKS, STEP, BRIGHT } = LAMPS;
  const { level, x0, x1, z0, z1 } = hall('supermarket', SIZE, HEIGHT, name, margin);
  const [cx0, cx1] = [x0 + 4, x1 - 4];
  // Pallreolene, fire rader med en tverrgang midt på, og paller og esker på gulvet i gangene mellom.
  for (const z of RACKS) {
    for (let x = cx0 + 1, n = z; x <= cx1 - 1; x += 3, n++) {
      if (Math.abs(x - level.w / 2) < 2) continue;
      fit(level, 'palletrack', x, z, 0, { v: n % 3 });
    }
  }
  for (let x = cx0 + 2, n = 0; x <= cx1 - 2; x += 7, n++) {
    fit(level, 'palletstack', x, RACKS[0] + 3, 0, { v: n % 3 });
    fit(level, 'palletstack', x + 3, RACKS[2] + 3, 0, { v: (n + 1) % 3 });
    fit(level, 'cardboxbig', x + 2, RACKS[1] + 2, x % 4);
  }
  fit(level, 'cartrow', cx0 + 4, RACKS[2] - 2, 1);
  // Frysedørene innerst i sør lyser svakt bak reolene, som om noen glemte dem på.
  for (let x = cx0 + 13; x <= cx0 + 25; x += 2) fit(level, 'freezerdoors', x, z1, 2, { v: x % 4 ? 0 : 1 });
  // Lampene: nattbord langs begge sider av midtgangen, en tent lampe på hvert.
  for (let x = cx0 + 1; x <= cx1 - 3; x += STEP) {
    for (const [z, rot] of [[az0, 0], [az1, 2]]) {
      put(level, 'nightstand', x, z, rot);
      put(level, 'tablelamplit', x, z, rot);
    }
  }
  // Disken ved utgangen, med klokka: «ring for service».
  put(level, 'counter', cx1, az0, 0);
  put(level, 'deskbell', cx1, az0, 0, { gateSpot: true });
  // Taklysene bare over lampene (lyset de gir), ellers mørkt.
  for (let x = cx0 + 1; x <= cx1; x += 6) {
    lamp(level, x, az0 + 1);
    lamp(level, x + 3, az1 - 1);
  }
  lamp(level, cx1, az0 + 1);
  lightGrid(level, [x0, z0, cx0 - 1, z1], [4, 8], [1, 3]);
  lightGrid(level, [cx1 + 1, z0, x1, z1], [4, 6], [1, 2]);
  level.bright = BRIGHT;
  return level;
}
