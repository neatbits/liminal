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

/** 512 px = 2 m: værbitt park-asfalt / mørk gangsti med fin steinaggregat, svak slitasje og små sprekker. */
export function meadowGravel(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const patch = fbm(S, 3, 4, rand);
  const grit = fbm(S, 28, 3, rand);
  const moss = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const p = patch[y * S + x];
    const g = grit[y * S + x];
    // Kjølig, værbitt skifergrå asfalt med litt varmere mineralslitasje i partier.
    const base = mix([74, 76, 80], [96, 94, 88], smoothstep(0.42, 0.85, p) * 0.65);
    const col = mix(base, [68, 76, 56], smoothstep(0.76, 0.96, moss[y * S + x]) * 0.25);
    setRGB(d, i, col, 0.82 + 0.28 * g + (rand() - 0.5) * 0.14);
  });
  // Fint mineral-tilslag (lyse og mørke småkorn som i ekte gammel gangsti-asfalt).
  const specks = [[138, 136, 130], [108, 108, 106], [46, 48, 52], [156, 150, 138], [62, 64, 66]];
  for (let k = 0; k < 5200; k++) {
    const [x, y] = [rand() * S, rand() * S];
    const r = 0.6 + rand() * 1.4;
    const c = specks[Math.floor(rand() * specks.length)];
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.35 + rand() * 0.45})`;
    ctx.fillRect(x, y, r, r);
  }
  // Et par fine, naturlige aldringssprekker i asfalten.
  ctx.strokeStyle = 'rgba(28,30,34,0.42)';
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 4; k++) {
    let x = rand() * S, y = rand() * S;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      x += (rand() - 0.5) * 18;
      y += 6 + rand() * 14;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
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
