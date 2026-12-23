// Leketøysbutikken (teppe med veier og klosser, stjernehimmel på veggen, skyer i taket) og herreklærne (sildebeinsparkett og
// mørkegrønt, stripet tapet) i kjøpesenteret. Resten av butikkene: boutique.js.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade, wrapped, blotch } from './paint.js';
import { grained, stripes } from './boutique.js';

const TOYS = ['#dc756b', '#f3cd78', '#76a8d4', '#8abf8a', '#ecae7c'];

function star(ctx, x, y, r, color, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let p = 0; p < 10; p++) {
    const a = turn + (p * Math.PI) / 5 - Math.PI / 2, rr = p % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** Blått teppe strødd med sirkler, trekanter, firkanter og stjerner i lekefarger. */
export function toyCarpet(rand) {
  const S = 768, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#86a9cf';
  ctx.fillRect(0, 0, S, S);
  const cell = S / 6;
  for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) {
    const x = (k + 0.3 + rand() * 0.4) * cell, y = (j + 0.3 + rand() * 0.4) * cell;
    const r = 20 + rand() * 16, turn = rand() * Math.PI, color = TOYS[(k + j * 2) % TOYS.length];
    if (color === '#76a8d4' && (k + j) % 3 === 2) continue;
    wrapped(S, x, y, r * 1.5, (cx, cy) => {
      ctx.fillStyle = color;
      const shape = (k * 2 + j) % 4;
      if (shape === 0) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }
      else if (shape === 1) star(ctx, cx, cy, r * 1.2, color, turn);
      else {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(turn);
        if (shape === 2) ctx.fillRect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
        else { ctx.beginPath(); ctx.moveTo(0, -r * 1.1); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
    });
  }
  const pile = fbm(S, 96, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.86 + pile[y * S + x] * 0.2 + (rand() - 0.5) * 0.18));
  return canvas;
}

/** Solgul vegg med hvite og oransje stjerner. */
export function toyWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#f5e0a4';
  ctx.fillRect(0, 0, S, S);
  for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
    const x = k * 128 + 64 + (j % 2) * 64, y = j * 128 + 64;
    wrapped(S, x, y, 40, (cx, cy) => star(ctx, cx, cy, (k + j) % 3 ? 17 : 28, (k + j) % 3 ? '#fdf4d6' : '#edb277', (k - j) * 0.2));
  }
  grained(ctx, S, rand, { soft: 0.05, noise: 0.025 });
  return canvas;
}

/** Brystningen: malte klosser side om side i lekefarger. */
export function toyPanel(rand) {
  const S = 512, W = S / 5, { canvas, ctx } = makeCanvas(S);
  for (let k = 0; k < 5; k++) {
    ctx.fillStyle = TOYS[k];
    ctx.fillRect(k * W, 0, W + 1, S);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(k * W, 0, 5, S);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect((k + 1) * W - 5, 0, 5, S);
  }
  grained(ctx, S, rand, { soft: 0.05, noise: 0.03 });
  return canvas;
}

/** Himlingen: malt sommerhimmel med skyer. */
export function toyCeiling(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#acd0e8';
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 7; k++) {
    const x = rand() * S, y = rand() * S;
    for (let p = 0; p < 9; p++) blotch(ctx, S, x + (rand() - 0.5) * 130, y + (rand() - 0.5) * 40, 26 + rand() * 30, 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)');
  }
  grained(ctx, S, rand, { soft: 0.03, noise: 0.015 });
  return canvas;
}

/** Sildebeinsparkett i mørk eik: staver på 1 × 4 felt, annenhver liggende og stående, sømløst. */
export function tailorFloor(rand) {
  const S = 512, U = S / 8, { canvas, ctx } = makeCanvas(S);
  const tones = ['#a27a56', '#b0865f', '#946d4b', '#a87f58', '#9b7450'];
  ctx.fillStyle = '#5c432e';
  ctx.fillRect(0, 0, S, S);
  const plank = (x, y, w, h) => {
    const color = tones[Math.floor(rand() * tones.length)];
    const marks = Array.from({ length: 7 }, () => rand());
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox > S || y + oy > S || x + ox + w < 0 || y + oy + h < 0) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + ox + 1, y + oy + 1, w - 2, h - 2);
      ctx.fillStyle = 'rgba(40,22,10,0.22)'; // årene langs staven
      for (const m of marks) w > h ? ctx.fillRect(x + ox + 2, y + oy + 3 + m * (h - 6), w - 4, 1) : ctx.fillRect(x + ox + 3 + m * (w - 6), y + oy + 2, 1, h - 4);
    }
  };
  // Rad j flyttes ett felt: en liggende stav på fire felt og så en stående på fire, periode åtte.
  for (let j = 0; j < 8; j++) {
    plank(j * U, j * U, 4 * U, U);
    plank((j + 4) * U % S, (j - 3) * U, U, 4 * U);
  }
  grained(ctx, S, rand, { period: 8, soft: 0.1, noise: 0.05 });
  return canvas;
}

