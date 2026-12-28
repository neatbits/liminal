// Biblioteket (temaet `library`, core/themes-library.js): et gammelt, mønstret teppe i varm terrakotta med gyldne ornamenter og
// border, slitt lysere langs gangene, og varm, matt gips på veggene. Sømløse teksturer; størrelsen i meter står i temaet.
import { fbm } from './noise.js';
import { makeCanvas, pixelPass, shade } from './paint.js';

/** 512 px = 3 m: rutenett av ruter med en medaljong i hver, smale borter imellom, falmet og slitt i store flekker. */
export function libraryCarpet(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const C = S / 2; // to ruter hver vei: 1,5 m
  ctx.fillStyle = '#94584a'; // grunnen: varm terrakotta (lunere enn den falmede rosaen)
  ctx.fillRect(0, 0, S, S);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const [x0, y0] = [tx * C, ty * C];
      const [cx, cy] = [x0 + C / 2, y0 + C / 2];
      // Borten rundt ruten: en mørk og en lys linje, og en rekke små ruter imellom.
      ctx.strokeStyle = '#6e3a2e';
      ctx.lineWidth = 4;
      ctx.strokeRect(x0 + 6, y0 + 6, C - 12, C - 12);
      ctx.strokeStyle = '#c69a6a';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 14, y0 + 14, C - 28, C - 28);
      ctx.fillStyle = '#7a4434';
      for (let k = 0; k < 12; k++) {
        const t = 18 + (k * (C - 36)) / 12;
        for (const [px, py] of [[x0 + t, y0 + 10], [x0 + t, y0 + C - 10], [x0 + 10, y0 + t], [x0 + C - 10, y0 + t]]) {
          ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.fillRect(-2.5, -2.5, 5, 5); ctx.restore();
        }
      }
      // Medaljongen: en rombe med ringer og en lys kjerne.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#a86b52';
      ctx.fillRect(-C * 0.26, -C * 0.26, C * 0.52, C * 0.52);
      ctx.strokeStyle = '#6e3a2e';
      ctx.lineWidth = 3;
      ctx.strokeRect(-C * 0.22, -C * 0.22, C * 0.44, C * 0.44);
      ctx.restore();
      for (const [r, color, w] of [[C * 0.16, '#6b3428', 3], [C * 0.1, '#d2a774', 2]]) {
        ctx.strokeStyle = color; ctx.lineWidth = w;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#5e2a22';
      ctx.beginPath(); ctx.arc(cx, cy, C * 0.05, 0, Math.PI * 2); ctx.fill();
      // Små blader i hjørnene av ruten.
      ctx.fillStyle = '#7f4a38';
      for (const [px, py] of [[x0 + 34, y0 + 34], [x0 + C - 34, y0 + 34], [x0 + 34, y0 + C - 34], [x0 + C - 34, y0 + C - 34]]) {
        ctx.beginPath(); ctx.ellipse(px, py, 9, 4, Math.atan2(cy - py, cx - px), 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Falmet og slitt: store, lyse flekker, luven i fint korn.
  const worn = fbm(S, 3, 4, rand);
  const grain = fbm(S, 64, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => {
    const k = y * S + x;
    const fade = Math.max(0, worn[k] - 0.4) * 0.45; // slitt lysere i store flekker, mot varm beige
    for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + ([205, 170, 130][c] - d[i + c]) * fade;
    shade(d, i, 0.9 + 0.16 * grain[k] + (rand() - 0.5) * 0.12);
  });
  return canvas;
}

const SPINES = ['#5a2620', '#6e2f24', '#2c4234', '#384f3c', '#232f45', '#36405c', '#4f3c2a', '#6a5c40', '#9c8a66', '#b8aa88', '#40283a', '#7e6532', '#253636', '#4f2828'];

/**
 * 512 px = 2 × 2 m: hyller fulle av bøker, som vegg (bokgangen, gen/book-stacks.js). Fire hyller på 0,5 m, fag på 1 m med
 * stolper i tre (i kanten og midt i, så teksturen går i ett), bøker i dempede farger med lyse titler, noen som lener seg.
 */
export function bookWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  const row = S / 4;
  ctx.fillStyle = '#140d08';
  ctx.fillRect(0, 0, S, S);
  for (let r = 0; r < 4; r++) {
    const base = (r + 1) * row - 10; // hyllebordet
    for (const [b0, b1] of [[8, S / 2 - 8], [S / 2 + 8, S - 8]]) {
      let x = b0 + rand() * 4;
      while (x < b1 - 4) {
        const bw = Math.min(b1 - x, 5 + rand() * 11);
        const bh = row * (0.55 + rand() * 0.33);
        const lean = rand() < 0.04 ? (rand() < 0.5 ? -1 : 1) * 0.22 : 0;
        ctx.save();
        ctx.translate(x + bw / 2, base);
        ctx.rotate(lean);
        ctx.fillStyle = SPINES[Math.floor(rand() * SPINES.length)];
        ctx.fillRect(-bw / 2, -bh, bw, bh);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(bw / 2 - Math.max(1, bw * 0.2), -bh, Math.max(1, bw * 0.2), bh);
        ctx.fillStyle = 'rgba(220,200,150,0.45)';
        if (bw > 6) ctx.fillRect(-bw / 2 + 1, -bh * 0.8, bw - 2, Math.max(2, bh * 0.07));
        if (rand() < 0.6) ctx.fillRect(-bw / 2, -bh * 0.15, bw, 1.5);
        ctx.restore();
        x += bw + (rand() < 0.1 ? 2 + rand() * 6 : 0.6);
      }
    }
    ctx.fillStyle = '#5c3a22';
    ctx.fillRect(0, base, S, 10);
    ctx.fillStyle = 'rgba(255,220,170,0.12)';
    ctx.fillRect(0, base, S, 2);
  }
  // Stolpene: i kanten (halvparten på hver side, så teksturen går i ett) og midt i.
  ctx.fillStyle = '#4e301b';
  for (const x of [0, S / 2 - 6, S - 6]) ctx.fillRect(x, 0, x === S / 2 - 6 ? 12 : 6, S);
  const n = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.9 + 0.18 * n[y * S + x] + (rand() - 0.5) * 0.06));
  return canvas;
}

