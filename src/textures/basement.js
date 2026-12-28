// Teksturer for kjelleren: rent, beige teppe (med svake støvsugerstriper) og matt malt vegg.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

export function carpetClean(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#d4c7af';
  ctx.fillRect(0, 0, S, S);
  const tuft = fbm(S, 64, 2, rand);
  const soft = fbm(S, 4, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    // Fire striper per flis: annenhver vei med støvsugeren gir litt ulik glans.
    const stripe = Math.floor((x / S) * 4) % 2 ? 1.025 : 0.985;
    const f = stripe * (0.94 + (rand() - 0.5) * 0.16 + (tuft[y * S + x] - 0.5) * 0.14 + (soft[y * S + x] - 0.5) * 0.05);
    shade(d, i, f);
  });
  return canvas;
}

/** 512 px: rullemalt gipsvegg i varm beige med fin appelsinhudstruktur og svake gipsplateskjøter. */
export function paintBeige(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#e6dac6';
  ctx.fillRect(0, 0, S, S);
  // Barely perceptible taped drywall joints every 1 m (smoothly mudded, no hard vertical ridge)
  for (const x of [0, S / 2]) {
    ctx.fillStyle = 'rgba(120,108,90,0.035)'; ctx.fillRect(x, 0, 2, S);
    ctx.fillStyle = 'rgba(255,252,244,0.06)'; ctx.fillRect(x + 2, 0, 1, S);
  }
  const peel = fbm(S, 64, 2, rand);
  const broad = fbm(S, 4, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    shade(d, i, 0.97 + (peel[y * S + x] - 0.5) * 0.065 + (broad[y * S + x] - 0.5) * 0.045 + (rand() - 0.5) * 0.02);
  });
  return canvas;
}

/** 512 px: 90-talls strukturert kjellerhimling (popcorn / sprøytestruktur i varm kremhvit). */
export function basementCeiling(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#e4dfd3';
  ctx.fillRect(0, 0, S, S);
  // Subtle stucco pebble stipple (popcorn ceiling)
  for (let k = 0; k < 6500; k++) {
    const x = rand() * S, y = rand() * S, r = 0.8 + rand() * 1.9;
    ctx.fillStyle = 'rgba(95,88,76,0.22)';
    ctx.beginPath(); ctx.arc(x + 1, y + 1, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,253,246,0.45)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const broad = fbm(S, 6, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + 0.08 * broad[y * S + x] + (rand() - 0.5) * 0.03));
  return canvas;
}
