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
    const hollow = Math.max(0, 0.56 - drift[k]) * 1.4; // kjølig blålig skygge i snødalene
    const ridge = Math.max(0, drift[k] - 0.54) * 0.45 + (ripple[k] - 0.5) * 0.14;
    const grain = (fine[k] - 0.5) * 0.08;
    const shade = 0.90 + 0.06 * broad[k] + ridge + grain - hollow * 0.16;
    const sparkle = rand() < 0.0055 ? 0.09 : 0;
    // Kjøligere blåtone i skyggene (hollow), ren varmhvit på vindryggene.
    d[i] = Math.min(255, Math.max(168, (236 - hollow * 34) * shade + 255 * sparkle));
    d[i + 1] = Math.min(255, Math.max(182, (242 - hollow * 18) * shade + 255 * sparkle));
    d[i + 2] = Math.min(255, Math.max(204, (250 - hollow * 4) * shade + 255 * sparkle));
    d[i + 3] = 255;
  });
  return canvas;
}
