// Nivå 0: jevnt gult tapet og teppe med diskret tekstur. Standardhimlingen deles med
// andre temaer; Level 0 velger en egen, renere variant uten vannskader.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade, stainRing } from './paint.js';

// Tapetet: et blekt, litt grønnstikkent gult som på ekte Level 0-bilder, ikke oransjegull – lyset og fargebehandlingen
// (core/grades.js) gjør det varmt og mettet. Mønsteret er et fint trykk i striper (små ruter og prikker, knapt synlig på avstand)
// og tre baner per tekstur (1,6 m) med en svak skjøt og litt ulik nyanse, som tapet fra forskjellige ruller.
export const WALL = { mute: 0.55, gain: [0.92, 1, 1], bright: 0.93, print: 0.07, rolls: 3 }; // bright: sprettlyset (world/bounce.js) lyser dem opp

function wallPrint(ctx, S, alpha) {
  ctx.fillStyle = `rgba(110,104,50,${alpha})`;
  for (let i = 0; i < 16; i++) {
    if (i % 2) continue; // trykket står i annenhver stripe
    for (let row = 0; row < 32; row++) {
      const [cx, cy] = [i * 32 + 16, row * 16 + 8];
      ctx.beginPath(); // en liten rute på høykant
      ctx.moveTo(cx, cy - 3.5);
      ctx.lineTo(cx + 2.5, cy);
      ctx.lineTo(cx, cy + 3.5);
      ctx.lineTo(cx - 2.5, cy);
      ctx.fill();
    }
  }
  ctx.fillStyle = `rgba(110,104,50,${alpha * 0.6})`;
  for (let i = 1; i < 16; i += 2) for (let row = 0; row < 32; row++) ctx.fillRect(i * 32 + 15, row * 16 + 7, 2, 2); // prikker i de andre
}

export function wallpaperYellow(rand, base = '#d9bd5e') {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = tone(base, WALL);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 16; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,250,200,0.05)';
      ctx.fillRect(i * 32, 0, 32, S);
    }
    ctx.fillStyle = 'rgba(110,104,50,0.05)';
    ctx.fillRect(i * 32, 0, 1, S);
  }
  wallPrint(ctx, S, WALL.print);
  // Banene har samme nyanse: med en egen nyanse per bane (±1,25 %) ble det harde, loddrette kanter oppover veggene. Bare skjøten.
  const roll = S / WALL.rolls;
  const paper = fbm(S, 4, 4, rand);
  const mottle = fbm(S, 16, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const seam = Math.abs(x - Math.round(x / roll) * roll) < 0.75 ? -0.035 : 0; // skjøten mellom banene
    const f = 0.99 + seam + 0.04 * (paper[y * S + x] - 0.5) +
      0.015 * (mottle[y * S + x] - 0.5) + (rand() - 0.5) * 0.018;
    shade(d, i, f);
  });
  return canvas;
}

