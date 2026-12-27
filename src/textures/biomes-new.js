// Teksturer for de fem nye biomene: T-banestasjonen (subway), arkadehallen (arcade), supermarkedet (supermarket),
// vinterhagen (conservatory) og kinosalen (cinema). Sømløse 512 px canvas-teksturer.
import { fbm, periodicNoise } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** T-banens blanke, hvite rektangulære metrofliser i forskjøvet forband, med mørke fuger og lett slitasje. */
export function subwayTile(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const [cols, rows] = [4, 8];
  const tone = periodicNoise(cols * 2, rows, rand);
  const grime = fbm(S, 12, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const row = Math.floor((y / S) * rows);
    const u = ((x / S) * cols + (row % 2) * 0.5) % cols;
    const col = Math.floor(u);
    const [fu, fv] = [u - col, (y / S) * rows - row];
    const grout = Math.min(fu, 1 - fu) * (S / cols) < 2.2 || Math.min(fv, 1 - fv) * (S / rows) < 2.0;
    const bevel = !grout && (fu < 0.04 || fv < 0.07 ? 1.04 : fu > 0.96 || fv > 0.93 ? 0.95 : 1);
    const k = y * S + x;
    const t = 0.93 + 0.08 * tone(col * 2 + (row % 2) + 0.5, row + 0.5) - 0.07 * grime[k];
    const f = grout ? 0.55 : t * bevel;
    d[i] = Math.min(255, 224 * f);
    d[i + 1] = Math.min(255, 230 * f);
    d[i + 2] = Math.min(255, 226 * f);
    d[i + 3] = 255;
  });
  return canvas;
}

/** Nedre vegg i T-banen: samme metrofliser, med et dempet mørkegrønt/turkis bånd øverst (klassisk stasjonsbånd). */
export function subwayStripe(rand) {
  const canvas = subwayTile(rand);
  const ctx = canvas.getContext('2d');
  const S = canvas.width;
  ctx.fillStyle = 'rgba(26, 98, 86, 0.78)';
  ctx.fillRect(0, 0, S, 64);
  ctx.fillStyle = 'rgba(210, 168, 42, 0.85)';
  ctx.fillRect(0, 64, S, 10);
  return canvas;
}

/** Plattformgulv i T-banen: mørk grå terrazzo/betong med skjøter og små korn. */
export function subwayPlatform(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const n = fbm(S, 24, 3, rand);
  const fine = fbm(S, 96, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const seam = x % 256 < 2 || y % 256 < 2;
    const f = (seam ? 0.76 : 0.92 + 0.14 * n[y * S + x] + 0.08 * (fine[y * S + x] - 0.5));
    d[i] = Math.min(255, 118 * f);
    d[i + 1] = Math.min(255, 122 * f);
    d[i + 2] = Math.min(255, 124 * f);
    d[i + 3] = 255;
  });
  for (let k = 0; k < 2200; k++) {
    ctx.fillStyle = k % 3 === 0 ? 'rgba(225,228,230,0.14)' : 'rgba(30,34,36,0.16)';
    ctx.fillRect(rand() * S, rand() * S, 2, 2);
  }
  return canvas;
}

/** Mørk akustikkhimling i arkadehallen, så LED-stripene og skjermene får rommet for seg selv. */
export function arcadeCeiling(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#181822';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = '#0e0e16';
  ctx.lineWidth = 3;
  for (let p = 0; p < S; p += 128) {
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(S, p); ctx.stroke();
  }
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.92 + rand() * 0.16));
  return canvas;
}

/** Supermarkedgulv: blank, lys linoleum/terrazzo i store ruter med fine spetter og svake skjøter. */
export function marketFloor(rand) {
  const S = 512;
  const T = S / 4;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#bcc2c4';
  ctx.fillRect(0, 0, S, S);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#e3e6e4' : '#d8dedd';
      ctx.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
    }
  }
  for (let k = 0; k < 2400; k++) {
    ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(70,84,88,0.08)';
    ctx.fillRect(rand() * S, rand() * S, 1.5, 1.5);
  }
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.97 + rand() * 0.06));
  return canvas;
}

