import { makeCanvas } from './paint.js';
import { SHOP_PROFILES, SIGN_ROWS } from '../core/shopfronts.js';

// Authentic 1985 mall lettering per shop kind.
const FONTS = {
  shelves: '600 48px Georgia, serif',
  tv: 'italic 700 48px "Trebuchet MS", sans-serif',
  arcade: 'italic 800 50px "Trebuchet MS", sans-serif',
  cafe: 'italic 600 50px Georgia, serif',
  perfume: 'italic 54px Georgia, serif',
  toys: 'bold 52px "Trebuchet MS", sans-serif',
  menswear: 'small-caps 600 48px Georgia, serif',
  sweets: 'italic bold 52px Georgia, serif',
  records: 'italic 800 50px "Trebuchet MS", sans-serif',
  jewel: 'italic 52px Georgia, serif',
};

/** Backlit 1985 acrylic lightbox signs with pastel-neon pinstripes, brass frame and corner diamonds. */
export function shopSigns() {
  const { canvas, ctx } = makeCanvas(1024);
  canvas.height = SIGN_ROWS * 128;
  for (let row = 0; row < SIGN_ROWS; row++) {
    const p = SHOP_PROFILES[row % SHOP_PROFILES.length], y = row * 128;
    const accent = p.accent ?? '#ead9b3';
    // Subtle vertical backlit gradient (brighter center like a real fluorescent lightbox)
    const grad = ctx.createLinearGradient(0, y, 0, y + 128);
    grad.addColorStop(0, p.color);
    grad.addColorStop(0.5, p.color);
    grad.addColorStop(1, p.color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 1024, 128);
    ctx.fillStyle = 'rgba(255, 250, 245, 0.14)';
    ctx.fillRect(16, y + 12, 992, 104);

    // Outer brass bezel + inner neon-accent pinstripe
    ctx.strokeStyle = '#d4b572';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, y + 6, 1008, 116);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, y + 14, 988, 100);

    // 1980s flanking speed-stripes & diamond accents
    ctx.fillStyle = accent;
    for (const side of [48, 976]) {
      ctx.beginPath();
      ctx.moveTo(side, y + 52); ctx.lineTo(side + 12, y + 64); ctx.lineTo(side, y + 76); ctx.lineTo(side - 12, y + 64);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(74, y + 61, 68, 2.5);
    ctx.fillRect(74, y + 67, 46, 2);
    ctx.fillRect(882, y + 61, 68, 2.5);
    ctx.fillRect(904, y + 67, 46, 2);

    // Crisp drop-shadowed 80s shop title + tracked subtitle
    const title = p.names[row < SHOP_PROFILES.length ? 0 : 1];
    ctx.textAlign = 'center';
    ctx.font = FONTS[p.kind] ?? 'bold 46px sans-serif';
    ctx.fillStyle = 'rgba(20, 12, 24, 0.34)';
    ctx.fillText(title, 515, y + 69, 720);
    ctx.fillStyle = p.ink;
    ctx.fillText(title, 512, y + 66, 720);
    ctx.fillStyle = p.ink;
    ctx.globalAlpha = 0.88;
    ctx.font = '600 17px "Trebuchet MS", sans-serif';
    ctx.fillText(`•  ${p.subtitle}  •`, 512, y + 99, 860);
    ctx.globalAlpha = 1;
  }
  return canvas;
}
