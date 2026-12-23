// Butikkene som skal skille seg klart fra gangene i kjøpesenteret (core/shop-interiors.js): parfymeriet i rosa, godteributikken i
// mint og hvitt, varehuset i petrol og marmor, og kafeen i salviegrønt. Leketøy og herreklær: boutique-more.js.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade, wrapped, blotch } from './paint.js';

/** Fast farge med svak ujevnhet: grunnlaget for malte og vevde flater. */
export function grained(ctx, S, rand, { period = 16, soft = 0.06, noise = 0.03 } = {}) {
  const n = fbm(S, period, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 1 + (n[y * S + x] - 0.5) * soft + (rand() - 0.5) * noise));
}

/** Loddrette striper: colors gjentas over bredden. */
export function stripes(ctx, S, count, colors) {
  const W = S / count;
  for (let k = 0; k < count; k++) {
    ctx.fillStyle = colors[k % colors.length];
    ctx.fillRect(k * W, 0, W, S);
  }
}

/** En blomst med åtte kronblader, som i et damaskmønster. */
function rosette(ctx, x, y, r, petal, heart) {
  ctx.fillStyle = petal;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.42, r * 0.2, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

/** Parfymeriet: tykt, dyprosa teppe med lysere rosetter og en smal kant av gull rundt hver. */
export function perfumeCarpet(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#e0a8b6';
  ctx.fillRect(0, 0, S, S);
  for (const [cx, cy] of [[0, 0], [S / 2, S / 2]]) {
    wrapped(S, cx, cy, 130, (x, y) => {
      ctx.strokeStyle = '#d0b187';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 92, 0, Math.PI * 2);
      ctx.stroke();
      rosette(ctx, x, y, 78, '#efc9d0', '#f8e4e4');
    });
  }
  for (const [cx, cy] of [[S / 2, 0], [0, S / 2]]) wrapped(S, cx, cy, 40, (x, y) => rosette(ctx, x, y, 26, '#cf8da0', '#efc9d0'));
  const pile = fbm(S, 64, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.88 + pile[y * S + x] * 0.18 + (rand() - 0.5) * 0.16));
  return canvas;
}

/** Parfymeriet: rosa silketapet med brede satengstriper og små bladranker. */
export function perfumeWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  stripes(ctx, S, 8, ['#f4d6da', '#eec7ce']);
  for (let k = 0; k < 8; k++) {
    ctx.fillStyle = 'rgba(255,240,236,0.5)';
    ctx.fillRect(k * 64, 0, 2, S);
  }
  for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) {
    const x = k * 128 + 32, y = j * 128 + (k % 2) * 64;
    wrapped(S, x, y, 30, (cx, cy) => rosette(ctx, cx, cy, 20, '#e0acb7', '#d0b187'));
  }
  grained(ctx, S, rand, { period: 8, soft: 0.05, noise: 0.025 });
  return canvas;
}

/** Panelbrystning med fyllinger: grunnfarge, lys kant og skygge, og en smal forgylt list. */
export function wainscot(rand, base, light, dark, gilt) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 2; k++) {
    const [x, y, w, h] = [k * 256 + 28, 60, 200, 392];
    ctx.lineWidth = 6;
    ctx.strokeStyle = dark;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = light;
    ctx.strokeRect(x + 5, y + 5, w, h);
    ctx.lineWidth = 3;
    ctx.strokeStyle = gilt;
    ctx.strokeRect(x + 18, y + 18, w - 36, h - 36);
  }
  grained(ctx, S, rand, { soft: 0.03, noise: 0.02 });
  return canvas;
}
export const perfumePanel = (rand) => wainscot(rand, '#f3e4df', '#fffaf5', '#cfb5b2', '#d0b187');
export const departmentPanel = (rand) => wainscot(rand, '#e6dcc6', '#faf4e4', '#b8aa8c', '#b08d4e');

/** Rutete marmorgulv: to farger med årer. */
function marble(rand, cells, [a, b], vein, grout) {
  const S = 512, T = S / cells, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    ctx.fillStyle = (x + y) % 2 ? b : a;
    ctx.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
  }
  const n = fbm(S, 5, 5, rand, 0.6);
  // En åre der støyen krysser midten: smale, lyse streker på mørke fliser og mørke på lyse.
  pixelPass(ctx, S, (x, y, i, d) => {
    const line = Math.max(0, 1 - Math.abs(n[y * S + x] - 0.5) * 26);
    const lum = d[i] + d[i + 1] + d[i + 2];
    shade(d, i, 0.95 + n[y * S + x] * 0.1 + line * (lum > 330 ? -vein : vein * 2.2));
  });
  return canvas;
}

/** Varehuset: kremfarget og dypgrønn marmor i store ruter. */
export const departmentFloor = (rand) => marble(rand, 4, ['#e9e0cc', '#55706b'], 0.13, '#8d8671');
/** Godteributikken: blankt, mintgrønt og hvitt sjakkmønster. */
export const sweetsFloor = (rand) => marble(rand, 8, ['#f4f2ea', '#aedccc'], 0.03, '#bfcfc6');

/** Varehuset: petrolfarget damask med svakt blankere ornamenter. */
export function departmentWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#6d9594';
  ctx.fillRect(0, 0, S, S);
  for (const [cx, cy] of [[128, 128], [384, 384], [384, 128], [128, 384]]) {
    const big = cx === cy;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#7fa6a3';
    for (const s of [-1, 1]) {
      ctx.beginPath(); // akantusblad på hver side
      ctx.moveTo(0, big ? -96 : -52);
      ctx.bezierCurveTo(s * 78, -58, s * 62, 40, 0, big ? 96 : 52);
      ctx.bezierCurveTo(s * 26, 24, s * 30, -28, 0, big ? -96 : -52);
      ctx.fill();
    }
    ctx.restore();
    rosette(ctx, cx, cy, big ? 30 : 16, '#94b7b2', '#b79a5f');
  }
  grained(ctx, S, rand, { period: 8, soft: 0.07, noise: 0.03 });
  return canvas;
}

/** Godteributikken: brede sukkerstenger av hvitt og lyserosa med en smal rød strek. */
export function sweetsWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  stripes(ctx, S, 8, ['#fbf4ec', '#f5c9cf']);
  ctx.fillStyle = '#d9707b';
  for (let k = 0; k < 4; k++) ctx.fillRect(k * 128 + 29, 0, 6, S);
  grained(ctx, S, rand, { soft: 0.03, noise: 0.02 });
  return canvas;
}

/** Godteributikken: hvitmalt, smal perlestaff i mint nederst på veggen. */
export function sweetsPanel(rand) {
  const S = 256, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#bfe5d8';
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 32) {
    ctx.fillStyle = '#8fc4b2';
    ctx.fillRect(x, 0, 3, S);
    ctx.fillStyle = '#d9f3ea';
    ctx.fillRect(x + 3, 0, 3, S);
  }
  grained(ctx, S, rand, { soft: 0.04, noise: 0.02 });
  return canvas;
}

/** Kafeen: salviegrønn kalkpuss med myke flekker etter kosten. */
export function cafeWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#bcc2a2';
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 70; k++) blotch(ctx, S, rand() * S, rand() * S, 30 + rand() * 70, k % 2 ? 'rgba(218,220,190,0.22)' : 'rgba(148,157,120,0.2)', 'rgba(150,158,124,0)');
  grained(ctx, S, rand, { period: 12, soft: 0.1, noise: 0.03 });
  return canvas;
}
