// Nivå 51 i Noclip (gen/craft-levels-a.js): engrosbutikken. Man kommer inn ved frukt og grønt, går mellom lange, fulle reoler med
// kjøl på den ene langveggen og frysedører på den andre, og ut forbi kassene. Alt er på plass, og ingen er der. Pallreolene står
// ytterst og når nesten taket. Én gang er mørk, bortsett fra et lys som blinker innerst. Ren logikk.
import { LIGHT } from '../core/level.js';
import { craftLevel, carve, put } from './craft-kit.js';
import { trimHall } from './hall-trim.js';

/** Radene (z): pallreolene og reolene med varer. Gangene mellom dem har lys; DARK er den mørke. x-målene er i ruter fra veggen i vest. */
export const MARKET = { SIZE: [66, 34], HEIGHT: 6.4, RACKS: [7, 27], SHELVES: [[11, 0], [14, 1], [20, 2], [23, 4]], AISLES: [5, 9, 12, 17, 22, 25, 29], DARK: 25, FROM: 10, TO: 36, CROSS: 23, TILLS: 40 };

export function marketHall(rand, name, opts) {
  const { SIZE: [w, h], HEIGHT, RACKS, SHELVES, AISLES, DARK, FROM, TO, CROSS, TILLS } = MARKET;
  const { level, cz, x0, x1 } = craftLevel({ theme: 'supermarket', variant: 'wholesale', w, h, height: HEIGHT, fog: 0.22, bright: 1.05, name, ...opts });
  carve(level, [x0, 3, x1, h - 4], { ceil: HEIGHT * 10, lamp: 0 });
  const add = (id, x, z, rot = 0, more = {}) => put(level, { id, x, z, rot, ...more });
  const crossing = (x, half) => Math.abs(x - (x0 + CROSS)) <= half;

  // Reolene, 2 m om gangen, med en tverrgang; varene skifter ved tverrgangen, og et kampanjetårn står i enden av hver rad.
  for (const [z, v] of SHELVES) {
    for (let x = x0 + FROM; x <= x0 + TO; x += 2) if (!crossing(x, 2)) add('marketaisle', x, z, 0, { v: x < x0 + CROSS ? v : (v + 3) % 6 });
  }
  add('promostack', x0 + FROM - 3, 11, 0, { v: 0 });
  add('promostack', x0 + FROM - 3, 23, 0, { v: 1 });
  RACKS.forEach((z, k) => {
    for (let x = x0 + FROM + 1, n = k; x <= x0 + TO; x += 3, n++) if (!crossing(x, 2)) add('palletracktall', x, z, 0, { v: n % 3 });
  });
  // Kjølen langs nordveggen og frysen langs sørveggen.
  for (let x = x0 + 2, n = 0; x <= x0 + TO; x += 2, n++) {
    add('chillerwall', x, 3, 0, { v: Math.floor(n / 6) % 3 });
    add('freezerdoors', x, h - 4, 2, { v: n % 2 });
  }
  // Inngangen: frukt og grønt, vognene og kurvene.
  for (const [k, z] of [8, 12, 22, 26].entries()) add('producestand', x0 + 3, z, 3, { v: k % 2 });
  add('cartrow', x0 + 6, 8, 0);
  add('cartrow', x0 + 6, 26, 0);
  add('basketstack', x0 + 1, 13);
  // Vogner noen har gått fra, og paller som skulle vært satt på plass.
  add('shoppingcart', x0 + CROSS, 17, 1, { yaw: 0.35 });
  add('shoppingcart', x0 + 30, 25, 3, { yaw: -0.2 });
  add('palletstack', x0 + CROSS, 5, 0, { v: 0 });
  add('palletstack', x0 + CROSS + 1, 29, 1, { v: 2 });
  add('mopbucket', x0 + 15, 9, 1);

  // Kassene: seks på rekke, med fri gang midt i.
  [6, 10, 13, 21, 24, 28].forEach((z, k) => {
    add('checkout', x0 + TILLS, z, 0, { v: k + 1 });
    add('candyrack', x0 + TILLS - 3, z, 1); // mot køen
  });
  for (const z of [7, 26]) add('cartrow', x1 - 1, z, 0);
  // Langs veggen ut: automater, benker og søppelbøtter.
  for (const z of [10, 11, 23, 24]) add('soda', x1, z, 1);
  for (const z of [5, 28]) add('mallbench', x1, z, 1);
  for (const z of [13, 21]) add('trashcan', x1, z, 1);

  // Skiltene i gangene, og de store over inngangen og kassene.
  const signs = [[12, 13, 0], [12, 9, 3], [12, 22, 2], [12, 25, 5], [28, 9, 7], [28, 25, 8], [28, 12, 4], [28, 22, 1], [4, cz, 6], [TILLS, cz, 9], [TILLS + 6, cz, 11]];
  for (const [u, z, v] of signs) add('deptsign', x0 + u, z, 1, { v });

  // Lysrørene følger gangene. Den mørke gangen har døde rør, og ett som blinker innerst.
  for (const z of AISLES) {
    for (let x = x0 + 1; x <= x1 - 1; x += 4) {
      const dark = z === DARK && x > x0 + FROM && x < x0 + TO + 2;
      level.lights[z * w + x] = dark ? (x > x0 + TO - 3 ? LIGHT.FLICKER : LIGHT.BROKEN) : LIGHT.ON;
    }
  }
  trimHall(level, [x0, 3, x1, h - 4], { from: CROSS + 5, step: 8, pilasters: false });
  return level;
}
