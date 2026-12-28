// Svømmehallen i Pool Day (temaet `poolday`, core/themes-poolday.js): ribbepanel i lys eik på den nederste delen av veggene (wall2), og
// teppet i peiskroken (world/props-poolday-lounge.js tegner sitt eget). Sømløse teksturer; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** 512 px = 1 m: loddrette ribber på 4 cm med 1,2 cm mørke fuger, hver ribbe med sin tone og skarp eikeåring. */
export function spaSlats(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#2a1d14'; // fugene (skyggen bak ribbene)
  ctx.fillRect(0, 0, S, S);
  const slat = S / 19; // 19 ribber per meter (5,3 cm hver med fuge)
  for (let k = 0; k < 19; k++) {
    const t = rand();
    ctx.fillStyle = `rgb(${Math.round(172 + t * 18)}, ${Math.round(136 + t * 14)}, ${Math.round(100 + t * 10)})`; // lys eik
    ctx.fillRect(Math.round(k * slat), 0, Math.round(slat * 0.77), S);
  }
  const n = fbm(S, 6, 4, rand);
  // Åringen går langs ribbene (loddrett): støyen strukket i y, med fin kantbelysning langs venstre kant av hver ribbe.
  pixelPass(ctx, S, (x, y, i, d) => {
    const along = n[((y >> 3) % (S / 8)) * S + x];
    const local = x % slat;
    const edge = local < 2.5 ? 1.08 : local > slat * 0.71 && local < slat * 0.77 ? 0.91 : 1;
    shade(d, i, (0.92 + 0.12 * along + (rand() - 0.5) * 0.025) * edge);
  });
  return canvas;
}

/** 512 px = 2 m: varme honning- og sandfargede natursteinsfliser (travertin) til gulvet i Pool Day. */
export function spaStone(rand) {
  const S = 512, T = S / 4;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#a48d72'; // varm steinfuge
  ctx.fillRect(0, 0, S, S);
  const tones = ['#e6d2b3', '#dfcaa8', '#ebd8bc', '#e2cca9', '#e8d5b8'];
  for (let z = 0; z < 4; z++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.fillRect(x * T + 2, z * T + 2, T - 4, T - 4);
      // Myk faset kant og varm glans langs overkanten.
      ctx.strokeStyle = 'rgba(255, 246, 230, 0.36)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * T + 3, z * T + 3, T - 6, T - 6);
    }
  }
  const vein = fbm(S, 7, 4, rand, 0.56);
  const fine = fbm(S, 24, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = 0.93 + (vein[y * S + x] - 0.5) * 0.14 + (fine[y * S + x] - 0.5) * 0.05;
    shade(d, i, k);
  });
  return canvas;
}
