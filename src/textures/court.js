// Idrettsgulvet i gymsalen (beleggets «Sports floor», core/finishes.js): lyst lønnetre i smale staver med forskjøvne skjøter og
// lakkglans. Baneoppmerkingen er en egen gjenstand tilpasset salen (world/props-play.js courtlines).
import { makeCanvas, pixelPass } from './paint.js';
import { fbm, periodicNoise } from './noise.js';

/** 512 px = 2,4 m: 40 staver à 6 cm, fire lengder per flis. */
export function courtFloor(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const strips = 40;
  const grain = fbm(S, 2, 6, rand, 0.55, 48);
  const tone = periodicNoise(strips, 4, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const b = Math.floor((x / S) * strips);
    const ends = (b * 0.618) % 1; // skjøtene forskjøvet fra stav til stav
    const v = ((y / S) * 4 + ends) % 1;
    let f = 0.9 + 0.12 * tone(b + 0.5, Math.floor(v * 4) + 0.5) + 0.08 * grain[y * S + x];
    if (((x / S) * strips) % 1 < 0.06) f *= 0.82; // fugen mellom stavene
    if (v < 0.012) f *= 0.8; // skjøten
    d[i] = Math.min(255, 222 * f);
    d[i + 1] = Math.min(255, 178 * f);
    d[i + 2] = Math.min(255, 118 * f);
    d[i + 3] = 255;
  });
  return canvas;
}
