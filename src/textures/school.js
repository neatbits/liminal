// Teksturer for skolen og sykehuset: flekket linoleum, 512 px porøse murblokker, skarpe metallskap,
// vokset sykehusvinyl og nedre sykehusvegg med støtlist (bumper rail).
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** Linoleumsfliser på 30 cm (8 per 2,4 m) med fine flekker; hver fjerde rad i en mørkere tone. */
export function schoolFloor(rand) {
  const S = 512;
  const T = S / 8;
  const { canvas, ctx } = makeCanvas(S);
  for (let j = 0; j < 8; j++) {
    for (let i = 0; i < 8; i++) {
      const dark = j % 4 === 3 ? 0.88 : 1;
      const v = Math.round((206 + (rand() - 0.5) * 6) * dark);
      ctx.fillStyle = `rgb(${v},${v - 2},${v - 12})`;
      ctx.fillRect(i * T, j * T, T, T);
    }
  }
  for (let k = 0; k < 5000; k++) {
    ctx.fillStyle = rand() < 0.5 ? 'rgba(90,85,75,0.35)' : 'rgba(255,255,250,0.35)';
    ctx.fillRect(rand() * S, rand() * S, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  ctx.strokeStyle = 'rgba(70,65,55,0.25)';
  for (let k = 0; k <= 8; k++) {
    ctx.beginPath();
    ctx.moveTo(k * T + 0.5, 0); ctx.lineTo(k * T + 0.5, S);
    ctx.moveTo(0, k * T + 0.5); ctx.lineTo(S, k * T + 0.5);
    ctx.stroke();
  }
  const n = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.97 + (n[y * S + x] - 0.5) * 0.08));
  ctx.strokeStyle = 'rgba(62,57,48,0.09)';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 85; k++) {
    const x = rand() * S, y = rand() * S;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3 + rand() * 12, y + rand() * 3); ctx.stroke();
  }
  return canvas;
}

