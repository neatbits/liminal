// Teksturer for lekerommet: puslematter i skumgummi, lys malt vegg, et fargebånd nederst og
// bunnen av ballbingene.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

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

/** pal: bunn, to ulike flekker (textures/looks.js). */
export function playWall(rand, pal = ['#efe9de', '#e6cd87', '#dae1df']) {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, S, S);
  // Faded clouds and a sun above the padded wall band; a quiet, empty indoor playground.
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.ellipse(S * 0.26, S * 0.24, S * 0.0375, S * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal[2];
  for (const [x, y] of [[0.58, 0.24], [0.84, 0.43]]) {
    ctx.beginPath();
    ctx.ellipse(S * x, S * y, S * 0.085, S * 0.035, 0, 0, Math.PI * 2);
    ctx.ellipse(S * (x - 0.025), S * (y - 0.025), S * 0.035, S * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const n = fbm(S, 32, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.97 + (n[y * S + x] - 0.5) * 0.05));
  return canvas;
}

/** Fargebånd nederst på veggen: blokker i rødt, gult, blått og grønt. */
export function playStripe(rand, colors = ['#d9473b', '#e8b52c', '#2f78bd', '#45995a']) {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S);
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = colors[k];
    ctx.fillRect((k * S) / 4, 0, S / 4, S);
    const pad = ctx.createLinearGradient(k * S / 4, 0, (k + 1) * S / 4, 0);
    pad.addColorStop(0, 'rgba(12,20,30,0.22)');
    pad.addColorStop(0.12, 'rgba(255,255,255,0.1)');
    pad.addColorStop(0.8, 'rgba(0,0,0,0)');
    pad.addColorStop(1, 'rgba(12,20,30,0.2)');
    ctx.fillStyle = pad;
    ctx.fillRect(k * S / 4, 0, S / 4, S);
  }
  const n = fbm(S, 16, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + (n[y * S + x] - 0.5) * 0.08));
  return canvas;
}

/** Bunnen av ballbingen: mørkere, tett pakkede baller lenger ned (synes i glippene). */
export function ballBed(rand) {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#231d19';
  ctx.fillRect(0, 0, S, S);
  const colors = ['#8a2420', '#1f6431', '#9c7d14', '#1d4a8a'];
  for (let k = 0; k < 420; k++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 7 + rand() * 3;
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
