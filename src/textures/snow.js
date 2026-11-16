// Snøen på snøfeltet (et sjeldent nivå, gen/whiteout.js, temaet `whiteout` i core/themes-rare-more.js): nesten hvit, myk snø med
// svake drev og små glitrende korn. Sømløs 512 px-tekstur; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** 512 px = 3 m: hvit snø med blålige drev (som vinden har lagt), fin struktur og enkelte lysere korn. */
export function snow(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const broad = fbm(S, 2, 4, rand);
  const drift = fbm(S, 3, 3, rand, 0.5, 6);
  const fine = fbm(S, 48, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    const shade = 0.93 + 0.05 * broad[k] + 0.05 * (fine[k] - 0.5) - 0.05 * Math.max(0, drift[k] - 0.55);
    const glint = rand() < 0.004 ? 0.06 : 0;
    d[i] = Math.min(255, 238 * shade + 255 * glint);
    d[i + 1] = Math.min(255, 242 * shade + 255 * glint);
    d[i + 2] = Math.min(255, 248 * shade + 255 * glint);
    d[i + 3] = 255;
  });
  return canvas;
}
