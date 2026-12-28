// Snøen på snøfeltet (et sjeldent nivå, gen/whiteout.js, temaet `whiteout` i core/themes-rare-more.js): puddersnø med
// vindformede skavler (sastrugi), kjølige blå skyggedaler og fine krystallkorn. Sømløs 512 px-tekstur; størrelsen står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** 512 px = 3 m: puddersnø med vindskavler, kjølige skyggedaler, finkornet pudder og diskrete snøkrystaller. */
export function snow(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const broad = fbm(S, 2, 4, rand);
  const drift = fbm(S, 3, 4, rand, 0.52, 7); // avlange vindformede skavler
  const ripple = fbm(S, 10, 3, rand, 0.45, 5); // finere bølgerygger i snøen
  const fine = fbm(S, 64, 2, rand); // pudderkorn
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    const hollow = Math.max(0, 0.54 - drift[k]) * 1.1; // svak kjølig blålig skygge i snødalene
    const ridge = Math.max(0, drift[k] - 0.52) * 0.35 + (ripple[k] - 0.5) * 0.1;
    const grain = (fine[k] - 0.5) * 0.05;
    const shade = 0.965 + 0.035 * broad[k] + ridge + grain - hollow * 0.09;
    const sparkle = rand() < 0.007 ? 0.08 : 0;
    // Frisk, kritthvit snø med bare et svakt kjølig skjær i skyggene.
    d[i] = Math.min(255, Math.max(216, (250 - hollow * 20) * shade + 255 * sparkle));
    d[i + 1] = Math.min(255, Math.max(224, (252 - hollow * 11) * shade + 255 * sparkle));
    d[i + 2] = Math.min(255, Math.max(236, (255 - hollow * 3) * shade + 255 * sparkle));
    d[i + 3] = 255;
  });
  return canvas;
}