/** 512 px: varm, eldet gips med klassisk bibliotek-rammefelt (innfelte veggpaneler og svake skyggelister). */
export function libraryWall(rand) {
  const S = 512;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#d6c4a6';
  ctx.fillRect(0, 0, S, S);
  // Two classical recessed wall panel frames across the 2 m width
  for (let p = 0; p < 2; p++) {
    const x = p * 256 + 22, y = 26, w = 212, h = S - 52;
    ctx.strokeStyle = 'rgba(105,78,48,0.34)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255,246,226,0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.strokeStyle = 'rgba(120,90,56,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
  }
  const n = fbm(S, 4, 4, rand);
  const fine = fbm(S, 32, 2, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.95 + 0.08 * (n[y * S + x] - 0.5) + 0.04 * (fine[y * S + x] - 0.5) + (rand() - 0.5) * 0.03));
  return canvas;
}

/** 512 px = 2,4 × 2,4 m: klassisk kassett-tak (coffered ceiling) i varm krem og mørkt valnøttre. */
export function libraryCeiling(rand) {
  const S = 512;
  const C = S / 2;
  const { canvas, ctx } = makeCanvas(S);
  ctx.fillStyle = '#5c3d24'; // walnut beam grid
  ctx.fillRect(0, 0, S, S);
  for (let ty = 0; ty < 2; ty++) {
    for (let tx = 0; tx < 2; tx++) {
      const x = tx * C, y = ty * C;
      // Stepped wooden beam bevel + warm cream plaster coffer interior
      ctx.fillStyle = '#755032';
      ctx.fillRect(x + 14, y + 14, C - 28, C - 28);
      ctx.fillStyle = '#d4c3a4';
      ctx.fillRect(x + 24, y + 24, C - 48, C - 48);
      // Inner recessed shadow & gold fillet line
      ctx.strokeStyle = 'rgba(55,34,18,0.42)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 26, y + 26, C - 52, C - 52);
      ctx.strokeStyle = 'rgba(182,146,88,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 36, y + 36, C - 72, C - 72);
    }
  }
  const n = fbm(S, 8, 3, rand);
  pixelPass(ctx, S, (x, y, i, d) => shade(d, i, 0.94 + 0.1 * n[y * S + x] + (rand() - 0.5) * 0.04));
  return canvas;
}
