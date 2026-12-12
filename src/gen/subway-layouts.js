// Planløsningene i T-banestasjonen (valgt i gen/layouts.js): perronger langs en senket sporgrøft, billett-/fordelingshall
// med sperrelinje og siderom, og lange parallelle overgangstunneler med lavt tak. Møbleres i gen/furnish-biomes.js. Ren logikk.
import { TILE } from '../core/level.js';
import { randInt } from '../core/rng.js';
import { fillZone } from '../core/zones.js';
import { rectIndices } from '../core/ops.js';
import { placeStairs } from '../core/stairs.js';
import { fillRect } from './util.js';
import { frame, carve, raise, roomRow } from './floorplan.js';

const PLATFORM_H = 0.4; // m: under GUARD_DROP (0,45 m), så perrongkanten står åpen med gul sikkerhetsstripe i stedet for rekkverk

/** Perronger: to brede, hevede perronger på hver side av en senket sporgrøft, med søylerader og overganger i begge ender. */
export function platforms(ctx, rect) {
  const { level, rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const hall = carve(ctx, rect);
  raise(ctx, hall, 4.6 + randInt(rand, 0, 6) / 10);
  const trackW = Math.min(5, Math.max(4, Math.floor(V / 4)));
  const t0 = Math.floor((V - trackW) / 2);
  const t1 = t0 + trackW - 1;
  const end = 3; // gulvhøyde 0 i begge ender, så Noclip-ganger og passasjer alltid treffer flatt gulv
  const platBoxes = [f.box(end, 0, U - 1 - end, t0 - 1), f.box(end, t1 + 1, U - 1 - end, V - 1)];
  for (const [k, box] of platBoxes.entries()) {
    const cells = rectIndices(level, box);
    fillZone(level, 'floor', cells, PLATFORM_H);
    raise(ctx, box, 3.4);
    ctx.level.plan.push({ ...box, kind: 'platform', along: f.along(1), front: f.across(k ? -1 : 1) });
  }
  ctx.level.plan.push({ ...f.box(end, t0, U - 1 - end, t1), kind: 'trackbed', along: f.along(1) });
  // Søyler langs midten av hver perrong.
  for (let u = end + 3; u <= U - end - 4; u += 6) {
    for (const v of [Math.max(1, Math.floor(t0 / 2)), Math.min(V - 2, t1 + 1 + Math.floor((V - 1 - t1) / 2))]) {
      const [x, z] = f.at(u, v);
      fillRect(level, x, z, x, z, TILE.PILLAR);
    }
  }
  // Trapper opp på perrongene fra endehallene (perronghøyden 0,4 m er også gåbar fra sporet, så selve sporgrøften holdes helt ren).
  for (const pv of [Math.max(1, Math.floor(t0 / 2)), Math.min(V - 2, t1 + 1 + Math.floor((V - 1 - t1) / 2))]) {
    placeStairs(level, f.at(end - 2, pv), f.at(end - 1, pv), 2);
    placeStairs(level, f.at(U - end + 1, pv), f.at(U - end, pv), 2);
  }
  const [sx, sz] = f.at(Math.floor(U / 2), Math.max(1, Math.floor(t0 / 2)));
  level.start = [sx, sz]; // start oppe på perrongen med utsikt mot sporet og toget
}

/** Fordelingshall / billettområde: stor søylehall med sperrelinje og billettkontor, lager og toaletter langs bakveggen. */
export function ticketHall(ctx, rect) {
  const { level, rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const back = V >= 16 ? 5 : 0;
  const hv = V - (back ? back + 1 : 0);
  const hall = carve(ctx, f.box(0, 0, U - 1, hv - 1), 'subconcourse', { along: f.along(1), front: f.across(-1) });
  raise(ctx, hall, 3.8 + randInt(rand, 0, 8) / 10);
  for (let u = 4; u < U - 3; u += 6) {
    for (let v = 3; v < hv - 3; v += 5) {
      const [x, z] = f.at(u, v);
      fillRect(level, x, z, x, z, TILE.PILLAR);
    }
  }
  if (back) {
    const kinds = ['office', 'wc', 'storage'];
    roomRow(ctx, f.box(1, V - back, U - 2, V - 1), f.across(-1), { width: [5, 8], kind: (r) => kinds[Math.floor(r() * kinds.length)] });
  }
}

/** Overgangstunneler: lange, lave flislagte gangtunneler med tverrpassasjer og små vente-nisjer. */
export function underpass(ctx, rect) {
  const { rand } = ctx;
  const f = frame(rect);
  const { U, V } = f;
  const W = 4;
  const pitch = W + 3;
  const lanes = [];
  for (let v = 1; v + W <= V - 1; v += pitch) {
    const lane = carve(ctx, f.box(0, v, U - 1, v + W - 1), 'subtunnel', { along: f.along(1) });
    raise(ctx, lane, 2.5 + randInt(rand, 0, 3) / 10);
    lanes.push([v, v + W - 1]);
  }
  if (!lanes.length) {
    const all = carve(ctx, rect, 'subtunnel', { along: f.along(1) });
    raise(ctx, all, 2.6);
    return;
  }
  // Tverrganger mellom tunnelene med jevne mellomrom.
  const step = Math.max(8, Math.floor(U / 4));
  for (let u = 2; u < U - 3; u += step) {
    const cross = carve(ctx, f.box(u, lanes[0][0], Math.min(U - 2, u + 2), lanes.at(-1)[1]));
    raise(ctx, cross, 2.6);
  }
  // En avsluttende tverrgang i østenden.
  const end = carve(ctx, f.box(U - 4, lanes[0][0], U - 2, lanes.at(-1)[1]));
  raise(ctx, end, 2.6);
}
