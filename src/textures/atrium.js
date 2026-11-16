// Steinen i glassgården (et sjeldent nivå, gen/atrium.js, temaet `atrium` i core/themes-rare-more.js): store, varme sandsteinsheller
// i forskjøvet forband, hver med sin tone, svake lag i steinen og små porer som i travertin, og lyse fuger. Sømløs 512 px-tekstur.
import { fbm, periodicNoise } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** 512 px = 2,4 m: heller på 1,2 × 0,6 m, annenhver rad forskjøvet en halv helle. */
export function atriumStone(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const [cols, rows] = [2, 4];
  const tone = periodicNoise(cols * 2, rows, rand);
  const layers = fbm(S, 2, 3, rand, 0.5, 12);
  const grain = fbm(S, 64, 2, rand);
  const pores = Array.from({ length: 420 }, () => [rand() * S, rand() * S, 1 + rand() * 2]);
  pixelPass(ctx, S, (x, y, i, d) => {
    const row = Math.floor((y / S) * rows);
    const u = ((x / S) * cols + (row % 2) * 0.5) % cols;
    const col = Math.floor(u);
    const [fu, fv] = [u - col, (y / S) * rows - row];
    const grout = Math.min(fu, 1 - fu) * (S / cols) < 1.6 || Math.min(fv, 1 - fv) * (S / rows) < 1.6;
    const k = y * S + x;
    const t = tone(col * 2 + (row % 2) + 0.5, row + 0.5);
    let f = 0.86 + 0.16 * t + 0.07 * (layers[k] - 0.5) + 0.05 * (grain[k] - 0.5);
    if (grout) f = 0.97;
    d[i] = Math.min(255, (grout ? 214 : 222) * f);
    d[i + 1] = Math.min(255, (grout ? 208 : 202) * f);
    d[i + 2] = Math.min(255, (grout ? 196 : 168) * f);
    d[i + 3] = 255;
  });
  // Porene: små, mørke, avlange hull langs lagene i steinen.
  ctx.fillStyle = 'rgba(120, 100, 70, 0.22)';
  for (const [x, y, r] of pores) ctx.fillRect(x, y, r * 2, r * 0.6);
  return canvas;
}