/** Herreklærne: flaskegrønt tapet med smale striper og en tynn gullstrek. */
export function tailorWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  stripes(ctx, S, 16, ['#54745f', '#5e7f69']);
  ctx.fillStyle = 'rgba(190,156,92,0.55)';
  for (let k = 0; k < 8; k++) ctx.fillRect(k * 64 + 31, 0, 2, S);
  grained(ctx, S, rand, { period: 8, soft: 0.07, noise: 0.03 });
  return canvas;
}

/** Platebutikken: varmt 70-/80-talls terrazzogulv i krem og brent terrakotta med små okergule og mørke spetter. */
export function recordFloor(rand) {
  const S = 512, cells = 4, T = S / cells, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#4e372c';
  ctx.fillRect(0, 0, S, S);
  const specks = ['#d89b44', '#b85c38', '#332520', '#efe3cb', '#8d6245'];
  for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const warm = (x + y) % 2 === 0;
    ctx.fillStyle = warm ? '#e5d4b6' : '#c78b62';
    ctx.fillRect(x * T + 2, y * T + 2, T - 4, T - 4);
    // Liten innfelt diamant i midten av hver flis for retro platestemning.
    ctx.fillStyle = warm ? '#d89b44' : '#3d2a22';
    ctx.beginPath();
    const cx = x * T + T / 2, cy = y * T + T / 2, r = 13;
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  }
  for (let k = 0; k < 260; k++) {
    ctx.fillStyle = specks[Math.floor(rand() * specks.length)];
    const x = rand() * S, y = rand() * S, w = 2 + rand() * 5, h = 2 + rand() * 5;
    ctx.fillRect(x, y, w, h);
  }
  grained(ctx, S, rand, { period: 10, soft: 0.07, noise: 0.03 });
  return canvas;
}

/** Platebutikken: varm oker- og terrakottatapet med brede 70-talls vinylbånd og mørke espressostriper. */
export function recordWall(rand) {
  const S = 512, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#d48d46';
  ctx.fillRect(0, 0, S, S);
  // Horisontale retro-bånd i oker, krem, brent oransje og dyp espresso (sømløst vertikalt og horisontalt).
  const bands = [
    [0, 56, '#c86f40'], [56, 10, '#3a2720'], [66, 38, '#e8c488'], [104, 14, '#b85636'],
    [118, 92, '#d8964a'], [210, 8, '#f0e2c6'], [218, 12, '#3a2720'], [230, 26, '#c96d3f'],
    [256, 56, '#c86f40'], [312, 10, '#3a2720'], [322, 38, '#e8c488'], [360, 14, '#b85636'],
    [374, 92, '#d8964a'], [466, 8, '#f0e2c6'], [474, 12, '#3a2720'], [486, 26, '#c96d3f'],
  ];
  for (const [y, h, c] of bands) {
    ctx.fillStyle = c;
    ctx.fillRect(0, y, S, h);
  }
  // Svak vertikal vevstruktur så tapeten føles taktil.
  for (let x = 0; x < S; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,245,220,0.06)' : 'rgba(38,24,18,0.06)';
    ctx.fillRect(x, 0, 2, S);
  }
  grained(ctx, S, rand, { period: 10, soft: 0.07, noise: 0.03 });
  return canvas;
}

