// MOSS RELAY: bær ilden fra fakkelen på bunnen til den på toppen – og ned igjen. Dyrene på greinene går fram og tilbake.
import { W, base, clamp, gain, lose, near, shown } from './kit.js';

/** Greinene: [y, x0, x1]. Man hopper opp gjennom dem, og S slipper en ned. */
export const LEDGES = [[192, 0, W], [160, 18, 150], [128, 90, 226], [96, 14, 150], [64, 90, 226]];
const LEG = 35; // s på hver etappe
const goal = (up) => (up ? { x: 210, y: 58 } : { x: 20, y: 186 });
const beasts = (n) => LEDGES.slice(1).map(([y, x0, x1], k) => ({ x: k % 2 ? x0 + 30 : x1 - 30, y: y - 5, dir: k % 2 ? 1 : -1, x0, x1, v: 20 + k * 4 + n * 4 }));

export default {
  keys: 'A/D – run · Space – jump · S – drop',
  start: () => base({ x: 40, y: 186, vx: 0, vy: 0, ground: true, skip: 0, up: true, n: 0, foes: beasts(0), clock: LEG }),
  step(s, dt, inp) {
    s.vx = inp.x * 74;
    if ((inp.hit || inp.tapY > 0) && s.ground) { s.vy = -152; s.sfx.push('jump'); }
    if (inp.y < -0.5 && s.ground && s.y < 180) s.skip = 0.18;
    s.skip -= dt;
    const was = s.y + 6;
    s.vy = Math.min(200, s.vy + 300 * dt);
    s.x = clamp(s.x + s.vx * dt, 6, W - 6);
    s.y += s.vy * dt;
    s.ground = false;
    for (const [k, [y, x0, x1]] of LEDGES.entries()) {
      if (s.vy < 0 || (k && s.skip > 0) || s.x < x0 - 3 || s.x > x1 + 3 || was > y + 0.6 || s.y + 6 < y) continue;
      [s.y, s.vy, s.ground] = [y - 6, 0, true];
    }
    for (const f of s.foes) {
      f.x += f.dir * f.v * dt;
      if (f.x > f.x1 - 6 || f.x < f.x0 + 6) { f.dir *= -1; f.x = clamp(f.x, f.x0 + 6, f.x1 - 6); }
    }
    s.clock -= dt;
    if (near(s, goal(s.up), 12, 10)) {
      gain(s, 500 + Math.round(s.clock) * 20, 'level');
      s.up = !s.up;
      s.clock = LEG;
      if (s.up) s.foes = beasts(++s.n);
    }
    if ((!(s.safe > 0) && s.foes.some((f) => near(f, s, 9, 9))) || s.clock <= 0) {
      lose(s);
      const from = goal(!s.up);
      Object.assign(s, { x: from.x, y: from.y, vx: 0, vy: 0, clock: LEG });
    }
  },
  draw(s, pen, [a, b, c]) {
    for (const x of [30, 120, 206]) pen.rect(x, 20, 7, 184, '#2f2a1c');
    for (const [y, x0, x1] of LEDGES) {
      pen.rect(x0, y, x1 - x0, 5, c);
      for (let x = x0 + 4; x < x1; x += 14) pen.rect(x, y - 2, 7, 3, a);
    }
    for (const up of [true, false]) {
      const g = goal(up), lit = up !== s.up;
      pen.rect(g.x - 2, g.y - 4, 4, 10, '#8a6a44');
      if (lit) pen.circle(g.x, g.y - 8, 4, '#ff8a3a');
      else if (Math.floor(s.t * 3) % 2) pen.circle(g.x, g.y - 8, 7, b, 1.5);
    }
    for (const f of s.foes) {
      pen.rect(f.x - 7, f.y - 3, 14, 7, '#c65a8a');
      pen.rect(f.x + f.dir * 6 - 2, f.y - 6, 5, 5, '#c65a8a');
    }
    if (shown(s)) {
      pen.rect(s.x - 4, s.y - 5, 8, 11, a);
      pen.rect(s.x - 3, s.y - 11, 6, 6, b);
      pen.circle(s.x + 7, s.y - 7, 3, '#ff8a3a');
    }
    pen.rect(8, 24, 60, 4, '#0b0d18');
    pen.rect(8, 24, 60 * (s.clock / LEG), 4, s.clock > 8 ? b : '#ff5a5a');
  },
};
