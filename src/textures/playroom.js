// Teksturer for lekerommet: puslematter i skumgummi, lys malt vegg, et fargebånd nederst og
// bunnen av ballbingene.
import { fbm, periodicNoise } from './noise.js';
import { makeCanvas, shade } from './paint.js';

const MATS = ['#d46466', '#468bb0', '#d8a632', '#4ca360'];

/** Kvadratiske EVA-skumfliser: 4 × 4 store fliser à 0,8 m (tekstur 3,2 m) i fire varme pastellfarger med dype fasede 3D-skjøter. */
export function foamMat(rand, MAT = MATS) {
  const S = 512;
  const T = S / 4;
  const { canvas, ctx } = makeCanvas(S);
  const rgb = MAT.map((hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  const pores = fbm(S, 48, 2, rand);
  const grain = fbm(S, 128, 2, rand);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const GROOVE = 0.45; // stram, smal fugebunn (halvert)
  const BEVEL = 1.65; // skarp faset kant (3D-dybden tegnes i POM-shaderen)
  const STITCH_AT = 4.6; // fin hvit søm rett innenfor kanten av hver vinylpute
  for (let y = 0; y < S; y++) {
    const ty = Math.floor(y / T);
    const ly = y - ty * T;
    const dy = Math.min(ly, T - 1 - ly);
    for (let x = 0; x < S; x++) {
      const tx = Math.floor(x / T);
      const lx = x - tx * T;
      const dx = Math.min(lx, T - 1 - lx);
      const cx = Math.max(0, BEVEL - dx);
      const cy = Math.max(0, BEVEL - dy);
      const edge = BEVEL - Math.hypot(cx, cy);
      const [r, g, b] = rgb[(tx + 2 * ty) % 4];
      const nearEdge = Math.max(0, 1 - Math.min(dx, dy) / 14);
      const wrinkle = (pores[y * S + x] - 0.5) * (0.045 + nearEdge * 0.085);
      const n = wrinkle + (grain[y * S + x] - 0.5) * 0.03 + (rand() - 0.5) * 0.018;
      const dome = Math.max(0, Math.min(1, (edge - GROOVE) / (BEVEL - GROOVE)));
      const smooth = dome * dome * (3 - 2 * dome);
      const sheen = 1 + (0.5 - (lx + ly) / (2 * T)) * 0.05;
      let mul = (0.14 + 0.86 * smooth) * (0.97 + n) * sheen;
      // Tynn lys vinylsøm (stiplede sting) langs alle fire sider av puten.
      const onStitchX = Math.abs(dx - STITCH_AT) < 0.65 && dy > STITCH_AT - 0.5 && (ly % 4) < 2;
      const onStitchY = Math.abs(dy - STITCH_AT) < 0.65 && dx > STITCH_AT - 0.5 && (lx % 4) < 2;
      const stitch = (onStitchX || onStitchY) ? 0.28 : 0;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.max(0, Math.round(r * mul + (245 - r * mul) * stitch)));
      d[i + 1] = Math.min(255, Math.max(0, Math.round(g * mul + (242 - g * mul) * stitch)));
      d[i + 2] = Math.min(255, Math.max(0, Math.round(b * mul + (232 - b * mul) * stitch)));
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Øvre vegg (6 × 3 m, 2:1): 1024 × 512 rullemalt gips med svake gipsplateskjøter og skarpe, bleke sol- og skymotiver. */
export function playWall(rand, pal = ['#efe9de', '#e6cd87', '#dae1df']) {
  const [W, H] = [1024, 512];
  const { canvas, ctx } = makeCanvas(H);
  canvas.width = W;
  canvas.height = H;
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, W, H);
  // Svake vertikale gipsplateskjøter hver 1,2 m (5 paneler over 6 m).
  for (let k = 0; k < 5; k++) {
    const sx = Math.round((k * W) / 5);
    ctx.fillStyle = 'rgba(70,62,52,0.035)';
    ctx.fillRect(sx, 0, 2, H);
    ctx.fillStyle = 'rgba(255,252,245,0.045)';
    ctx.fillRect((sx + 2) % W, 0, 2, H);
  }
  // Bleke skyer og sol høyt oppe over de polstrede veggputene; ekte sirkel siden 1024 × 512 matcher 6 × 3 m.
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.arc(W * 0.26, H * 0.24, H * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal[2];
  for (const [x, y] of [[0.58, 0.24], [0.84, 0.43]]) {
    ctx.beginPath();
    ctx.ellipse(W * x, H * y, W * 0.085, H * 0.036, 0, 0, Math.PI * 2);
    ctx.ellipse(W * (x - 0.025), H * (y - 0.025), W * 0.035, H * 0.046, 0, 0, Math.PI * 2);
    ctx.ellipse(W * (x + 0.028), H * (y - 0.016), W * 0.03, H * 0.034, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fin rullemalt gips-/eggeskallstruktur uten store blurry flekker.
  const fine = periodicNoise(256, 128, rand);
  const soft = periodicNoise(64, 32, rand);
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const f = fine((x / W) * 256, (y / H) * 128) - 0.5;
      const s = soft((x / W) * 64, (y / H) * 32) - 0.5;
      const stipple = (rand() - 0.5) * 0.018;
      shade(d, (y * W + x) * 4, 0.992 + f * 0.032 + s * 0.024 + stipple);
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Polstrede veggputer nederst (2 × 1,1 m): 512 × 512 matt vinyl med skarpe vertikale skjøter, fin narv og hvite sting som matcher gulvmattene. */
export function playStripe(rand, colors = ['#d9473b', '#e8b52c', '#2f78bd', '#45995a']) {
  const S = 512;
  const P = S / 4; // 128 px per pute (50 cm bred)
  const { canvas, ctx } = makeCanvas(S);
  const rgb = colors.map((hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]);
  const pores = fbm(S, 64, 2, rand);
  const grain = fbm(S, 128, 2, rand);
  const img = ctx.createImageData(S, S);
  const d = img.data;
  const GROOVE = 0.4; // stram, delikat fuge mellom hvert polstret panel
  const BEVEL = 3.8; // ren, avrundet skumkant langs panelkanten
  const BEVEL_Y = 7; // myk polstret kant mot listen oppe og gulvet nede
  const STITCH_AT = 6.0; // fin hvit vinylsøm tett innenfor kanten av hvert panel
  for (let y = 0; y < S; y++) {
    const dy = Math.min(y, S - 1 - y);
    const domeY = Math.min(1, dy / BEVEL_Y);
    const smoothY = domeY * domeY * (3 - 2 * domeY);
    const topLight = 1 + (0.5 - y / S) * 0.04;
    for (let x = 0; x < S; x++) {
      const k = Math.floor(x / P);
      const lx = x - k * P;
      const dx = Math.min(lx, P - 1 - lx);
      const [r, g, b] = rgb[k];
      const domeX = Math.max(0, Math.min(1, (dx - GROOVE) / (BEVEL - GROOVE)));
      const smoothX = domeX * domeX * (3 - 2 * domeX);
      const pillow = (0.34 + 0.66 * smoothX) * (0.88 + 0.12 * smoothY);
      const nearEdge = Math.max(0, 1 - dx / 14);
      const wrinkle = (pores[y * S + x] - 0.5) * (0.036 + nearEdge * 0.05);
      const n = wrinkle + (grain[y * S + x] - 0.5) * 0.025 + (rand() - 0.5) * 0.015;
      const sideSheen = 1 + (0.5 - lx / P) * 0.04;
      const mul = pillow * (0.98 + n) * topLight * sideSheen;
      const onStitch = Math.abs(dx - STITCH_AT) < 0.65 && dy > 6 && (y % 6) < 3;
      const stitch = onStitch ? 0.25 : 0;
      const i = (y * S + x) * 4;
      d[i] = Math.min(255, Math.max(0, Math.round(r * mul + (245 - r * mul) * stitch)));
      d[i + 1] = Math.min(255, Math.max(0, Math.round(g * mul + (242 - g * mul) * stitch)));
      d[i + 2] = Math.min(255, Math.max(0, Math.round(b * mul + (232 - b * mul) * stitch)));
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Bunnen av ballbingen: mørkere, tett pakkede baller lenger ned (512 px). */
export function ballBed(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#231d19';
  ctx.fillRect(0, 0, S, S);
  const colors = ['#8a2420', '#1f6431', '#9c7d14', '#1d4a8a'];
  for (let k = 0; k < 420; k++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 14 + rand() * 6;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, colors[Math.floor(rand() * colors.length)]);
    g.addColorStop(1, '#120e0c');
    ctx.fillStyle = g;
    // Tegnes også på motsatt kant, så teksturen er sømløs.
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}
