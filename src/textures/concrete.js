// Teksturer for parkeringskjelleren: betongvegg, betonggulv og malt nedre felt.
import { fbm, periodicNoise, smoothstep } from './noise.js';
import { makeCanvas, pixelPass, blotch } from './paint.js';

function setRGB(d, i, rgb, f) {
  d[i] = rgb[0] * f;
  d[i + 1] = rgb[1] * f;
  d[i + 2] = rgb[2] * f;
  d[i + 3] = 255;
}

export function concreteWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n1 = fbm(S, 4, 6, rand);
  const streaks = periodicNoise(64, 1, rand);
  const base = [146, 144, 138];
  pixelPass(ctx, S, (x, y, i, d) => {
    const n = n1[y * S + x];
    let f = 0.78 + 0.34 * n + (rand() - 0.5) * 0.08;
    f *= 1 - 0.18 * smoothstep(0.62, 0.9, streaks((x / S) * 64, 0)) * (0.4 + 0.6 * n);
    if (y % 128 < 2) f *= 0.86;
    else if (y % 128 === 2) f *= 1.05;
    if (x % 256 < 2) f *= 0.91;
    if (rand() < 0.004) f *= 0.55;
    setRGB(d, i, base, f);
  });
  // Støpehull (formwork tie-holes) i betongplatene for ekte parkeringshus-følelse.
  for (const y of [64, 192, 320, 448]) {
    for (const x of [64, 192, 320, 448]) {
      ctx.fillStyle = 'rgba(38,36,34,0.45)';
      ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(210,208,200,0.22)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(x, y, 5.2, 0.2, Math.PI * 0.9); ctx.stroke();
    }
  }
  return canvas;
}

export function concreteFloor(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n1 = fbm(S, 3, 6, rand);
  const grit = fbm(S, 48, 2, rand);
  const base = [118, 117, 113];
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    let f = 0.82 + 0.26 * n1[k] + 0.06 * (grit[k] - 0.5) + (rand() - 0.5) * 0.09;
    // Saw-cut expansion joints (3 m slab perimeter + center control seam)
    const seam = x < 3 || y < 3 || (x >= 255 && x <= 257) || (y >= 255 && y <= 257);
    const bevel = x === 3 || y === 3 || x === 258 || y === 258;
    if (seam) f *= 0.62;
    else if (bevel) f *= 1.07;
    setRGB(d, i, base, f);
  });
  // Tire-wear rubber tracks and oil drips
  ctx.strokeStyle = 'rgba(28,27,25,0.14)';
  ctx.lineWidth = 18;
  for (const offset of [110, 170]) {
    ctx.beginPath();
    ctx.moveTo(0, offset);
    ctx.bezierCurveTo(S * 0.35, offset + 16, S * 0.65, offset - 12, S, offset);
    ctx.stroke();
  }
  // Hairline shrinkage cracks
  ctx.strokeStyle = 'rgba(34,33,30,0.34)';
  ctx.lineWidth = 1.1;
  for (let c = 0; c < 4; c++) {
    let x = rand() * S, y = rand() * S;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 7; s++) { x += (rand() - 0.5) * 28; y += (rand() - 0.5) * 28; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  for (let k = 0; k < 5; k++) blotch(ctx, S, rand() * S, rand() * S, 18 + rand() * 36, 'rgba(22,20,16,0.28)');
  return canvas;
}

/** 512 px: malt nedre betongsone i parkeringskjeller med synlige forskalingsskjøter, slitasje og sikkerhetsstripe. */
export function garagePaint(rand, paint = [78, 104, 96]) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n = fbm(S, 6, 4, rand);
  const fine = fbm(S, 32, 2, rand);
  const bare = [138, 136, 130];
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    const v = n[k];
    const bumpZone = y > S * 0.42 && y < S * 0.62;
    const chipped = v > (bumpZone ? 0.72 : 0.80);
    let f = 0.89 + 0.14 * v + 0.05 * (fine[k] - 0.5) + (rand() - 0.5) * 0.05;
    if (x % 256 < 2 || y % 256 < 2) f *= 0.86; // underlying concrete panel seams
    setRGB(d, i, chipped ? bare : paint, chipped ? f * 0.92 : f);
  });
  // Concrete formwork tie-holes showing through the paint
  for (const x of [128, 384]) {
    ctx.fillStyle = 'rgba(26,28,26,0.42)';
    ctx.beginPath(); ctx.arc(x, 260, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  // Subtle dark-and-reflective safety band near the top of the painted lower wall
  ctx.fillStyle = 'rgba(24,26,24,0.46)';
  ctx.fillRect(0, 18, S, 10);
  ctx.fillStyle = 'rgba(235,222,186,0.58)';
  ctx.fillRect(0, 28, S, 8);
  ctx.fillStyle = 'rgba(24,26,24,0.34)';
  ctx.fillRect(0, 36, S, 4);
  return canvas;
}
