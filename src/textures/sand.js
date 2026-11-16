// Sanden i dynene (et sjeldent nivå, gen/dunes.js, core/themes-rare.js): blek, fin sand med små vindribber og enkelte korn.
// Sømløs 512 px-tekstur; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** 512 px = 3 m: blek sand med bølgende ribber (de går på skrå og bukter seg) og fine korn i lysere og mørkere toner. */
export function sand(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const broad = fbm(S, 3, 4, rand);
  const warp = fbm(S, 2, 3, rand);
  const grain = fbm(S, 64, 2, rand);
  const ribs = 22; // ribber over teksturen: én per ~14 cm, og de går opp i kanten (sømløst)
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    // Ribbene: en sinus langs y, forskjøvet av støy så de bukter seg, med skarp le-side.
    const t = ((y / S) * ribs + warp[k] * 3 + (x / S) * 2) % 1;
    const rib = t < 0.7 ? t / 0.7 : 1 - (t - 0.7) / 0.3;
    const f = 0.9 + 0.07 * broad[k] + 0.06 * (rib - 0.5) + 0.07 * (grain[k] - 0.5) + (rand() - 0.5) * 0.06;
    d[i] = Math.min(255, 228 * f);
    d[i + 1] = Math.min(255, 214 * f);
    d[i + 2] = Math.min(255, 190 * f);
    d[i + 3] = 255;
  });
  return canvas;
}
