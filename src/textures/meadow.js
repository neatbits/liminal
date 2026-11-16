// Landskapet (core/themes-outdoor.js): gress, grussti, hvit trekledning og takstein utendørs; tregulv og tapet inne i husene.
// Sømløse 512 px-teksturer, størrelsen i meter står i temaet.
import { fbm, periodicNoise, smoothstep } from './noise.js';
import { makeCanvas, pixelPass, wrapped } from './paint.js';

function setRGB(d, i, rgb, f) {
  d[i] = Math.max(0, Math.min(255, rgb[0] * f));
  d[i + 1] = Math.max(0, Math.min(255, rgb[1] * f));
  d[i + 2] = Math.max(0, Math.min(255, rgb[2] * f));
  d[i + 3] = 255;
}

const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** 512 px = 2,5 m: frodig sommergress med lysere og tørrere flekker og tette strå (de ekte stråene står oppå: world/meadow-grass.js). */
export function meadowGrass(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const patches = fbm(S, 3, 4, rand);
  const fine = fbm(S, 24, 3, rand);
  const green = [82, 132, 48];
  const dry = [140, 150, 72];
  pixelPass(ctx, S, (x, y, i, d) => {
    const p = patches[y * S + x];
    const col = mix(green, dry, smoothstep(0.55, 0.95, p) * 0.6);
    setRGB(d, i, col, 0.82 + 0.3 * fine[y * S + x] + (rand() - 0.5) * 0.12);
  });
  // Strå: korte, lyse og mørke streker i alle retninger.
  for (let k = 0; k < 15000; k++) {
    const [x, y] = [rand() * S, rand() * S];
    const a = -Math.PI / 2 + (rand() - 0.5) * 1.6;
    const len = 3 + rand() * 8;
    const light = rand() < 0.5;
    ctx.strokeStyle = light ? `rgba(172,208,98,${0.2 + rand() * 0.25})` : `rgba(30,62,18,${0.22 + rand() * 0.25})`;
    ctx.lineWidth = 0.6 + rand() * 0.7;
    wrapped(S, x, y, len, (cx, cy) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      ctx.stroke();
    });
  }
  return canvas;
}

/** 512 px = 2 m: lys grus med småstein i ulike farger, tettpakket. */
export function meadowGravel(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n1 = fbm(S, 6, 4, rand);
  pixelPass(ctx, S, (x, y, i, d) => setRGB(d, i, [178, 168, 150], 0.82 + 0.22 * n1[y * S + x] + (rand() - 0.5) * 0.18));
  const stones = [[196, 188, 172], [150, 140, 126], [210, 204, 192], [128, 120, 110], [184, 166, 140]];
  for (let k = 0; k < 2600; k++) {
    const [x, y] = [rand() * S, rand() * S];
    const r = 1.5 + rand() * 3.5;
    const c = stones[Math.floor(rand() * stones.length)];
    wrapped(S, x, y, r + 1, (cx, cy) => {
      ctx.fillStyle = 'rgba(60,52,44,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx + 0.8, cy + 0.9, r, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgb(${c.map((v) => Math.round(v * (0.9 + rand() * 0.2))).join(',')})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.8, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  return canvas;
}

/** 512 px = 2 m: liggende, hvitmalt trekledning (bord på 20 cm) med skyggefuge og litt slitt maling. */
export function sidingWhite(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const grain = fbm(S, 2, 4, rand, 0.5, 32);
  const dirt = fbm(S, 4, 3, rand);
  const board = S / 10;
  pixelPass(ctx, S, (x, y, i, d) => {
    const t = (y % board) / board;
    let f = 0.93 + 0.05 * grain[y * S + x] - 0.05 * smoothstep(0.6, 0.95, dirt[y * S + x]);
    f *= 1 - 0.1 * t; // hvert bord ligger skrått over det under: mørkere nederst
    if (t > 0.94) f *= 0.62; // skyggefugen
    setRGB(d, i, [238, 236, 228], f);
  });
  return canvas;
}

/** 512 px = 3 m: mørke, rektangulære takstein i forskjøvne rader; bare et svakt skjær av mose (tydelige flekker gjentok seg). */
export function roofShingles(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const rows = 16;
  const cols = 12;
  const tone = periodicNoise(cols * 2, rows, rand);
  const moss = fbm(S, 3, 4, rand);
  const n1 = fbm(S, 16, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const row = Math.floor((y / S) * rows);
    const shift = row % 2 ? 0.5 : 0;
    const cx = (x / S) * cols + shift;
    const ty = ((y / S) * rows) % 1;
    const tx = cx % 1;
    let f = 0.75 + 0.35 * tone(Math.floor(cx) * 2 + 0.5, row + 0.5) + 0.12 * n1[y * S + x];
    f *= 0.75 + 0.25 * ty; // hver stein ligger over den neste
    if (tx < 0.025 || tx > 0.975) f *= 0.5;
    if (ty > 0.95) f *= 0.45;
    const col = mix([86, 72, 70], [84, 88, 66], smoothstep(0.75, 1, moss[y * S + x]) * 0.35);
    setRGB(d, i, col, f);
  });
  return canvas;
}

/** 512 px = 2 m: lyse furugulvbord (14 cm) med forskjøvne skjøter og årer. */
export function floorboards(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const boards = 14;
  const grain = fbm(S, 2, 5, rand, 0.55, 40);
  const tone = periodicNoise(boards, 4, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const b = Math.floor((x / S) * boards);
    const ends = (b * 0.37) % 1; // skjøten i hvert bord
    const v = (y / S + ends) % 1;
    let f = 0.82 + 0.22 * tone(b + 0.5, v < 0.5 ? 0.5 : 2.5) + 0.12 * grain[y * S + x];
    const tx = ((x / S) * boards) % 1;
    if (tx < 0.04) f *= 0.6;
    if (v < 0.006 || (v > 0.5 && v < 0.506)) f *= 0.6;
    setRGB(d, i, [204, 162, 112], f);
  });
  return canvas;
}

/** 512 px = 1,2 m: blek, gammeldags tapet med smale striper og små blomster. */
export function wallpaperHome(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n1 = fbm(S, 4, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const s = (x % 64) / 64;
    const stripe = s < 0.08 ? 0.9 : 1;
    setRGB(d, i, [228, 220, 196], stripe * (0.95 + 0.06 * n1[y * S + x]));
  });
  for (let gx = 0; gx < 8; gx++) {
    for (let gy = 0; gy < 6; gy++) {
      const [x, y] = [gx * 64 + 36, gy * (S / 6) + (gx % 2 ? S / 12 : 0) + 20];
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = 'rgba(186,128,128,0.55)';
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.2, 2.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(140,150,90,0.6)';
      ctx.fillRect(x - 0.6, y + 5, 1.2, 9);
    }
  }
  return canvas;
}
