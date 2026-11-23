// Planløsningene i biblioteket (valgt i gen/layouts.js): store saler med hyllerader etter hverandre, med brede åpninger fra den
// ene til den neste (og av og til lesesaler og et kontor langs siden); lesesaler langs en gang; og et magasin med hyllene tett i
// tett og lavere tak. Rommene møbleres etter funksjon i gen/furnish-library.js. Ren logikk.
import { TILE } from '../core/level.js';
import { randInt } from '../core/rng.js';
import { fillRect } from './util.js';
import { frame, carve, raise, roomRow } from './floorplan.js';

export const LIBRARY = {
  HALL: [14, 24], // salenes lengde (ruter)
  OPENING: [3, 5], // de brede åpningene mellom salene
  SIDE: 7, // dybden på rommene langs siden av salene
  HEIGHT: [3.2, 3.8], // takhøyden i salene (m)
};

/** Trekker en funksjon etter vektene: [[navn, andel], …]. */
const weighted = (list) => (rand) => {
  let r = rand();
  for (const [k, p] of list) if ((r -= p) < 0) return k;
  return list.at(-1)[0];
};

const SIDE_ROOM = weighted([['reading', 0.55], ['office', 0.2], ['wc', 0.15], ['storage', 0.1]]);

/** En vegg på tvers av salene ved u, med en bred åpning midt på (som døråpningen til neste sal på bildet). */
function crossWall(ctx, f, u, v0, v1) {
  const { level, rand } = ctx;
  for (let v = v0; v <= v1; v++) { const [x, z] = f.at(u, v); fillRect(level, x, z, x, z, TILE.WALL); }
  const w = randInt(rand, LIBRARY.OPENING[0], LIBRARY.OPENING[1]);
  const mid = Math.floor((v0 + v1) / 2) + randInt(rand, -2, 2);
  for (let v = mid - Math.floor(w / 2); v < mid - Math.floor(w / 2) + w; v++) {
    if (v <= v0 || v >= v1) continue;
    const [x, z] = f.at(u, v);
    fillRect(level, x, z, x, z, TILE.FLOOR);
  }
}

/** Salene: hyllerader etter hverandre langs den lengste siden, og en rad med lesesaler og kontorer langs siden når det er plass. */
export function halls(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const side = V >= 22 ? LIBRARY.SIDE : 0;
  const v1 = V - 1 - (side ? side + 1 : 0);
  for (let u = 0; u < U;) {
    let len = randInt(rand, LIBRARY.HALL[0], LIBRARY.HALL[1]);
    if (U - (u + len) < LIBRARY.HALL[0]) len = U - u;
    const hall = carve(ctx, f.box(u, 0, u + len - 1, v1), 'stacks', { along: f.along(1) });
    raise(ctx, hall, LIBRARY.HEIGHT[0] + randInt(rand, 0, 6) / 10);
    if (u + len < U) crossWall(ctx, f, u + len, 0, v1);
    u += len + 1;
  }
  if (side) roomRow(ctx, f.box(1, V - side, U - 2, V - 1), f.across(-1), { width: [6, 10], kind: SIDE_ROOM });
}

/** Lesesalene: en gang med lesesaler på begge sider (og et kontor eller toalett innimellom). */
export function reading(ctx, rect) {
  const f = frame(rect);
  const { U, V } = f;
  const W = 3;
  const c0 = Math.floor((V - W) / 2);
  carve(ctx, f.box(0, c0, U - 1, c0 + W - 1), 'bookhall', { along: f.along(1) }); // gangen: hyller langs veggene
  const kind = weighted([['reading', 0.7], ['office', 0.15], ['wc', 0.15]]);
  if (c0 - 1 >= 5) roomRow(ctx, f.box(0, 0, U - 1, c0 - 2), f.across(1), { width: [8, 13], kind });
  if (V - (c0 + W + 1) >= 5) roomRow(ctx, f.box(0, c0 + W + 1, U - 1, V - 1), f.across(-1), { width: [8, 13], kind });
}

/** Magasinet: ett stort rom med hyllene tett i tett og lavere tak. */
export function closed(ctx, rect) {
  const { rand } = ctx;
  const room = carve(ctx, rect, 'closedstacks', { along: frame(rect).along(1) });
  raise(ctx, room, 2.6 + randInt(rand, 0, 2) / 10);
}
