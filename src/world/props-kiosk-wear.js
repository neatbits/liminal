// Slitasje og de nøkterne flatene på kiosken (props-kiosk.js): faste tilfeldige tall, skitt, riper og rennende striper, og
// teksturene for flisene inne, rullegitteret og stålet. Lyset fra lyspanelet inne er malt inn i flisene (lyst øverst, mørkere
// ned mot gulvet), siden de lyser av seg selv. Gjenstandsshaderen bruker ikke texture.repeat: antall fliser og lameller tegnes
// i teksturen, eller UV-ene skaleres (scaleUv).
import * as THREE from 'three';

export function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Faste «tilfeldige» tall i [0, 1) fra et frø, så kiosken ser lik ut hver gang. */
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** Små flekker: støv, fluer i lyskassen, matrester. */
export function speckle(ctx, rand, n, [x0, y0, w, h], color, size = 2) {
  ctx.fillStyle = color;
  for (let k = 0; k < n; k++) {
    const r = size * (0.4 + rand());
    ctx.beginPath();
    ctx.ellipse(x0 + rand() * w, y0 + rand() * h, r, r * (0.6 + rand() * 0.6), rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Skitt som har rent nedover fra en kant (y0) – svake, ujevne striper. */
export function streaks(ctx, rand, n, [x0, y0, w, h], alpha = 0.08) {
  for (let k = 0; k < n; k++) {
    const x = x0 + rand() * w, len = h * (0.2 + rand() * 0.8), wide = 1 + rand() * 4;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + len);
    g.addColorStop(0, `rgba(40,32,20,${alpha * (0.5 + rand())})`);
    g.addColorStop(1, 'rgba(40,32,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, wide, len);
  }
}

/** Riper og skrubbmerker: korte, skrå streker (skosåler nederst på disken, tralle mot gitteret). */
export function scuffs(ctx, rand, n, [x0, y0, w, h], color = 'rgba(30,28,24,0.18)') {
  ctx.strokeStyle = color;
  for (let k = 0; k < n; k++) {
    const x = x0 + rand() * w, y = y0 + rand() * h, len = 6 + rand() * 30;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rand() - 0.5) * len * 0.3);
    ctx.stroke();
  }
}

/** Mørkere mot kantene, som en flate som får lys fra midten. */
export function vignette(ctx, w, h, amount = 0.35, cx = w / 2, cy = h / 2) {
  const g = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.2, cx, cy, Math.hypot(w, h) * 0.6);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${amount})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** Skalerer UV-ene, så en tekstur med RepeatWrapping gjentas (texture.repeat virker ikke i gjenstandsshaderen). */
export function scaleUv(g, su, sv) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

/**
 * Hvite fliser (cols × rows) med grå fuger som har gulnet, litt ulik glasur per flis, fettstriper og lyset fra taket:
 * lyst øverst, mørkere nedover. Lyser av seg selv (unlit), så lyset må stå i bildet.
 */
export function tileTexture(cols, rows, seed, falloff = 0.45) {
  const rand = rng(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b9b7a8';
    ctx.fillRect(0, 0, w, h);
    const tw = w / cols, th = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = 218 + Math.round(rand() * 12);
      ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v - 8})`;
      ctx.fillRect(i * tw + 1, j * th + 1, tw - 2, th - 2);
      if (rand() < 0.04) { // en sprukket flis
        ctx.strokeStyle = 'rgba(70,70,60,0.5)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(i * tw + rand() * tw, j * th + 2);
        ctx.lineTo(i * tw + rand() * tw, j * th + th - 2);
        ctx.stroke();
      }
    }
    streaks(ctx, rand, 26, [0, h * 0.45, w, h * 0.55], 0.1);
    speckle(ctx, rand, 60, [0, h * 0.55, w, h * 0.45], 'rgba(90,70,40,0.18)', 2.5);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,248,0.06)');
    g.addColorStop(0.35, 'rgba(0,0,0,0.08)');
    g.addColorStop(1, `rgba(10,14,8,${falloff})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Rullegitteret: lameller (8 per 0,6 m, gjentas med scaleUv) i galvanisert stål, med striper, riper og litt rust. */
export function shutterTexture(seed) {
  const rand = rng(seed);
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    const n = 8, sh = h / n;
    for (let k = 0; k < n; k++) {
      const g = ctx.createLinearGradient(0, k * sh, 0, (k + 1) * sh);
      g.addColorStop(0, '#8c8f8e');
      g.addColorStop(0.45, '#b4b7b5');
      g.addColorStop(0.8, '#9a9d9b');
      g.addColorStop(1, '#5e6160');
      ctx.fillStyle = g;
      ctx.fillRect(0, k * sh, w, sh);
    }
    streaks(ctx, rand, 30, [0, 0, w, h], 0.12);
    scuffs(ctx, rand, 24, [0, 0, w, h], 'rgba(40,40,38,0.25)');
    speckle(ctx, rand, 14, [0, 0, w, h], 'rgba(120,70,30,0.35)', 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Børstet stål med fingermerker og flekker (benkeplate, sparkeplate). */
export function steelTexture(seed) {
  const rand = rng(seed);
  return canvasTexture(512, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); // matt stål: litt lysere der lyset faller, ingen tydelige striper
    g.addColorStop(0, '#a9adad');
    g.addColorStop(0.5, '#babebe');
    g.addColorStop(1, '#a2a6a6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      ctx.fillStyle = `rgba(${rand() < 0.5 ? '255,255,255' : '0,0,0'},${0.008 + rand() * 0.014})`;
      ctx.fillRect(0, y, w, 1);
    }
    speckle(ctx, rand, 26, [0, 0, w, h], 'rgba(60,55,45,0.07)', 10); // fettflekker og fingermerker
    scuffs(ctx, rand, 40, [0, 0, w, h], 'rgba(60,60,58,0.1)');
  });
}
