// Nivå 37 i Noclip (gen/craft-levels-a.js): ankomsthallen i tåken. Rullebånd som står, inn fra vest, tre bagasjebånd med hver sin
// skjerm, gater langs sørveggen og seterader mot rullebanen i nord. Kofferter står igjen, og ingen venter på dem. Ren logikk.
import { FINISH } from '../core/finishes.js';
import { craftLevel, carve, cityWindows, put } from './craft-kit.js';
import { trimHall } from './hall-trim.js';

/** u-mål er ruter fra veggen i vest: rullebåndene [fra, til], bagasjebåndene [u, z], og gatene langs sørveggen. */
export const ARRIVALS = { SIZE: [66, 34], HEIGHT: 7, WALK: [6, 18], BELTS: [[26, 8], [37, 8], [32, 25]], GATES: [6, 13, 20], FIRST: 11 };

export function arrivalsHall(rand, name, opts) {
  const { SIZE: [w, h], HEIGHT, WALK, BELTS, GATES, FIRST } = ARRIVALS;
  const { level, cz, x0, x1 } = craftLevel({ theme: 'airport', variant: 'fog', w, h, height: HEIGHT, fog: 0.32, bright: 1.1, name, ...opts });
  const z1 = h - 4;
  carve(level, [x0, 1, x1, z1], { ceil: HEIGHT * 10, finish: FINISH.TILES, lamp: 8 });
  cityWindows(level, 'N', x0 + 3, x1 - 3, 2);
  const add = (id, u, z, rot = 0, more = {}) => put(level, { id, x: x0 + u, z, rot, ...more });

  // To rullebånd på hver side av midtlinjen, med glass på begge sider.
  for (const s of [-1, 1]) {
    for (let u = WALK[0]; u <= WALK[1]; u += 2) {
      add('walkbelt', u, cz + s * 3, 0, { off: [0.5, 0] });
      for (const side of [-1, 1]) add('walkrail', u, cz + s * 3 + side, 0, { off: [0.5, -side * 0.33] });
    }
  }
  // Bagasjebåndene, skjermene og det som er blitt igjen.
  BELTS.forEach(([u, z], n) => {
    add('carousel', u, z);
    add('bagscreen', u + 5, z, 0, { v: n });
    add(n === 1 ? 'luggage' : 'suitcase', u - 4, z + 1, n);
  });
  for (const [id, u, z, rot] of [['suitcase', 31, 11, 1], ['luggage', 42, 21, 2], ['suitcase', 23, 21, 0], ['luggagecart', 29, 12, 1], ['luggagecart', 40, 28, 3]]) add(id, u, z, rot);
  for (let k = 0; k < 4; k++) add('luggagecart', 45 + k, 3, 0);

  // Seter mot rullebanen i nord, og gatene i sør med skranke og seter foran.
  for (let u = 5; u <= 19; u += 3) for (const z of [4, 7]) add('airportseats', u, z, 2);
  GATES.forEach((u, k) => {
    add('gatedoor', u, z1, 2, { v: FIRST + k });
    add('gatedesk', u + 3, z1 - 1, 2, { v: FIRST + k });
    for (const du of [-2, 1]) add('airportseats', u + du, z1 - 5, 0);
  });
  for (let u = 26; u <= 40; u += 7) add('gatedoor', u, z1, 2, { v: FIRST + 3 + (u - 26) / 7 });
  add('fids', 22, cz - 5, 3);
  add('fids', 22, cz + 5, 3);
  for (const z of [5, 28]) add('pottedpalm', 49, z, 1);

  // Skiltene over midtlinjen og foran bagasjebåndene (tekstene: AIR_SIGNS i world/props-terminal.js).
  for (const [u, z, v] of [[3, cz, 2], [21, cz, 1], [29, cz - 4, 1], [29, cz + 4, 8], [35, cz, 4], [45, cz, 5], [10, z1 - 8, 0]]) add('airsignhigh', u, z, 1, { v });
  trimHall(level, [x0, 1, x1, z1], { from: 8, step: 8, ducts: [11, 23] });
  return level;
}
