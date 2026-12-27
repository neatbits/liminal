// SUNSET SERVE: tennis ovenfra. Treffer man ballen med kanten av racketen, går den på skrå. En tapt ball koster et liv.
import { W, H, TOP, base, clamp, gain, lose } from './kit.js';

const [X0, X1, Y0, Y1] = [40, W - 40, TOP + 16, H - 16];
const HALF = 17; // halve racketen
const serve = (s, rand) => Object.assign(s, { bx: W / 2, by: (Y0 + Y1) / 2, vx: (rand() - 0.5) * 60, vy: 0, wait: 1, rally: 0 });

export default {
  keys: 'A/D – move',
  start: (rand) => serve(base({ x: W / 2, ax: W / 2, won: 0 }), rand),
  step(s, dt, inp, rand) {
    s.x = clamp(s.x + inp.x * 150 * dt, X0 + HALF, X1 - HALF);
    if (s.wait > 0) {
      if ((s.wait -= dt) <= 0) s.vy = 85 + s.won * 6;
      return;
    }
    const reach = 66 + s.won * 7; // motstanderen blir raskere for hvert poeng
    s.ax = clamp(s.ax + clamp((s.vy < 0 ? s.bx : W / 2) - s.ax, -reach * dt, reach * dt), X0 + HALF, X1 - HALF);
    s.bx += s.vx * dt;
    s.by += s.vy * dt;
    if (s.bx < X0 + 3 || s.bx > X1 - 3) {
      s.bx = clamp(s.bx, X0 + 3, X1 - 3);
      s.vx *= -1;
      s.sfx.push('bounce');
    }
    const back = (px) => {
      s.vy = -s.vy * 1.04;
      s.vx = clamp(s.vx * 0.4 + ((s.bx - px) / HALF) * 95, -140, 140);
      s.sfx.push('bounce');
    };
    if (s.vy > 0 && s.by > Y1 - 6 && s.by < Y1 + 6 && Math.abs(s.bx - s.x) < HALF + 4) { back(s.x); s.score += 50 * ++s.rally; }
    else if (s.vy < 0 && s.by < Y0 + 6 && s.by > Y0 - 6 && Math.abs(s.bx - s.ax) < HALF + 4) back(s.ax);
    else if (s.by > Y1 + 14) { lose(s, 0); serve(s, rand); }
    else if (s.by < Y0 - 14) { s.won++; gain(s, 1000, 'level'); serve(s, rand); }
  },
  draw(s, pen, [a, b, c]) {
    pen.rect(X0 - 8, Y0 - 8, X1 - X0 + 16, Y1 - Y0 + 16, '#a8604f');
    for (const [x0, y0, x1, y1] of [[X0, Y0, X1, Y0], [X1, Y0, X1, Y1], [X1, Y1, X0, Y1], [X0, Y1, X0, Y0], [W / 2, Y0 + 30, W / 2, Y1 - 30], [X0, Y0 + 30, X1, Y0 + 30], [X0, Y1 - 30, X1, Y1 - 30]]) pen.line(x0, y0, x1, y1, b, 1.5);
    pen.line(X0 - 8, (Y0 + Y1) / 2, X1 + 8, (Y0 + Y1) / 2, '#ffffff', 3);
    pen.rect(s.ax - HALF, Y0 - 4, HALF * 2, 6, c);
    pen.rect(s.x - HALF, Y1 - 2, HALF * 2, 6, a);
    pen.circle(s.bx, s.by, 4, '#f4ff7a');
  },
};