// Teppet er et tettvevd kommersielt løkketeppe (Berber-type) med flerfarget melert garn (lyse, mellomgule og
// mørkebrune løkker) og merkbar luv-struktur, basert på en dempet varm tone så romlyset ikke gjør det oransje.
export const CARPET = {
  mute: 0.65,
  gain: [0.94, 1, 1],
  bright: 1.15,
  grain: 0.08, // fint fiberkorn i garnet
  tufts: 0.22, // melert løkke-kontrast (lyse/mørke garntuster)
  pile: 0.045, // myk, stor-skala luv-variasjon (ingen flekker)
};

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbHex = (c) => `#${c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

/** En farge (#rrggbb) med metningen ganget med k (mot gråtonen med samme lyshet). */
export function mute(hex, k = CARPET.mute) {
  const c = hexRgb(hex);
  const luma = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return rgbHex(c.map((v) => luma + (v - luma) * k));
}

/** En farge dempet (mute), dratt fra oransje mot grønngult (gain) og lysnet (bright). */
export function tone(hex, { mute: k, gain, bright }) {
  return rgbHex(hexRgb(mute(hex, k)).map((v, i) => v * gain[i] * bright));
}

/** Teppefargen fra temaets/variantens farge. */
export const carpetTone = (hex) => tone(hex, CARPET);

export function carpetDamp(rand, base = '#b4a374') { // tettvevd løkketeppe (Berber) med melert garn og tydelig luv
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const [br, bg, bb] = hexRgb(carpetTone(base));
  ctx.fillStyle = carpetTone(base);
  ctx.fillRect(0, 0, S, S);
  const pile = fbm(S, 3, 3, rand); // stor-skala luv-retning og dempet trafikkslitasje
  const med = fbm(S, 24, 2, rand); // mellomskala garnvariasjon
  // Forhåndsberegnet løkke-rutenett (128 × 128 løkker over 512 px = 4 px per garntust, med forskutt rad og farge-melering).
  const G = 128;
  const loopShade = new Float32Array(G * G);
  const loopWarm = new Float32Array(G * G);
  for (let k = 0; k < G * G; k++) {
    const r = rand();
    // 3-tonet melering: ~22 % mørkebrune tuster, ~20 % lyse havre-tuster, resten varm mellomtone.
    loopShade[k] = r < 0.22 ? 0.74 + rand() * 0.12 : r > 0.8 ? 1.12 + rand() * 0.1 : 0.92 + rand() * 0.16;
    loopWarm[k] = (rand() - 0.5) * 0.09; // subtil rød/blå-forskjell mellom garntrådene
  }
  const { grain, tufts, pile: blotch } = CARPET;
  const step = S / G;
  pixelPass(ctx, S, (x, y, i, d) => {
    const row = Math.floor(y / step) & (G - 1);
    const sx = (x + (row & 1) * (step * 0.5)) % S; // halv-løkke forskyvning annenhver rad (vevd struktur)
    const col = Math.floor(sx / step) & (G - 1);
    const lx = (sx / step) - Math.floor(sx / step); // 0..1 innenfor løkken
    const ly = (y / step) - Math.floor(y / step);
    // Avrundet løkke-kuppel: lysere på toppen av løkken, mørkere i glippen mellom tustene (gir skarpt høydekart).
    const dx = (lx - 0.5) * 2;
    const dy = (ly - 0.5) * 2;
    const dome = Math.max(0, 1 - (dx * dx * 0.85 + dy * dy * 1.15));
    const idx = row * G + col;
    const melange = 1 + (loopShade[idx] - 1) * (tufts / 0.22);
    const crown = 0.86 + 0.24 * Math.sqrt(dome);
    const drift = 1 + (pile[y * S + x] - 0.5) * blotch * 2 + (med[y * S + x] - 0.5) * 0.09 + (rand() - 0.5) * grain;
    const f = melange * crown * drift;
    const w = loopWarm[idx];
    d[i] = Math.max(0, Math.min(255, Math.round(br * f * (1 + w))));
    d[i + 1] = Math.max(0, Math.min(255, Math.round(bg * f * (1 + w * 0.35))));
    d[i + 2] = Math.max(0, Math.min(255, Math.round(bb * f * (1 - w * 0.9))));
  });
  return canvas;
}

export function ceilingTiles(rand, { clean = false, base = clean ? '#e3dfcf' : '#d8d2b8', grid = clean ? '#f1eee3' : '#ebe8dd' } = {}) {
  const S = 512;
  const T = 256;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, S, S);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const alpha = clean ? 0.025 : 0.05;
      ctx.fillStyle = rand() < 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(tx * T, ty * T, T, T);
      if (!clean && rand() < 0.3) {
        stainRing(ctx, S, tx * T + 60 + rand() * 136, ty * T + 60 + rand() * 136, 25 + rand() * 40, '150,120,60', 0.1);
      }
    }
  }
  for (let k = 0; k < (clean ? 2600 : 9000); k++) {
    ctx.fillStyle = `rgba(80,74,60,${clean ? 0.08 + rand() * 0.08 : 0.2 + rand() * 0.25})`;
    ctx.fillRect(rand() * S, rand() * S, rand() < 0.3 ? 2 : 1, 1);
  }
  ctx.strokeStyle = clean ? 'rgba(100,95,80,0.09)' : 'rgba(100,95,80,0.22)';
  ctx.lineWidth = 1;
  for (let k = 0; k < (clean ? 40 : 160); k++) {
    let x = rand() * S;
    let y = rand() * S;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4 + rand() * 4; s++) {
      x += (rand() - 0.5) * 6;
      y += (rand() - 0.5) * 6;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const n = fbm(S, 4, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.96 + 0.06 * n[y * S + x] + (rand() - 0.5) * 0.03));
  for (const e of [0, T, S]) {
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(e + 4, 0, 2, S);
    ctx.fillRect(e - 6, 0, 2, S);
    ctx.fillRect(0, e + 4, S, 2);
    ctx.fillRect(0, e - 6, S, 2);
  }
  ctx.fillStyle = grid;
  for (const e of [0, T, S]) {
    ctx.fillRect(e - 4, 0, 8, S);
    ctx.fillRect(0, e - 4, S, 8);
  }
  return canvas;
}

// Himlingen: gulnet, men blekere enn veggene (lyset gjør den varm), ikke oransje.
export const CEILING = { mute: 0.4, gain: [0.93, 1, 1], bright: 1.04 };

export function levelZeroCeiling(rand) {
  return ceilingTiles(rand, { clean: true, base: tone('#dec97c', CEILING), grid: tone('#e8d693', CEILING) });
}
