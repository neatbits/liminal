// Heisene (world/lifts.js): børstet rustfritt stål i paneler på en halv meter, og et gummigulv med knotter. Like i alle temaer.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass } from './paint.js';

/** Børstet stål, 1 × 1 m: loddrette striper, svak ujevnhet og en fuge mellom panelene for hver halve meter. */
export function liftSteel(rand) {
  const S = 512;
  const P = S / 2; // ett panel
  const { canvas, ctx } = makeCanvas(S);
  // Stripene følger kolonnene (børstet loddrett), så teksturen går sømløst opp og ned.
  const streak = new Float32Array(S);
  let s = 0;
  for (let x = 0; x < S; x++) {
    s = s * 0.6 + (rand() - 0.5) * 0.4;
    streak[x] = s;
  }
  ctx.fillStyle = '#a8abaf'; // ugjennomsiktig først: pixelPass skriver bare fargene
  ctx.fillRect(0, 0, S, S);
  const n = fbm(S, 3, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = x % P;
    let f = 1 + streak[x] * 0.14 + (n[y * S + x] - 0.5) * 0.06 + (rand() - 0.5) * 0.05;
    if (k === P - 2 || k === P - 1) f *= 0.42; // fugen, med skygge på den ene siden
    else if (k === 0) f *= 0.32;
    else if (k === 1) f *= 1.22; // og en lys kant på den andre
    d[i] = 168 * f;
    d[i + 1] = 171 * f;
    d[i + 2] = 175 * f;
  });
  return canvas;
}

/** Gummigulv med runde knotter, 512 px = 0,5 × 0,5 m (knottene 6,25 cm fra hverandre). */
export function liftFloor(rand) {
  const S = 512;
  const G = 64;
  const R = 18;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#5a5a5c';
  ctx.fillRect(0, 0, S, S);
  pixelPass(ctx, S, (x, y, i, d) => {
    const [lx, ly] = [(x % G) - G / 2 + 0.5, (y % G) - G / 2 + 0.5];
    const r = Math.hypot(lx, ly);
    let f = 1 + (rand() - 0.5) * 0.09;
    if (r < R) f *= 1.28 - ((lx + ly) / R) * 0.12; // knotten, lysest mot lyset
    else if (r < R + 3.2 && lx + ly > 0) f *= 0.72; // skyggen bak den
    d[i] = 88 * f;
    d[i + 1] = 88 * f;
    d[i + 2] = 91 * f;
  });
  return canvas;
}
