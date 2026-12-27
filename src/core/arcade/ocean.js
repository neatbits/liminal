// DEEP SIGNAL: en ubåt i mørkt vann. Skyt minene, og ta signalene som driver forbi.
import { W, H, TOP, base, clamp, gain, lose, near, shown } from './kit.js';

export default {
  keys: 'WASD – steer · Space – torpedo',
  start: () => base({ x: 50, y: 110, shots: [], mines: [], signals: [], wait: 0, mine: 1, signal: 2.5 }),
  step(s, dt, inp, rand) {
    s.x = clamp(s.x + inp.x * 85 * dt, 20, W - 40);
    s.y = clamp(s.y - inp.y * 85 * dt, TOP + 14, H - 16);
    s.wait -= dt;
    if (inp.fire && s.wait <= 0) {
      s.shots.push({ x: s.x + 18, y: s.y });
      s.wait = 0.45;
      s.sfx.push('shoot');
    }
    const hard = Math.min(2.2, 1 + s.t / 60);
    if ((s.mine -= dt * hard) <= 0) {
      s.mine = 0.7 + rand() * 0.7;
      // Hver tredje kommer rett mot der man er.
      s.mines.push({ x: W + 10, y: rand() < 0.35 ? s.y : TOP + 14 + rand() * (H - TOP - 30), a: rand() * 6 });
    }
    if ((s.signal -= dt) <= 0) {
      s.signal = 3 + rand() * 2;
      s.signals.push({ x: W + 10, y: TOP + 20 + rand() * (H - TOP - 44) });
    }
    for (const q of s.shots) q.x += 170 * dt;
    for (const q of s.mines) { q.x -= 52 * hard * dt; q.y += Math.sin(s.t * 2 + q.a) * 9 * dt; }
    for (const q of s.signals) q.x -= 40 * dt;
    for (const q of s.shots) {
      const m = s.mines.find((n) => near(n, q, 10, 9));
      if (!m) continue;
      s.mines = s.mines.filter((n) => n !== m);
      q.x = W + 99;
      gain(s, 100, 'hit');
    }
    const got = s.signals.find((q) => near(q, s, 20, 13));
    if (got) {
      s.signals = s.signals.filter((q) => q !== got);
      gain(s, 400);
    }
    if (!(s.safe > 0) && s.mines.some((q) => near(q, s, 21, 12))) {
      s.mines = [];
      lose(s);
    }
    s.shots = s.shots.filter((q) => q.x < W + 5);
    s.mines = s.mines.filter((q) => q.x > -12);
    s.signals = s.signals.filter((q) => q.x > -12);
  },
  draw(s, pen, [a, b, c]) {
    for (let y = 40; y < H; y += 28) pen.line(0, y + Math.sin(s.t + y) * 3, W, y + Math.sin(s.t + y + 2) * 3, '#0d4152', 1);
    for (const q of s.signals) for (const r of [3, 7, 11]) pen.circle(q.x, q.y, r, c, r > 3 ? 1.5 : 0);
    for (const q of s.mines) {
      pen.circle(q.x, q.y, 7, b);
      for (const [x, y] of [[-10, 0], [10, 0], [0, -10], [0, 10]]) pen.line(q.x, q.y, q.x + x, q.y + y, b, 2);
    }
    for (const q of s.shots) pen.rect(q.x - 5, q.y - 1, 10, 3, '#ffffff');
    if (!shown(s)) return;
    pen.rect(s.x - 15, s.y - 6, 30, 13, a);
    pen.circle(s.x + 15, s.y, 6.5, a);
    pen.rect(s.x - 5, s.y - 13, 9, 8, a);
    pen.rect(s.x - 19, s.y - 6, 4, 13, a);
    for (const x of [-8, 0, 8]) pen.circle(s.x + x, s.y, 2, b);
  },
};
