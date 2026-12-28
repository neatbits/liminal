// Teksturer for kjøpesenteret: blanke terrazzofliser, glatt puss, steinpanel nederst på
// veggene og en lys himling med skjøter.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** Small polished 1985 cream terrazzo tiles, dusty rose runner accents, brass divider inlays and teal diamonds. */
export function mallFloor(rand) {
  const S = 512, T = S / 8;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#a79a96'; ctx.fillRect(0, 0, S, S);
  for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
    const rose = (x === 0 || z === 0) && (x + z) % 2 === 0;
    const mint = (x === 4 && z === 4);
    const colors = rose ? ['#d49ea8', '#dca9b0'] : mint ? ['#9dc9c4'] : ['#e3d7ca', '#eadcd0', '#e6d8cc', '#ddd0c8'];
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(x * T + 1, z * T + 1, T - 2, T - 2);
    ctx.strokeStyle = 'rgba(255,248,238,0.32)'; ctx.lineWidth = 1;
    ctx.strokeRect(x * T + 2, z * T + 2, T - 4, T - 4);
  }
  // Thin 1985 brass terrazzo divider strips along the major border
  ctx.fillStyle = '#c4a66a';
  ctx.fillRect(0, 0, S, 2);
  ctx.fillRect(0, 0, 2, S);
  // Sparse seafoam-teal & brass diamond insets
  for (const [x, z] of [[2, 2], [6, 6]]) {
    const cx = (x + 0.5) * T, cz = (z + 0.5) * T, r = T * 0.44;
    ctx.fillStyle = '#4a8c8a'; ctx.beginPath();
    ctx.moveTo(cx, cz - r); ctx.lineTo(cx + r, cz); ctx.lineTo(cx, cz + r); ctx.lineTo(cx - r, cz); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#caa868'; ctx.lineWidth = 2.5; ctx.stroke();
  }
  const chips = ['#a49298', '#c6a5ab', '#7ca8a6', '#f7efe6'];
  for (let k = 0; k < 2400; k++) {
    ctx.fillStyle = chips[k % chips.length];
    ctx.globalAlpha = 0.25;
    ctx.fillRect(rand() * S, rand() * S, 0.6 + rand(), 0.6 + rand());
  }
  ctx.globalAlpha = 1;
  return canvas;
}

/** 1985 warm blush-ivory mall plaster with subtle architectural panel seams and soft cove groove. */
export function mallWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#eee3d9';
  ctx.fillRect(0, 0, S, S);
  // Subtle recessed architectural panel joints (every 1 m horizontally, clean 1985 mall rhythm)
  for (const x of [0, S / 2]) {
    ctx.fillStyle = 'rgba(135, 118, 122, 0.24)';
    ctx.fillRect(x, 0, 3, S);
    ctx.fillStyle = 'rgba(255, 250, 245, 0.42)';
    ctx.fillRect(x + 3, 0, 2, S);
  }
  // Faint horizontal shadow reveal along the top of the panel tile
  ctx.fillStyle = 'rgba(145, 125, 130, 0.16)';
  ctx.fillRect(0, 0, S, 3);
  ctx.fillStyle = 'rgba(255, 250, 246, 0.32)';
  ctx.fillRect(0, 3, S, 2);
  const n = fbm(S, 24, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.975 + (n[y * S + x] - 0.5) * 0.05));
  return canvas;
}

/** 1985 polished rose-travertine wainscot slabs (0–1.2 m) with crisp bevels and seafoam-teal ceramic accent band. */
export function mallStone(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#9c8d92';
  ctx.fillRect(0, 0, S, S);
  const slabs = [
    [0, 0, S / 2, S * 0.52, '#dcc8ca'],
    [S / 2, 0, S / 2, S * 0.52, '#d5c0c4'],
    [0, S * 0.52, S / 2, S * 0.48, '#d4bfc2'],
    [S / 2, S * 0.52, S / 2, S * 0.48, '#dcc7ca'],
  ];
  for (const [x, y, w, h, col] of slabs) {
    ctx.fillStyle = col;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.strokeStyle = 'rgba(255, 248, 244, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  }
  // Signature 1985 seafoam-teal ceramic accent stripe + brass hairline tucked just under the wainscot cap
  ctx.fillStyle = '#c4a66a';
  ctx.fillRect(0, 12, S, 4);
  ctx.fillStyle = '#539490';
  ctx.fillRect(0, 16, S, 22);
  ctx.fillStyle = 'rgba(255, 250, 245, 0.28)';
  ctx.fillRect(0, 16, S, 3);
  ctx.fillStyle = '#c4a66a';
  ctx.fillRect(0, 38, S, 4);
  const vein = fbm(S, 6, 4, rand, 0.58);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y >= 12 && y <= 42 ? 0.98 + (vein[y * S + x] - 0.5) * 0.06 : 0.93 + (vein[y * S + x] - 0.5) * 0.16;
    shade(d, i, k);
  });
  return canvas;
}

/** 1985 vertically fluted pastel mauve-rose architectural fascia panels above storefronts. */
export function mallFascia(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const flutes = 16;
  const fw = S / flutes;
  for (let k = 0; k < flutes; k++) {
    const x = k * fw;
    const g = ctx.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, '#c098a8');
    g.addColorStop(0.22, '#e8c8d4');
    g.addColorStop(0.55, '#dfc0cd');
    g.addColorStop(0.85, '#cea7b7');
    g.addColorStop(1, '#b68e9f');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, fw, S);
  }
  const n = fbm(S, 16, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.985 + (n[y * S + x] - 0.5) * 0.03));
  return canvas;
}

/** Perforert metallhimling med varm rosa tone, innrammet i 1,2 m store felt. */
export function mallCeiling(rand) {
  const S = 512;
  const T = S / 2;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#d1b9bc';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = '#f0dadd';
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) ctx.fillRect(i * T + 1, j * T + 1, T - 2, T - 2);
  const n = fbm(S, 16, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.98 + (n[y * S + x] - 0.5) * 0.05));
  ctx.fillStyle = '#ac9297';
  for (let y = 8; y < S; y += 8) for (let x = 8; x < S; x += 8) {
    if (x % T < 6 || y % T < 6) continue;
    ctx.beginPath(); ctx.ellipse(x, y, 1.8, 1.3, 0, 0, Math.PI * 2); ctx.fill();
  }
  return canvas;
}

/** Butikkteppe: tett, blågrått nålefilt med et diskret rutemønster (512 px = 2 m). */
export function shopCarpet(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#6f7682';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(40,46,58,0.25)';
  ctx.lineWidth = 3;
  for (let k = 0; k <= 8; k++) {
    ctx.beginPath();
    ctx.moveTo((k * S) / 8, 0);
    ctx.lineTo((k * S) / 8, S);
    ctx.moveTo(0, (k * S) / 8);
    ctx.lineTo(S, (k * S) / 8);
    ctx.stroke();
  }
  const n = fbm(S, 48, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.92 + (n[y * S + x] - 0.5) * 0.12 + (rand() - 0.5) * 0.12));
  return canvas;
}
