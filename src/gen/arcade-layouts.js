// Planløsningene i arkadehallen (valgt i gen/layouts.js): stor hovedhall med neonstriper og maskinrader,
// bås-/loungehall med skillevegger og sittegrupper, og mørkt bakrom med tette rom i svartlys/LED. Møbleres i gen/furnish-biomes.js.
import { TILE } from '../core/level.js';
import { randInt } from '../core/rng.js';
import { paintLeds } from '../core/leds.js';
import { fillRect } from './util.js';
import { frame, carve, raise, door } from './floorplan.js';

const NEON = [1, 2, 5, 4, 3]; // rosa, turkis, lilla, blå, varm gul

/** Maler fargede LED-striper på veggene rundt rektangelet r (kjøres i ctx.after, når veggene er ferdige). */
function rimLeds(ctx, r, color, every = 2) {
  ctx.after.push(() => {
    const { level } = ctx;
    const cells = [];
    for (let x = r.x0; x <= r.x1; x += every) {
      if (r.z0 > 0) cells.push((r.z0 - 1) * level.w + x);
      if (r.z1 < level.h - 1) cells.push((r.z1 + 1) * level.w + x);
    }
    for (let z = r.z0; z <= r.z1; z += every) {
      if (r.x0 > 0) cells.push(z * level.w + r.x0 - 1);
      if (r.x1 < level.w - 1) cells.push(z * level.w + r.x1 + 1);
    }
    paintLeds(level, cells, color);
  });
}

/** Hovedhallen: stort åpent arkadegulv med maskinøyer, snackhjørne langs den ene kanten og neon langs veggene. */
export function arcadeFloor(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const snack = V >= 18 ? 6 : 0;
  const mainV = V - (snack ? snack + 1 : 0);
  const main = carve(ctx, f.box(0, 0, U - 1, mainV - 1), 'arcadefloor', { along: f.along(1) });
  raise(ctx, main, 3.2 + randInt(rand, 0, 5) / 10);
  rimLeds(ctx, main, NEON[Math.floor(rand() * NEON.length)], 2);
  if (snack) {
    const wall = mainV;
    const bay = carve(ctx, f.box(0, mainV + 1, U - 1, V - 1), 'snackbay', { along: f.along(1), front: f.across(-1) });
    raise(ctx, bay, 2.9);
    rimLeds(ctx, bay, NEON[(Math.floor(rand() * 3) + 1) % NEON.length], 3);
    // To brede åpninger mellom hovedhallen og snack-/premieområdet.
    for (const u of [Math.floor(U / 3), Math.floor((2 * U) / 3)]) {
      carve(ctx, f.box(Math.max(1, u - 2), wall, Math.min(U - 2, u + 2), wall));
    }
  }
}

/** Båser og lounge: parallelle arkade-nisjer langs den ene siden og sitte-/premiesone langs den andre. */
export function lanes(ctx, rect) {
  const { level, rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const mid = Math.floor(V / 2);
  const game = carve(ctx, f.box(0, 0, U - 1, mid - 1), 'arcadefloor', { along: f.along(1) });
  const lounge = carve(ctx, f.box(0, mid, U - 1, V - 1), 'arcadelounge', { along: f.along(1) });
  raise(ctx, rect, 3.4);
  // Korte skillevegger inn fra ytterveggen som lager opplyste maskinbåser.
  const depth = Math.max(3, Math.min(5, mid - 3));
  for (let u = 6; u < U - 5; u += 7) {
    const fin = f.box(u, 0, u, depth - 1);
    for (let z = fin.z0; z <= fin.z1; z++) for (let x = fin.x0; x <= fin.x1; x++) fillRect(level, x, z, x, z, TILE.WALL);
    const color = NEON[(u + Math.floor(rand() * NEON.length)) % NEON.length];
    ctx.after.push(() => {
      const cells = [];
      for (let z = fin.z0; z <= fin.z1; z++) for (let x = fin.x0; x <= fin.x1; x++) cells.push(z * level.w + x);
      paintLeds(level, cells, color);
    });
  }
  rimLeds(ctx, game, NEON[0], 2);
  rimLeds(ctx, lounge, NEON[1], 3);
}

/** Mørk neon-arkade: sammenhengende rom i lavere takhøyde med sterke LED-striper og få taklamper. */
export function backroom(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const cols = Math.max(2, Math.floor(U / 14));
  const rows = Math.max(1, Math.floor(V / 14));
  const cw = Math.floor((U + 1) / cols);
  const ch = Math.floor((V + 1) / rows);
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const [u0, v0] = [c * cw, r * ch];
      const [u1, v1] = [c === cols - 1 ? U - 1 : (c + 1) * cw - 2, r === rows - 1 ? V - 1 : (r + 1) * ch - 2];
      const kind = (c + r) % 3 === 2 ? 'arcadelounge' : 'arcadefloor';
      const room = carve(ctx, f.box(u0, v0, u1, v1), kind, { along: f.along(1) });
      raise(ctx, room, 2.8);
      rimLeds(ctx, room, NEON[(c + r * 2) % NEON.length], 2);
      if (c) carve(ctx, f.box(u0 - 1, v0 + Math.floor((v1 - v0) / 2) - 1, u0 - 1, v0 + Math.floor((v1 - v0) / 2) + 1));
      if (r) door(ctx, ...f.at(u0 + Math.floor((u1 - u0) / 2), v0 - 1));
    }
  }
}
