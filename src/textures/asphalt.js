// Asfalten på parkeringsplassen (et sjeldent nivå, gen/empty-lot.js, temaet `lot` i core/themes-rare-more.js): mørk, slitt asfalt
// med fin pukk, lysere flekker der bilene har stått og noen tynne sprekker. Sømløs 512 px-tekstur; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** 512 px = 3 m: grå asfalt med korn i flere toner, store, svake flekker og sprekker som bukter seg. */
export function asphalt(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const broad = fbm(S, 2, 4, rand);
  const stain = fbm(S, 4, 3, rand, 0.6);
  const grain = fbm(S, 96, 2, rand);
  const crack = fbm(S, 3, 4, rand, 0.55);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    let f = 0.86 + 0.12 * broad[k] + 0.16 * (grain[k] - 0.5) + (rand() - 0.5) * 0.12;
    if (rand() < 0.012) f += 0.35 * rand(); // lyse steiner i pukken
    f += Math.max(0, stain[k] - 0.62) * 0.5; // bleke flekker
    if (Math.abs(crack[k] - 0.5) < 0.006) f *= 0.55; // tynne sprekker langs en kotelinje i støyen
    d[i] = Math.min(255, 74 * f);
    d[i + 1] = Math.min(255, 74 * f);
    d[i + 2] = Math.min(255, 78 * f);
    d[i + 3] = 255;
  });
  return canvas;
}
