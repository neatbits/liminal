// NEON RALLY: en vei mot horisonten, og biler man må styre unna. Farten øker hele tiden.
import { W, H, base, clamp, lose, shown } from './kit.js';

const HORIZON = 62;
const LANES = [-0.62, 0, 0.62];
/** Skjermen for et sted på veien: x −1..1 på tvers, z 0 (her) .. 1 (horisonten). */
const at = (x, z) => {
  const p = 1 / (1 + z * 9);
  return { x: W / 2 + x * 96 * p, y: HORIZON + (H - 18 - HORIZON) * p, p };
};

export default {
  keys: 'A/D – steer · W/S – speed',
  start: () => base({ x: 0, speed: 0.35, cars: [], wait: 0.6, run: 0, passed: 0 }),
  step(s, dt, inp, rand) {
    s.x = clamp(s.x + inp.x * 1.7 * dt, -0.85, 0.85);
    const top = Math.min(1, 0.45 + s.t * 0.006) + inp.y * 0.15;
    s.speed += (top - s.speed) * Math.min(1, dt * 1.5);
    s.run += s.speed * dt;
    s.score += Math.round(s.speed * dt * 600);
    if ((s.wait -= s.speed * dt) <= 0) {
      s.wait = 0.28 + rand() * 0.2;
      s.cars.push({ x: LANES[Math.floor(rand() * 3)], z: 1, kind: Math.floor(rand() * 2) });
    }
    for (const q of s.cars) q.z -= s.speed * dt * 0.8;
    if (!(s.safe > 0) && s.cars.some((q) => q.z < 0.03 && q.z > -0.04 && Math.abs(q.x - s.x) < 0.36)) {
      s.cars = [];
      s.speed = 0.1;
      lose(s);
    }
    const left = s.cars.filter((q) => q.z > -0.05);
    if (left.length < s.cars.length && ++s.passed % 5 === 0) s.sfx.push('point');
    s.cars = left;
  },
  draw(s, pen, [a, b, c]) {
    pen.circle(178, 46, 13, c);
    pen.rect(0, HORIZON, W, H - HORIZON, '#160a1c');
    const [l, r, L, R] = [at(-1, 1), at(1, 1), at(-1.08, -0.02), at(1.08, -0.02)];
    pen.poly([[l.x, l.y], [r.x, r.y], [R.x, H], [L.x, H]], '#444253');
    for (let k = 0; k < 9; k++) {
      const z = 1 - ((k / 9 + s.run * 0.8) % 1);
      for (const x of [-0.31, 0.31]) {
        const q = at(x, z);
        pen.rect(q.x - 2 * q.p, q.y, 4 * q.p, 12 * q.p, c);
      }
      for (const x of [-1.05, 1.05]) {
        const q = at(x, z);
        pen.rect(q.x - 3 * q.p, q.y, 6 * q.p, 14 * q.p, k % 2 ? b : '#ffffff');
      }
    }
    const car = (q, col) => {
      const w = 40 * q.p, h = 24 * q.p;
      pen.rect(q.x - w / 2, q.y - h, w, h * 0.75, col);
      pen.rect(q.x - w * 0.3, q.y - h * 1.35, w * 0.6, h * 0.45, '#0b0d18');
      pen.rect(q.x - w * 0.5, q.y - h * 0.3, w * 0.22, h * 0.3, '#05060a');
      pen.rect(q.x + w * 0.28, q.y - h * 0.3, w * 0.22, h * 0.3, '#05060a');
    };
    for (const q of [...s.cars].sort((m, n) => n.z - m.z)) car(at(q.x, Math.max(-0.04, q.z)), q.kind ? c : b);
    if (shown(s)) car(at(s.x, 0), a);
  },
};
