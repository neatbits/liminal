// IRON COMET: en robot midt i en arena. Kometene kommer fra alle kanter, og de store deler seg i to.
import { W, H, TOP, base, clamp, gain, lose, near, shown } from './kit.js';

export default {
  keys: 'WASD – move and aim · Space – fire',
  start: () => base({ x: W / 2, y: 112, aim: [0, -1], shots: [], foes: [], wait: 0, spawn: 0.5 }),
  step(s, dt, inp, rand) {
    const len = Math.hypot(inp.x, inp.y);
    if (len > 0.3) s.aim = [inp.x / len, -inp.y / len];
    const k = 80 / Math.max(1, len);
    s.x = clamp(s.x + inp.x * k * dt, 14, W - 14);
    s.y = clamp(s.y - inp.y * k * dt, TOP + 16, H - 16);
    s.wait -= dt;
    if (inp.fire && s.wait <= 0) {
      s.shots.push({ x: s.x, y: s.y, vx: s.aim[0] * 200, vy: s.aim[1] * 200 });
      s.wait = 0.25;
      s.sfx.push('shoot');
    }
    const hard = Math.min(2, 1 + s.t / 80);
    if ((s.spawn -= dt * hard) <= 0) {
      s.spawn = 1.3;
      const side = Math.floor(rand() * 4), u = rand();
      const p = side < 2 ? { x: side ? W + 10 : -10, y: TOP + u * (H - TOP) } : { x: u * W, y: side === 2 ? TOP - 10 : H + 10 };
      const d = Math.hypot(s.x - p.x, s.y - p.y) || 1, v = 32 * hard;
      s.foes.push({ ...p, vx: ((s.x - p.x) / d) * v, vy: ((s.y - p.y) / d) * v, r: rand() < 0.45 ? 11 : 7, a: rand() * 6 });
    }
    for (const q of [...s.shots, ...s.foes]) { q.x += q.vx * dt; q.y += q.vy * dt; }
    for (const b of s.shots) {
      const f = s.foes.find((q) => near(q, b, q.r + 2));
      if (!f) continue;
      b.x = -999;
      s.foes = s.foes.filter((q) => q !== f);
      gain(s, f.r > 8 ? 150 : 200, 'hit');
      if (f.r > 8) for (const t of [-1, 1]) s.foes.push({ x: f.x, y: f.y, vx: f.vx * 0.7 - t * f.vy, vy: f.vy * 0.7 + t * f.vx, r: 6, a: f.a + t });
    }
    if (!(s.safe > 0) && s.foes.some((f) => near(f, s, f.r + 6))) {
      s.foes = [];
      lose(s);
    }
    const inside = (q, m) => q.x > -m && q.x < W + m && q.y > TOP - m && q.y < H + m;
    s.shots = s.shots.filter((q) => inside(q, 0));
    s.foes = s.foes.filter((q) => inside(q, 20));
  },
  draw(s, pen, [a, b, c]) {
    for (const [x0, y0, x1, y1] of [[4, TOP + 4, W - 4, TOP + 4], [W - 4, TOP + 4, W - 4, H - 4], [W - 4, H - 4, 4, H - 4], [4, H - 4, 4, TOP + 4]]) pen.line(x0, y0, x1, y1, '#5a3a48', 2);
    for (const f of s.foes) {
      pen.line(f.x, f.y, f.x - f.vx * 0.4, f.y - f.vy * 0.4, '#ffb060', 3);
      pen.poly(Array.from({ length: 7 }, (_, k) => [f.x + Math.cos(f.a + s.t + k * 0.9) * f.r * (k % 2 ? 0.8 : 1), f.y + Math.sin(f.a + s.t + k * 0.9) * f.r * (k % 2 ? 0.8 : 1)]), a);
    }
    for (const q of s.shots) pen.circle(q.x, q.y, 2.5, c);
    if (!shown(s)) return;
    pen.rect(s.x - 7, s.y - 5, 14, 11, b);
    pen.rect(s.x - 5, s.y - 12, 10, 7, b);
    pen.rect(s.x - 3, s.y - 10, 2, 3, c);
    pen.rect(s.x + 1, s.y - 10, 2, 3, c);
    pen.line(s.x, s.y, s.x + s.aim[0] * 13, s.y + s.aim[1] * 13, c, 3);
  },
};
