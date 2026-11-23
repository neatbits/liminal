// Svømmehallen i Pool Day (temaet `poolday`, core/themes-poolday.js): ribbepanel i lys eik på den nederste delen av veggene (wall2), og
// teppet i peiskroken (world/props-poolday-lounge.js tegner sitt eget). Sømløse teksturer; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** 256 px = 1 m: loddrette ribber på 4 cm med 1,2 cm mørke fuger, hver ribbe med sin tone og en svak åring. */
export function spaSlats(rand) {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#2a1d14'; // fugene (skyggen bak ribbene)
  ctx.fillRect(0, 0, S, S);
  const slat = S / 19; // 19 ribber per meter (5,3 cm hver med fuge)
  for (let k = 0; k < 19; k++) {
    const t = rand();
    ctx.fillStyle = `rgb(${Math.round(172 + t * 18)}, ${Math.round(136 + t * 14)}, ${Math.round(100 + t * 10)})`; // lys eik
    ctx.fillRect(Math.round(k * slat), 0, Math.round(slat * 0.77), S);
  }
  const n = fbm(S, 4, 4, rand);
  // Åringen går langs ribbene (loddrett): støyen strukket i y, og litt lys langs venstre kant av hver ribbe.
  pixelPass(ctx, S, (x, y, i, d) => {
    const along = n[((y >> 3) % (S / 8)) * S + x];
    const edge = (x % slat) < 1.5 ? 1.08 : 1;
    shade(d, i, (0.92 + 0.12 * along + (rand() - 0.5) * 0.025) * edge);
  });
  return canvas;
}
