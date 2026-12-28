// Teksturer for hotellgangen: mønstret teppe, tapet, trepanel og hvitt puss.
import { fbm, periodicNoise } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

function diamond(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.closePath();
}

/** pal: bakgrunn, mørk rute, gull, lys gull (textures/looks.js). */
export function hotelCarpet(rand, pal = ['#6e161a', '#4c0e12', '#b07a38', '#c98a3e']) {
  const S = 512;
  const C = 128;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, S, S);
  for (let cy = 0; cy < 4; cy++) {
    for (let cx = 0; cx < 4; cx++) {
      const x = cx * C + C / 2;
      const y = cy * C + C / 2;
      diamond(ctx, x, y, 60);
      ctx.strokeStyle = pal[2];
      ctx.lineWidth = 6;
      ctx.stroke();
      diamond(ctx, x, y, 34);
      ctx.fillStyle = pal[1];
      ctx.fill();
      ctx.strokeStyle = pal[3];
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#d9963f';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = pal[3];
  for (let cy = 0; cy <= 4; cy++) {
    for (let cx = 0; cx <= 4; cx++) {
      diamond(ctx, cx * C, cy * C, 9);
      ctx.fill();
    }
  }
  const n = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.88 + (rand() - 0.5) * 0.22 + 0.08 * (n[y * S + x] - 0.5)));
  return canvas;
}

/** pal: to striper, strek, prikker og ruter (textures/looks.js). */
export function hotelWallpaper(rand, pal = ['#b59f7c', '#c2ad8a', 'rgba(150,118,70,0.5)', 'rgba(120,95,60,0.35)', 'rgba(150,115,70,0.45)']) {
  const S = 512;
  const W = 64;
  const { canvas, ctx } = makeCanvas(S);
  for (let i = 0; i < S / W; i++) {
    ctx.fillStyle = i % 2 ? pal[0] : pal[1];
    ctx.fillRect(i * W, 0, W, S);
    ctx.fillStyle = pal[2];
    ctx.fillRect(i * W, 0, 2, S);
    for (let j = 0; j < S / W; j++) {
      ctx.fillStyle = i % 2 ? pal[3] : pal[4];
      if (i % 2) {
        ctx.beginPath();
        ctx.arc(i * W + W / 2, j * W, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        diamond(ctx, i * W + W / 2, j * W + W / 2, 7);
        ctx.fill();
      }
    }
  }
  const n = fbm(S, 3, 4, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.9 + 0.16 * n[y * S + x] + (rand() - 0.5) * 0.06));
  return canvas;
}

export function hotelWood(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const grain = periodicNoise(48, 2, rand);
  const fine = fbm(S, 64, 2, rand, 0.5, 4);
  const base = [88, 54, 32];
  pixelPass(ctx, S, (x, y, i, d) => {
    const g = grain((x / S) * 48 + fine[y * S + x] * 0.8, (y / S) * 2);
    const f = 0.8 + 0.3 * g + (rand() - 0.5) * 0.06;
    d[i] = base[0] * f;
    d[i + 1] = base[1] * f;
    d[i + 2] = base[2] * f;
    d[i + 3] = 255;
  });
  for (let p = 0; p < 2; p++) {
    const x = p * 256 + 30;
    const y = 50;
    const w = 196;
    const h = 372;
    ctx.fillStyle = 'rgba(255,200,150,0.05)';
    ctx.fillRect(x, y, w, h);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,215,170,0.16)';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(0, 0, 2, S);
  ctx.fillRect(S - 1, 0, 1, S);
  ctx.fillRect(255, 0, 3, S);
  return canvas;
}

/** 512 px: finpusset gips med svak sparkling og diskré plateskjøt (brukes bl.a. på sykehusets øvre vegg). */
export function plaster(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#ded8cc';
  ctx.fillRect(0, 0, S, S);
  for (const x of [0, S / 2]) {
    ctx.fillStyle = 'rgba(95,90,82,0.12)'; ctx.fillRect(x, 0, 2, S);
    ctx.fillStyle = 'rgba(255,254,248,0.2)'; ctx.fillRect(x + 2, 0, 1.5, S);
  }
  const n = fbm(S, 4, 4, rand);
  const fine = fbm(S, 48, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + 0.07 * n[y * S + x] + 0.03 * (fine[y * S + x] - 0.5) + (rand() - 0.5) * 0.025));
  return canvas;
}

/** 512 px = 2 × 2 m: klassisk hotell-himling i varm kremgips med doble stukkaturrammer og hjørnerosetter. */
export function hotelCeiling(rand) {
  const S = 512;
  const C = S / 2;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#dfd6c6';
  ctx.fillRect(0, 0, S, S);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x = tx * C, y = ty * C;
      // Outer recessed stucco frame + warm bevel highlight + inner fillet molding
      ctx.strokeStyle = 'rgba(110,96,76,0.34)';
      ctx.lineWidth = 6;
      ctx.strokeRect(x + 12, y + 12, C - 24, C - 24);
      ctx.strokeStyle = 'rgba(255,250,240,0.52)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 17, y + 17, C - 34, C - 34);
      ctx.strokeStyle = 'rgba(128,112,86,0.28)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 30, y + 30, C - 60, C - 60);
      // Subtle diamond corner rosettes
      ctx.fillStyle = 'rgba(138,120,90,0.34)';
      for (const [rx, ry] of [[x + 30, y + 30], [x + C - 30, y + 30], [x + 30, y + C - 30], [x + C - 30, y + C - 30]]) {
        diamond(ctx, rx, ry, 7);
        ctx.fill();
      }
    }
  }
  const n = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + 0.07 * n[y * S + x] + (rand() - 0.5) * 0.03));
  return canvas;
}