/** 512 px malte murblokker (40 × 20 cm, forskjøvet) med fasede mørtelfuger og porøs betongstruktur. */
export function blockWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#aba492'; // recessed mortar bed
  ctx.fillRect(0, 0, S, S);
  const bw = S / 2, bh = S / 8;
  for (let j = 0; j < 8; j++) {
    for (let i = -1; i < 3; i++) {
      const x = i * bw + (j % 2 ? bw / 2 : 0), y = j * bh;
      const v = 228 + Math.round((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${v},${v - 4},${v - 20})`;
      ctx.fillRect(x + 4, y + 4, bw - 8, bh - 8);
      // Beveled mortar shadow (top/left highlight, bottom/right shadow)
      ctx.fillStyle = 'rgba(255,252,240,0.34)';
      ctx.fillRect(x + 4, y + 4, bw - 8, 2);
      ctx.fillRect(x + 4, y + 4, 2, bh - 8);
      ctx.fillStyle = 'rgba(70,64,52,0.28)';
      ctx.fillRect(x + 4, y + bh - 6, bw - 8, 2);
      ctx.fillRect(x + bw - 6, y + 4, 2, bh - 8);
    }
  }
  // Porous CMU concrete grain and tiny air-bubble pitting under paint
  const coarse = fbm(S, 32, 3, rand);
  const fine = fbm(S, 96, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    const pit = rand() < 0.014 ? 0.86 : 1;
    shade(d, i, pit * (0.95 + (coarse[k] - 0.5) * 0.1 + (fine[k] - 0.5) * 0.08));
  });
  return canvas;
}

/** Sage-painted lower classroom walls, using the same 512 px block joints and pores as the upper wall. */
export function schoolPaint(rand, color = '#adc1b0') {
  const canvas = blockWall(rand);
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-over';
  return canvas;
}

/** 512 × 768 metallskap: fire dører à 30 cm med skarpe lufteriller, hengsler, låshasp og nummerskilt. */
export function lockers(rand) {
  const W = 512, H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const dw = W / 4;
  ctx.fillStyle = '#253036';
  ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 4; k++) {
    const x = k * dw;
    const v = (rand() - 0.5) * 10;
    ctx.fillStyle = `rgb(${62 + v},${120 + v},${132 + v})`;
    ctx.fillRect(x + 4, 8, dw - 8, H - 16);
    const steel = ctx.createLinearGradient(x, 0, x + dw, 0);
    steel.addColorStop(0, 'rgba(0,15,25,0.34)');
    steel.addColorStop(0.08, 'rgba(255,255,255,0.2)');
    steel.addColorStop(0.84, 'rgba(255,255,255,0)');
    steel.addColorStop(1, 'rgba(0,15,25,0.3)');
    ctx.fillStyle = steel;
    ctx.fillRect(x + 4, 8, dw - 8, H - 16);
    // Recessed door perimeter bevel + hinges on left edge
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 7, 11, dw - 14, H - 22);
    ctx.fillStyle = '#405056';
    for (const hy of [96, 360, 640]) ctx.fillRect(x + 3, hy, 5, 28);
    // Stamped louver vents (top & bottom) with dark slot + metallic lip highlight
    for (const top of [40, H - 140]) {
      for (let s = 0; s < 6; s++) {
        const sy = top + s * 16;
        ctx.fillStyle = 'rgba(12,20,25,0.78)';
        ctx.fillRect(x + 26, sy, dw - 52, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 26, sy + 6, dw - 52, 2);
      }
    }
    // Recessed chrome handle pocket + padlock loop
    ctx.fillStyle = '#1e282d';
    ctx.fillRect(x + dw - 36, H * 0.45, 22, 68);
    ctx.fillStyle = '#c4cbcd';
    ctx.fillRect(x + dw - 32, H * 0.46, 14, 54);
    ctx.fillStyle = '#333d42';
    ctx.fillRect(x + dw - 28, H * 0.48, 6, 22);
    // Riveted number plate
    ctx.fillStyle = '#ece8dc';
    ctx.fillRect(x + dw / 2 - 20, 150, 40, 22);
    ctx.strokeStyle = 'rgba(20,30,34,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + dw / 2 - 20, 150, 40, 22);
    ctx.fillStyle = '#2d373a';
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(101 + k), x + dw / 2, 166);
  }
  return canvas;
}

/** 512 px vokset sykehus-vinylbelegg i blek grønnblå, med sveisefuger, fine flis-spetter og svak slitasje. */
export function wardFloor(rand, color = '#b9cfc8') {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);
  for (let k = 0; k < 4800; k++) {
    ctx.fillStyle = k % 3 === 0 ? 'rgba(65,98,90,0.26)' : k % 3 === 1 ? 'rgba(255,255,255,0.34)' : 'rgba(130,155,148,0.2)';
    ctx.fillRect(rand() * S, rand() * S, 1 + rand() * 2, 1 + rand() * 2);
  }
  // Heat-welded vinyl sheet seams (every 1 m along z) with slight bead highlight
  for (const y of [0, S / 2]) {
    ctx.fillStyle = 'rgba(55,78,72,0.42)';
    ctx.fillRect(0, y, S, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, y + 3, S, 1.5);
  }
  const n = fbm(S, 6, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.965 + (n[y * S + x] - 0.5) * 0.08));
  return canvas;
}

/** 512 px nedre sykehusvegg (0–0,95 m) med panel-skjøter, støtlist (bumper rail) i bårehøyde og svak sokkel. */
export function wardMint(rand, color = '#9fc9b6') {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, S, S);
  // Subtle vertical vinyl-panel seams (every 1 m)
  for (const x of [0, S / 2]) {
    ctx.fillStyle = 'rgba(35,62,54,0.18)'; ctx.fillRect(x, 0, 2, S);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 2, 0, 1.5, S);
  }
  // Built-in hospital crash / bumper rail near top of wainscot (y = 56..114 px)
  ctx.fillStyle = 'rgba(25,45,40,0.24)'; ctx.fillRect(0, 114, S, 10); // drop shadow under rail
  ctx.fillStyle = 'rgba(255,255,255,0.26)'; ctx.fillRect(0, 56, S, 58); // light satin rail body
  ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.fillRect(0, 56, S, 4); // top bevel highlight
  ctx.fillStyle = 'rgba(35,55,50,0.26)'; ctx.fillRect(0, 82, S, 5); // center rubber bumper groove
  ctx.fillStyle = 'rgba(25,45,40,0.22)'; ctx.fillRect(0, 110, S, 4); // bottom edge
  // Subtle coved rubber floor baseboard at bottom (0..44 px from bottom)
  ctx.fillStyle = 'rgba(30,48,44,0.22)'; ctx.fillRect(0, S - 44, S, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, S - 44, S, 2);
  // Faint stretcher/wheelchair scuff marks
  ctx.strokeStyle = 'rgba(40,52,48,0.1)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 18; k++) {
    const sx = rand() * S, sy = 150 + rand() * 240;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 14 + rand() * 34, sy + (rand() - 0.5) * 6); ctx.stroke();
  }
  const n = fbm(S, 16, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.965 + (n[y * S + x] - 0.5) * 0.06));
  return canvas;
}