/** Platebutikken: mørk valnøtt spilevegg (akustikkpanel) med dype skyggefuger nederst på veggen. */
export function recordPanel(rand) {
  const S = 512, slats = 16, W = S / slats, { canvas, ctx } = makeCanvas(S);
  const woods = ['#6b452f', '#784e36', '#5e3c28', '#734a32'];
  ctx.fillStyle = '#1f1511'; // mørk akustikkfilt bak spilene
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < slats; k++) {
    const x = k * W + 4, sw = W - 8;
    ctx.fillStyle = woods[k % woods.length];
    ctx.fillRect(x, 0, sw, S);
    ctx.fillStyle = 'rgba(255,232,196,0.16)';
    ctx.fillRect(x, 0, 2, S);
    ctx.fillStyle = 'rgba(20,10,6,0.28)';
    ctx.fillRect(x + sw - 2, 0, 2, S);
    for (let g = 0; g < 4; g++) {
      ctx.fillStyle = 'rgba(36,20,12,0.18)';
      ctx.fillRect(x + 3 + Math.floor(rand() * (sw - 6)), 0, 1, S);
    }
  }
  grained(ctx, S, rand, { period: 8, soft: 0.06, noise: 0.03 });
  return canvas;
}

/** Klokke- og gullsmedbutikken: mørkeblå og elfenbenshvit marmorflis med tynne gullinlegg. */
export function jewelFloor(rand) {
  const S = 512, N = 4, T = S / N, { canvas, ctx } = makeCanvas(S);
  const ivory = ['#efe8dc', '#f4efe4', '#e8e0d2'], navy = ['#202e4c', '#1a2742', '#263659'];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dark = (x + y) % 2 === 1;
    ctx.fillStyle = (dark ? navy : ivory)[Math.floor(rand() * 3)];
    ctx.fillRect(x * T, y * T, T, T);
    ctx.strokeStyle = 'rgba(216,180,92,0.55)'; ctx.lineWidth = 2;
    ctx.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2);
    // Svake marmorårer.
    ctx.strokeStyle = dark ? 'rgba(220,210,190,0.12)' : 'rgba(40,54,84,0.11)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x * T + rand() * T, y * T);
    ctx.quadraticCurveTo(x * T + T / 2, y * T + T / 2, x * T + rand() * T, (y + 1) * T);
    ctx.stroke();
    // Liten gyllen stjernerute i midten av de mørke flisene.
    if (dark) {
      const cx = x * T + T / 2, cy = y * T + T / 2, r = 11;
      ctx.fillStyle = '#c8a354'; ctx.beginPath();
      ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
      ctx.closePath(); ctx.fill();
    }
  }
  grained(ctx, S, rand, { period: 10, soft: 0.06, noise: 0.025 });
  return canvas;
}

/** Klokke- og gullsmedbutikken: dyp midnattsblå silketapet med fine gullruter i art deco-stil. */
export function jewelWall(rand) {
  const S = 512, step = 64, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#1d2b48';
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? 'rgba(255,244,214,0.035)' : 'rgba(8,12,24,0.06)';
    ctx.fillRect(x, 0, 8, S);
  }
  ctx.strokeStyle = 'rgba(222,188,104,0.34)'; ctx.lineWidth = 1.4;
  for (let y = 0; y < S; y += step) for (let x = 0; x < S; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + step / 2, y + 6); ctx.lineTo(x + step - 6, y + step / 2);
    ctx.lineTo(x + step / 2, y + step - 6); ctx.lineTo(x + 6, y + step / 2);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = 'rgba(232,202,126,0.45)';
    ctx.fillRect(x + step / 2 - 2, y + step / 2 - 2, 4, 4);
  }
  grained(ctx, S, rand, { period: 10, soft: 0.06, noise: 0.025 });
  return canvas;
}

/** Klokke- og gullsmedbutikken: dyp blå brystningspanel med innfelt gullramme nederst på veggen. */
export function jewelPanel(rand) {
  const S = 512, N = 2, W = S / N, { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#18243d';
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < N; k++) {
    const x = k * W + 22, w = W - 44;
    ctx.fillStyle = '#203052'; ctx.fillRect(x, 34, w, S - 68);
    ctx.strokeStyle = '#d4b05c'; ctx.lineWidth = 4; ctx.strokeRect(x, 34, w, S - 68);
    ctx.strokeStyle = 'rgba(240,214,136,0.45)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 12, 46, w - 24, S - 92);
  }
  grained(ctx, S, rand, { period: 8, soft: 0.06, noise: 0.025 });
  return canvas;
}