/** Supermarkedvegg: ren, kjølig hvit butikkvegg med diskrete panel-skjøter, profilert rød/turkis stripe og sparkelist. */
export function marketWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#e7ebe8';
  ctx.fillRect(0, 0, S, S);
  // Vertikale butikkpanel-skjøter med svak høylys-/skyggekant.
  for (let x = 0; x < S; x += 128) {
    ctx.fillStyle = 'rgba(70,82,80,0.16)'; ctx.fillRect(x, 0, 2, S);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x + 2, 0, 2, S);
  }
  ctx.fillStyle = '#c84b44'; ctx.fillRect(0, 88, S, 16);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(0, 88, S, 2);
  ctx.fillStyle = 'rgba(40,12,10,0.22)'; ctx.fillRect(0, 104, S, 2);
  ctx.fillStyle = '#3b8c86'; ctx.fillRect(0, 108, S, 10);
  ctx.fillStyle = 'rgba(20,45,42,0.2)'; ctx.fillRect(0, 118, S, 2);
  ctx.fillStyle = '#cfd6d2'; ctx.fillRect(0, S - 36, S, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(0, S - 36, S, 2);
  const n = fbm(S, 16, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + n[y * S + x] * 0.08));
  return canvas;
}

/** Fuktig, mosegrodd skifer/stein i vinterhagen (mørkere og grønnere enn glassgårdens varme sandstein). */
export function mossStone(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const [cols, rows] = [3, 4];
  const tone = periodicNoise(cols * 2, rows, rand);
  const moss = fbm(S, 14, 3, rand);
  const grain = fbm(S, 64, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const row = Math.floor((y / S) * rows);
    const u = ((x / S) * cols + (row % 2) * 0.5) % cols;
    const col = Math.floor(u);
    const [fu, fv] = [u - col, (y / S) * rows - row];
    const grout = Math.min(fu, 1 - fu) * (S / cols) < 2.5 || Math.min(fv, 1 - fv) * (S / rows) < 2.5;
    const k = y * S + x;
    const t = 0.8 + 0.22 * tone(col * 2 + (row % 2) + 0.5, row + 0.5) + 0.08 * (grain[k] - 0.5);
    const m = grout ? 0.65 + 0.35 * moss[k] : Math.max(0, moss[k] - 0.58) * 1.4;
    const [r, g, b] = grout ? [66, 86, 62] : [116 * t, 124 * t, 118 * t];
    d[i] = Math.min(255, r * (1 - m * 0.5) + 52 * m);
    d[i + 1] = Math.min(255, g * (1 - m * 0.3) + 94 * m);
    d[i + 2] = Math.min(255, b * (1 - m * 0.5) + 50 * m);
    d[i + 3] = 255;
  });
  return canvas;
}

/** Vinterhagens frostede glasspaneler med profilerte mørkegrønne smijernssprosser og fuktig kondens. */
export function conservatoryWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const g = ctx.createLinearGradient(0, 0, 0, S);
  g.addColorStop(0, '#dde6dc'); g.addColorStop(0.6, '#d0dbd0'); g.addColorStop(1, '#bcc9bc');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 128) {
    ctx.fillStyle = '#253c31'; ctx.fillRect(x, 0, 8, S);
    ctx.fillStyle = 'rgba(220,238,225,0.22)'; ctx.fillRect(x + 8, 0, 2, S);
    ctx.fillStyle = 'rgba(18,32,26,0.2)'; ctx.fillRect(x + 125, 0, 3, S);
  }
  ctx.fillStyle = '#253c31';
  ctx.fillRect(0, 0, S, 10);
  ctx.fillRect(0, 252, S, 6);
  ctx.fillRect(0, S - 14, S, 14);
  const n = fbm(S, 16, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.9 + n[y * S + x] * 0.16));
  return canvas;
}

/** Kinosalens dype burgunderrøde teppe med dempet art-deco-rutenett. */
export function cinemaCarpet(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#7c2430';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(206, 150, 82, 0.46)';
  ctx.lineWidth = 3;
  const step = 64;
  for (let y = -step; y <= S + step; y += step) {
    for (let x = -step; x <= S + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 24); ctx.lineTo(x + 24, y);
      ctx.lineTo(x, y + 24); ctx.lineTo(x - 24, y);
      ctx.closePath(); ctx.stroke();
    }
  }
  const grain = fbm(S, 96, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.84 + grain[y * S + x] * 0.24 + (rand() - 0.5) * 0.14));
  return canvas;
}

/** Kinosalens mørke, rillede akustikkvegger i dyp rødbrun/kullgrå med profilert messinglist. */
export function cinemaWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#5a2a32';
  ctx.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x += 16) {
    ctx.fillStyle = '#351619'; ctx.fillRect(x, 0, 4, S);
    ctx.fillStyle = '#75404a'; ctx.fillRect(x + 4, 0, 3, S);
    ctx.fillStyle = '#643038'; ctx.fillRect(x + 7, 0, 5, S);
  }
  ctx.fillStyle = '#c49d5a'; ctx.fillRect(0, 319, S, 2);
  ctx.fillStyle = '#9c7a44'; ctx.fillRect(0, 321, S, 5);
  ctx.fillStyle = '#5a4320'; ctx.fillRect(0, 326, S, 3);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.94 + rand() * 0.12));
  return canvas;
}
