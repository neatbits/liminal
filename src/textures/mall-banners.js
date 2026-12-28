// 1985 Memphis-pastel hanging atrium banners atlas (3 designs side-by-side).
import { makeCanvas } from './paint.js';

const PANELS = [
  { bg: '#dec0b8', stripeA: '#cf6894', stripeB: '#389e98', accent: '#b89248', title: 'GALLERIA', sub: '1985' },
  { bg: '#b4d6d2', stripeA: '#328c88', stripeB: '#d8769e', accent: '#b89248', title: 'ATRIUM', sub: 'SHOPS' },
  { bg: '#cab8d4', stripeA: '#7f5ea0', stripeB: '#40a8a0', accent: '#b89248', title: 'PLAZA', sub: 'LEVEL 1·2' },
];

export function mallBanners() {
  const W = 768, H = 512, pw = W / 3;
  const { canvas, ctx } = makeCanvas(W);
  canvas.width = W;
  canvas.height = H;
  PANELS.forEach((p, idx) => {
    const x0 = idx * pw;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, 0, pw, H);
    ctx.clip();

    // Soft pastel woven fabric base
    ctx.fillStyle = p.bg;
    ctx.fillRect(x0, 0, pw, H);

    // Classic 80s diagonal pastel ribbons
    ctx.fillStyle = p.stripeA;
    ctx.beginPath();
    ctx.moveTo(x0, H * 0.22);
    ctx.lineTo(x0 + pw, H * 0.06);
    ctx.lineTo(x0 + pw, H * 0.20);
    ctx.lineTo(x0, H * 0.36);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = p.stripeB;
    ctx.beginPath();
    ctx.moveTo(x0, H * 0.39);
    ctx.lineTo(x0 + pw, H * 0.23);
    ctx.lineTo(x0 + pw, H * 0.31);
    ctx.lineTo(x0, H * 0.47);
    ctx.closePath();
    ctx.fill();

    // Geometric 80s diamond + concentric circles emblem
    const cx = x0 + pw / 2, cy = H * 0.62;
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 58); ctx.lineTo(cx + 58, cy); ctx.lineTo(cx, cy + 58); ctx.lineTo(cx - 58, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = p.stripeA;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Gold border trim
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(x0 + 10, 12, pw - 20, H - 24);

    // Crisp 80s uppercase lettering
    ctx.fillStyle = '#3d3344';
    ctx.textAlign = 'center';
    ctx.font = '700 28px "Trebuchet MS", sans-serif';
    ctx.fillText(p.title, cx, H * 0.82);
    ctx.fillStyle = '#6c5f72';
    ctx.font = '600 16px sans-serif';
    ctx.fillText(p.sub, cx, H * 0.89);

    ctx.restore();
  });
  return canvas;
}
