// STAR LANES: rekker av romskip som rykker nedover. Skyt dem før de når bunnen.
import { W, H, base, clamp, gain, lose, near, shown } from './kit.js';

const wave = (n) => Array.from({ length: 21 }, (_, k) => ({ x: 36 + (k % 7) * 24, y: 36 + Math.floor(k / 7) * 17 + Math.min(3, n) * 6, row: Math.floor(k / 7) }));

export default {
  keys: 'A/D – move · Space – fire',
  start: () => base({ x: W / 2, foes: wave(0), dir: 1, wave: 0, shots: [], bombs: [], wait: 0, bomb: 1.5 }),
  step(s, dt, inp, rand) {
    s.x = clamp(s.x + inp.x * 110 * dt, 12, W - 12);
    s.wait -= dt;
    if (inp.fire && s.wait <= 0) {
      s.shots.push({ x: s.x, y: H - 20 });
      s.wait = 0.38;
      s.sfx.push('shoot');
    }
    for (const b of s.shots) b.y -= 190 * dt;
    for (const b of s.bombs) b.y += (70 + s.wave * 8) * dt;
    // Færre igjen: fortere. Ved kanten snur de og går et hakk ned.
    const speed = 10 + s.wave * 4 + (21 - s.foes.length) * 2.2;
    for (const f of s.foes) f.x += s.dir * speed * dt;
    if (s.foes.some((f) => (s.dir > 0 ? f.x > W - 12 : f.x < 12))) {
      s.dir *= -1;
      for (const f of s.foes) f.y += 8;
    }
    for (const b of s.shots) {
      const f = s.foes.find((q) => near(q, b, 9, 7));
      if (!f) continue;
      s.foes = s.foes.filter((q) => q !== f);
      b.y = -99;
      gain(s, 100 + (2 - f.row) * 50, 'hit');
    }
    if ((s.bomb -= dt) <= 0 && s.foes.length) {
      s.bomb = 0.5 + rand() * 1.1;
      const f = s.foes[Math.floor(rand() * s.foes.length)];
      s.bombs.push({ x: f.x, y: f.y });
    }
    const ship = { x: s.x, y: H - 14 };
    if (!(s.safe > 0) && s.bombs.some((b) => near(b, ship, 8, 7))) {
      s.bombs = [];
      lose(s);
    }
    s.shots = s.shots.filter((b) => b.y > 14);
    s.bombs = s.bombs.filter((b) => b.y < H);
    if (s.foes.some((f) => f.y > H - 28)) {
      lose(s);
      s.foes = wave(s.wave);
    }
    if (!s.foes.length) {
      gain(s, 500, 'level');
      s.foes = wave(++s.wave);
    }
  },
  draw(s, pen, [a, b, c]) {
    for (const f of s.foes) {
      const col = f.row % 2 ? a : b, leg = Math.floor(s.t * 3) % 2 ? 2 : 0;
      pen.rect(f.x - 7, f.y - 4, 14, 7, col);
      pen.rect(f.x - 7 + leg, f.y + 3, 3, 3, col);
      pen.rect(f.x + 4 - leg, f.y + 3, 3, 3, col);
      pen.rect(f.x - 4, f.y - 2, 2, 2, '#05060a');
      pen.rect(f.x + 2, f.y - 2, 2, 2, '#05060a');
    }
    for (const q of s.shots) pen.rect(q.x - 1, q.y - 4, 2, 8, '#ffffff');
    for (const q of s.bombs) pen.rect(q.x - 1, q.y - 3, 3, 6, b);
    if (shown(s)) pen.poly([[s.x, H - 24], [s.x + 9, H - 6], [s.x - 9, H - 6]], c);
  },
};
