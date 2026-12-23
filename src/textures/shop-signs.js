import { makeCanvas } from './paint.js';
import { SHOP_PROFILES, SIGN_ROWS } from '../core/shopfronts.js';

// Lettering per shop kind; the others use bold sans-serif.
const FONTS = {
  shelves: '48px Georgia, serif', arcade: 'bold 52px monospace', perfume: 'italic 54px Georgia, serif',
  toys: 'bold 54px "Trebuchet MS", sans-serif', menswear: 'small-caps 50px Georgia, serif', sweets: 'italic bold 52px Georgia, serif',
  records: 'bold 52px Impact, "Arial Black", sans-serif', jewel: 'italic 52px Georgia, serif',
};

/** One atlas for the fictional shop identities (one name per storey), with period lettering and pinstripes. */
export function shopSigns() {
  const { canvas, ctx } = makeCanvas(1024);
  canvas.height = SIGN_ROWS * 128;
  for (let row = 0; row < SIGN_ROWS; row++) {
    const p = SHOP_PROFILES[row % SHOP_PROFILES.length], y = row * 128;
    ctx.fillStyle = p.color;
    ctx.fillRect(0, y, 1024, 128);
    ctx.strokeStyle = '#ead9b3'; ctx.lineWidth = 3;
    ctx.strokeRect(14, y + 9, 996, 110);
    ctx.fillStyle = p.ink; ctx.textAlign = 'center';
    ctx.font = FONTS[p.kind] ?? 'bold 45px sans-serif';
    ctx.fillText(p.names[row < SHOP_PROFILES.length ? 0 : 1], 512, y + 66, 950);
    ctx.font = '18px sans-serif';
    ctx.fillText(p.subtitle, 512, y + 99);
  }
  return canvas;
}
