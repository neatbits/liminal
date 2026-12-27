// LUNAR HAUL: sett lasten ned på plattformen, sakte nok. Drivstoffet er knapt, og månen drar litt mer for hver last.
import { W, H, TOP, base, clamp, gain, lose } from './kit.js';

export const SAFE = { VX: 16, VY: 32 }; // fortere enn dette (px/s) er et krasj
const STEPS = 12;

function round(n, rand) {
  const land = Array.from({ length: STEPS + 1 }, () => H - 14 - rand() * 44);
  const pad = 1 + Math.floor(rand() * (STEPS - 2));
  land[pad + 1] = land[pad] = Math.min(H - 18, land[pad]);
  const side = pad > STEPS / 2 ? 1 : -1; // begynner på den andre siden
  return { land, pad, x: W / 2 - side * 80, y: TOP + 16, vx: side * 10, vy: 0, fuel: 100, pull: 20 + n * 3, burn: 0 };
}

/** Bakken under x. */
export function groundY(s, x) {
  const u = clamp((x / W) * STEPS, 0, STEPS - 1e-6), k = Math.floor(u);
  return s.land[k] + (s.land[k + 1] - s.land[k]) * (u - k);
}

export default {
  keys: 'A/D – drift · Space – thrust',
  start: (rand) => base({ n: 0, ...round(0, rand) }),
  step(s, dt, inp, rand) {
    const thrust = (inp.fire || inp.y > 0.3) && s.fuel > 0;
    s.burn = thrust ? 1 : 0;
    s.vy += (s.pull - (thrust ? 62 : 0)) * dt;
    if (s.fuel > 0) s.vx += inp.x * 30 * dt;
    s.fuel = Math.max(0, s.fuel - (thrust ? 11 : 0) * dt - Math.abs(inp.x) * 3 * dt);
    if (thrust && Math.floor(s.t * 12) !== Math.floor((s.t - dt) * 12)) s.sfx.push('thrust');
    s.x = clamp(s.x + s.vx * dt, 8, W - 8);
    if (s.x === 8 || s.x === W - 8) s.vx = 0;
    s.y += s.vy * dt;
    if (s.y < TOP + 8) [s.y, s.vy] = [TOP + 8, 0];
    const feet = [-8, 0, 8].map((d) => groundY(s, clamp(s.x + d, 0, W - 0.01)));
    if (s.y + 9 < Math.min(...feet)) return;
    const [x0, x1] = [(s.pad / STEPS) * W, ((s.pad + 1) / STEPS) * W];
    const on = s.x > x0 - 1 && s.x < x1 + 1;
    if (on && Math.abs(s.vx) < SAFE.VX && s.vy < SAFE.VY) {
      gain(s, 1000 + Math.round(s.fuel) * 10, 'level');
      s.n++;
    } else lose(s);
    Object.assign(s, round(s.n, rand));
  },
  draw(s, pen, [a, b, c]) {
    pen.circle(186, 50, 15, b);
    pen.poly([[0, H], ...s.land.map((y, k) => [(k / STEPS) * W, y]), [W, H]], a);
    const [x0, x1, y] = [(s.pad / STEPS) * W, ((s.pad + 1) / STEPS) * W, s.land[s.pad]];
    pen.rect(x0, y - 2, x1 - x0, 5, c);
    if (Math.floor(s.t * 3) % 2) for (const x of [x0, x1]) pen.rect(x - 1, y - 9, 2, 8, '#ffffff');
    pen.rect(s.x - 6, s.y - 7, 12, 9, c);
    pen.rect(s.x - 3, s.y - 5, 5, 4, '#191a35');
    pen.line(s.x - 5, s.y + 2, s.x - 9, s.y + 9, c, 2);
    pen.line(s.x + 5, s.y + 2, s.x + 9, s.y + 9, c, 2);
    if (s.burn) pen.poly([[s.x - 3, s.y + 3], [s.x + 3, s.y + 3], [s.x, s.y + 11 + (Math.floor(s.t * 20) % 2) * 5]], '#ff7a3a');
    const ok = Math.abs(s.vx) < SAFE.VX && s.vy < SAFE.VY;
    pen.text('FUEL', 8, 32, 9, a, 'left');
    pen.rect(36, 25, 50, 6, '#0b0d18');
    pen.rect(36, 25, s.fuel / 2, 6, s.fuel > 25 ? c : '#ff5a5a');
    pen.text(ok ? 'SPEED OK' : 'TOO FAST', 8, 44, 9, ok ? '#7dff9a' : '#ff5a5a', 'left');
  },
};
