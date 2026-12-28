// Etasjen under, svakt i skissen (onion skinning): gulv, bassenger, veggkanter, søyler, trapper og stiger.
import { TILE, getTile } from '../core/level.js';
import { STAIR_DIRS } from '../core/heights.js';
import { pillarInfo } from '../core/pillars.js';

const FILL = 'rgba(47, 111, 143, 0.14)';
const WATER = 'rgba(40, 140, 200, 0.28)'; // bassenger der nede (sklier ned, core/slide-drops.js)
const EDGE = 'rgba(47, 111, 143, 0.6)';
const PILLAR = 'rgba(47, 111, 143, 0.34)';
const STAIR = 'rgba(47, 111, 143, 0.45)';
const LADDER = 'rgba(107, 79, 160, 0.45)';

export function drawBelow(ctx, view, level, below, r) {
  const s = view.scale;
  for (let z = r.z0; z <= r.z1; z++) {
    for (let x = r.x0; x <= r.x1; x++) {
      const i = z * level.w + x;
      const bt = below.tiles[i];
      const water = bt === TILE.WATER && level.tiles[i] !== TILE.WATER;
      if (water || (bt !== TILE.WALL && level.tiles[i] === TILE.WALL)) {
        const [sx, sy] = view.toScreen(x, z);
        ctx.fillStyle = water ? WATER : FILL;
        ctx.fillRect(sx, sy, s, s);
      }
      if (s < 5) continue;
      if (bt === TILE.PILLAR) {
        const p = pillarInfo(below, x, z);
        const [px, py] = view.toScreen(p.x, p.z);
        const rad = p.radius * s;
        ctx.fillStyle = PILLAR;
        if (p.round) { ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      } else if (bt === TILE.STAIRS) {
        const [sx, sy] = view.toScreen(x, z);
        const [dx] = STAIR_DIRS[below.meta[i] & 3];
        ctx.strokeStyle = STAIR;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 1; k <= 3; k++) {
          const f = (k / 4) * s;
          if (dx) (ctx.moveTo(sx + f, sy + 1), ctx.lineTo(sx + f, sy + s - 1));
          else (ctx.moveTo(sx + 1, sy + f), ctx.lineTo(sx + s - 1, sy + f));
        }
        ctx.stroke();
      }
    }
  }
  if (s >= 5 && below.ladders?.length) {
    ctx.strokeStyle = LADDER;
    ctx.lineWidth = 1.25;
    for (const l of below.ladders) {
      if (l.x < r.x0 || l.x > r.x1 || l.z < r.z0 || l.z > r.z1) continue;
      const [sx, sy] = view.toScreen(l.x, l.z);
      ctx.strokeRect(sx + s * 0.22, sy + s * 0.22, s * 0.56, s * 0.56);
    }
  }
  ctx.save();
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  for (let z = r.z0; z <= r.z1; z++) {
    for (let x = r.x0; x <= r.x1; x++) {
      if (getTile(below, x, z) === TILE.WALL) continue;
      const [sx, sy] = view.toScreen(x, z);
      if (getTile(below, x - 1, z) === TILE.WALL) (ctx.moveTo(sx, sy), ctx.lineTo(sx, sy + s));
      if (getTile(below, x + 1, z) === TILE.WALL) (ctx.moveTo(sx + s, sy), ctx.lineTo(sx + s, sy + s));
      if (getTile(below, x, z - 1) === TILE.WALL) (ctx.moveTo(sx, sy), ctx.lineTo(sx + s, sy));
      if (getTile(below, x, z + 1) === TILE.WALL) (ctx.moveTo(sx, sy + s), ctx.lineTo(sx + s, sy + s));
    }
  }
  ctx.stroke();
  ctx.restore();
}
