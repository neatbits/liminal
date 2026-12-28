// Dørblad: hele teksturen dekker ett dørblad (0,92 × 2 m), så lerretet (kvadratisk) strekkes
// i høyden. Fabrikkene tar en grunnfarge og gir en maler (rand) → canvas.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

const S = 512;
const py = (m) => Math.round((m / 2) * S); // meter i høyden → piksler
const px = (m) => Math.round((m / 0.92) * S); // meter i bredden → piksler

function finish(ctx, rand, grain) {
  const fine = fbm(S, 48, 2, rand);
  const streak = grain ? fbm(S, 36, 4, rand, 0.5, 2) : null; // loddrette årer
  pixelPass(ctx, S, (x, y, i, d) => {
    let f = 0.98 + (fine[y * S + x] - 0.5) * 0.045 + (rand() - 0.5) * 0.02;
    if (streak) f *= 0.89 + streak[y * S + x] * 0.22;
    shade(d, i, f);
  });
}

/** Fyllingsdør med seks speil (to små øverst, to høye i midten, to nederst). */
export function doorPanel(color, { grain = false } = {}) {
  return (rand) => {
    const { canvas, ctx } = makeCanvas(S);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, S, S);
    const stile = px(0.12);
    const mid = px(0.06);
    const rows = [
      [py(0.12), py(0.46)],
      [py(0.58), py(1.28)],
      [py(1.42), py(1.86)],
    ];
    const cols = [
      [stile, S / 2 - mid / 2],
      [S / 2 + mid / 2, S - stile],
    ];
    for (const [y0, y1] of rows) {
      for (const [x0, x1] of cols) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = 'rgba(255,255,255,0.24)';
        ctx.fillRect(x0, y0, x1 - x0, 4);
        ctx.fillRect(x0, y0, 6, y1 - y0);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x0, y1 - 4, x1 - x0, 4);
        ctx.fillRect(x1 - 6, y0, 6, y1 - y0);
        ctx.strokeStyle = 'rgba(0,0,0,0.11)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + 16, y0 + 9, x1 - x0 - 32, y1 - y0 - 18);
      }
    }
    finish(ctx, rand, grain);
    return canvas;
  };
}

/** Lamelldør (bod/skap): skrå lameller i to felt. */
export function doorLouver(color) {
  return (rand) => {
    const { canvas, ctx } = makeCanvas(S);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, S, S);
    const stile = px(0.1);
    const fields = [
      [py(0.1), py(0.92)],
      [py(1.06), py(1.9)],
    ];
    for (const [y0, y1] of fields) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(stile, y0, S - 2 * stile, y1 - y0);
      for (let y = y0; y < y1; y += 10) {
        const g = ctx.createLinearGradient(0, y, 0, y + 10);
        g.addColorStop(0, 'rgba(255,255,255,0.06)');
        g.addColorStop(0.55, 'rgba(0,0,0,0.0)');
        g.addColorStop(1, 'rgba(0,0,0,0.38)');
        ctx.fillStyle = color;
        ctx.fillRect(stile, y, S - 2 * stile, 8);
        ctx.fillStyle = g;
        ctx.fillRect(stile, y, S - 2 * stile, 10);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(stile, y0, S - 2 * stile, 4);
    }
    finish(ctx, rand, false);
    return canvas;
  };
}

/** Glatt dør (eventuelt med treårer). */
export function doorFlat(color, { grain = false } = {}) {
  return (rand) => {
    const { canvas, ctx } = makeCanvas(S);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, S, S);
    finish(ctx, rand, grain);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, 0, 4, S);
    ctx.fillRect(S - 4, 0, 4, S);
    return canvas;
  };
}
