// NOVA BUMPER: flipperspill med tre støtputer og to flippere. Ballen skytes ut med mellomrom (eller av seg selv etter litt).
import { W, base, clamp, gain, lose } from './kit.js';

const R = 4; // ballen
const LEN = 33; // flipperen
const [REST, UP] = [0.45, -0.5]; // rad: flipperen nede og oppe
const PIVOTS = [[76, 176, 1], [164, 176, -1]];
export const BUMPERS = [[88, 78, 13], [152, 78, 13], [120, 118, 13]];
const WALLS = [[40, 60, 40, 150], [200, 60, 200, 150], [40, 60, 70, 24], [200, 60, 170, 24], [70, 24, 170, 24], [40, 150, 76, 174], [200, 150, 164, 174]];
const TARGETS = [[104, 40], [120, 40], [136, 40]];

const ready = (s) => Object.assign(s, { x: 120, y: 60, vx: 0, vy: 0, wait: 3 });
const tip = ([px, py, side], a) => [px, py, px + side * Math.cos(a) * LEN, py + Math.sin(a) * LEN];

/** Ballen mot linjestykket (tykkelse r): skyves ut og spretter. push: flaten beveger seg med den farten i normalens retning. */
function bounce(s, [x0, y0, x1, y1], r, back, push = 0) {
  const [ex, ey] = [x1 - x0, y1 - y0], u = clamp(((s.x - x0) * ex + (s.y - y0) * ey) / (ex * ex + ey * ey), 0, 1);
  const [dx, dy] = [s.x - x0 - ex * u, s.y - y0 - ey * u], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= R + r) return false;
  const [nx, ny] = [dx / d, dy / d], v = s.vx * nx + s.vy * ny;
  s.x += nx * (R + r - d);
  s.y += ny * (R + r - d);
  const want = push * u * Math.max(0, -ny);
  if (v < want) {
    const j = (want - v) + Math.max(0, -v) * back;
    s.vx += nx * j;
    s.vy += ny * j;
  }
  return true;
}

export default {
  keys: 'A/D – flippers · Space – launch',
  start: () => ready(base({ angles: [REST, REST], lit: [0, 0, 0], down: [false, false, false] })),
  step(s, dt, inp, rand) {
    s.lit = s.lit.map((v) => Math.max(0, v - dt));
    const held = [inp.x < -0.3 || (inp.fire && s.wait <= 0), inp.x > 0.3 || (inp.fire && s.wait <= 0)];
    const n = 8, h = dt / n;
    if (s.wait > 0) {
      s.wait = inp.hit ? 0 : s.wait - dt;
      if (s.wait > 0) return;
      s.wait = 0;
      [s.vx, s.vy] = [(rand() - 0.5) * 120, -30 - rand() * 60];
      s.sfx.push('shoot');
    }
    for (let k = 0; k < n; k++) {
      s.vy += 150 * h;
      s.x += s.vx * h;
      s.y += s.vy * h;
      for (const w of WALLS) bounce(s, w, 1.5, 0.5);
      PIVOTS.forEach((p, i) => {
        const was = s.angles[i], to = held[i] ? UP : REST;
        s.angles[i] += clamp(to - was, -14 * h, 14 * h);
        bounce(s, tip(p, s.angles[i]), 3, 0.25, s.angles[i] < was - 1e-9 ? 270 : 0);
      });
      BUMPERS.forEach(([x, y, r], i) => {
        const [dx, dy] = [s.x - x, s.y - y], d = Math.hypot(dx, dy) || 1e-6;
        if (d >= R + r) return;
        s.x = x + (dx / d) * (R + r);
        s.y = y + (dy / d) * (R + r);
        const v = Math.max(130, Math.hypot(s.vx, s.vy) * 0.9), a = Math.atan2(dy, dx) + (rand() - 0.5) * 0.3;
        [s.vx, s.vy] = [Math.cos(a) * v, Math.sin(a) * v];
        s.lit[i] = 0.2;
        gain(s, 100, 'bounce');
      });
      TARGETS.forEach(([x, y], i) => {
        if (s.down[i] || Math.abs(s.x - x) > 9 || Math.abs(s.y - y) > 7) return;
        s.down[i] = true;
        gain(s, 300);
      });
      const v = Math.hypot(s.vx, s.vy);
      if (v > 330) { s.vx *= 330 / v; s.vy *= 330 / v; }
    }
    if (s.down.every(Boolean)) {
      s.down = [false, false, false];
      gain(s, 1500, 'level');
    }
    if (s.y > 212) { lose(s, 0); ready(s); }
  },
  draw(s, pen, [a, b, c]) {
    pen.poly([[70, 24], [170, 24], [200, 60], [200, 150], [164, 176], [164, 204], [76, 204], [76, 176], [40, 150], [40, 60]], '#150b26');
    for (const w of WALLS) pen.line(...w, a, 3);
    TARGETS.forEach(([x, y], i) => pen.rect(x - 6, y - 3, 12, 6, s.down[i] ? '#3a2a52' : c));
    BUMPERS.forEach(([x, y, r], i) => {
      pen.circle(x, y, r, s.lit[i] ? '#ffffff' : b);
      pen.circle(x, y, r * 0.5, c);
    });
    PIVOTS.forEach((p, i) => pen.line(...tip(p, s.angles[i]), c, 6));
    pen.circle(s.x, s.y, R, '#ffffff');
    if (s.wait > 0) pen.text('SPACE TO LAUNCH', W / 2, 152, 10, a);
  },
};
