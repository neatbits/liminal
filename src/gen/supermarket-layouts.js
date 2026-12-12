// Planløsningene i supermarkedet (valgt i gen/layouts.js): lange midtganger med kasseområde foran og bakrom,
// lagerbutikk med høyt tak og søylerutenett, og deling mellom butikk og halvmørkt baklager. Møbleres i gen/furnish-biomes.js.
import { TILE } from '../core/level.js';
import { randInt } from '../core/rng.js';
import { fillRect } from './util.js';
import { frame, carve, raise, door, roomRow } from './floorplan.js';

/** Dagligvarebutikk: bred kasselinje foran, stor åpen salgsflate for reolganger, og bakrom/kontor/WC bakerst. */
export function aisles(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const back = V >= 22 ? 6 : 0;
  const front = V >= 18 ? 6 : 0;
  const v0 = front;
  const v1 = V - 1 - (back ? back + 1 : 0);
  const ceiling = 3.8 + randInt(rand, 0, 6) / 10;
  if (front) {
    const zone = carve(ctx, f.box(0, 0, U - 1, front - 1), 'checkout', { along: f.along(1), front: f.across(1) });
    raise(ctx, zone, ceiling);
  }
  const sales = carve(ctx, f.box(0, v0, U - 1, v1), 'marketfloor', { along: f.along(1) });
  raise(ctx, sales, ceiling);
  if (back) {
    const kinds = ['marketstock', 'marketstock', 'office', 'wc'];
    roomRow(ctx, f.box(1, V - back, U - 2, V - 1), f.across(-1), { width: [7, 11], kind: (r) => kinds[Math.floor(r() * kinds.length)] });
  }
}

/** Lagerbutikk / engroshall: høyt tak (5,2–6 m), søyler i fast rutenett og brede lagerganger. */
export function warehouse(ctx, rect) {
  const { level, rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const hall = carve(ctx, rect, 'warehousebay', { along: f.along(1) });
  raise(ctx, hall, 5.2 + randInt(rand, 0, 8) / 10);
  for (let u = 5; u < U - 4; u += 8) {
    for (let v = 4; v < V - 3; v += 7) {
      const [x, z] = f.at(u, v);
      fillRect(level, x, z, x, z, TILE.PILLAR);
    }
  }
}

/** Butikk og baklager: lys salgsflate i ene halvdelen, skillevegg med doble åpninger og mørkere varemottak/lager i den andre. */
export function backofhouse(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const cut = Math.floor(U * 0.56);
  const front = carve(ctx, f.box(0, 0, cut - 1, V - 1), 'marketfloor', { along: f.along(1) });
  raise(ctx, front, 3.8);
  const stock = carve(ctx, f.box(cut + 1, 0, U - 1, V - 1), 'marketstock', { along: f.along(1) });
  raise(ctx, stock, 3.2);
  // To dører gjennom skilleveggen mellom butikken og lageret.
  for (const v of [Math.max(2, Math.floor(V / 3)), Math.min(V - 3, Math.floor((2 * V) / 3))]) {
    door(ctx, ...f.at(cut, v));
  }
}
