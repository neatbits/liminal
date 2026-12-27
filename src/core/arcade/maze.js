// CIRCUIT RUN: samle alle ladningene på kretskortet mens gnistene er etter en. Bryterne i hjørnene fryser gnistene en stund.
import { base, gain, lose, near } from './kit.js';

export const MAP = [
  '###############',
  '#o...........o#',
  '#.###.###.###.#',
  '#.#.........#.#',
  '#.#.##.#.##.#.#',
  '#......#......#',
  '#.#.##.#.##.#.#',
  '#.#.........#.#',
  '#.###.###.###.#',
  '#o...........o#',
  '###############',
];
const CELL = 15;
const [OX, OY] = [15, 29];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const open = (x, y) => MAP[y]?.[x] !== '#' && MAP[y]?.[x] !== undefined;
const mover = (x, y, dx = 0, dy = 0) => ({ cx: x, cy: y, dx, dy, p: 0, x, y });
const START = [7, 9];

const dots = () => new Set(MAP.flatMap((row, y) => [...row].map((ch, x) => (ch === '#' ? null : `${x},${y}`)).filter(Boolean)));
const sparks = (level) => [[1, 1], [13, 1], [7, 3]].slice(0, level > 0 ? 3 : 2).map(([x, y]) => mover(x, y));

/** Går mot neste rute; der velger choose(m) retningen, eller null for å stå. */
function walk(m, dist, choose) {
  if (!m.dx && !m.dy) {
    const d = choose(m);
    if (!d) return;
    [m.dx, m.dy] = d;
  }
  m.p += dist;
  while (m.p >= 1) {
    m.p -= 1;
    m.cx += m.dx;
    m.cy += m.dy;
    const d = choose(m);
    if (!d) { m.dx = m.dy = m.p = 0; break; }
    [m.dx, m.dy] = d;
  }
  m.x = m.cx + m.dx * m.p;
  m.y = m.cy + m.dy * m.p;
}

export default {
  keys: 'WASD – run the circuit',
  start: () => base({ me: mover(...START), foes: sparks(0), left: dots(), level: 0, want: null, frozen: 0 }),
  step(s, dt, inp, rand) {
    if (Math.abs(inp.x) > 0.3 || Math.abs(inp.y) > 0.3) s.want = Math.abs(inp.x) >= Math.abs(inp.y) ? [Math.sign(inp.x), 0] : [0, -Math.sign(inp.y)];
    // Tilbake samme vei går med en gang, også midt mellom to ruter.
    const m = s.me;
    if (s.want && (m.dx || m.dy) && s.want[0] === -m.dx && s.want[1] === -m.dy && m.p > 0) {
      [m.cx, m.cy, m.p] = [m.cx + m.dx, m.cy + m.dy, 1 - m.p];
      [m.dx, m.dy] = s.want;
    }
    walk(m, 5.2 * dt, (q) => (s.want && open(q.cx + s.want[0], q.cy + s.want[1]) ? s.want : (q.dx || q.dy) && open(q.cx + q.dx, q.cy + q.dy) ? [q.dx, q.dy] : null));
    const key = `${Math.round(m.x)},${Math.round(m.y)}`;
    if (s.left.delete(key)) {
      const [x, y] = key.split(',').map(Number);
      if (MAP[y][x] === 'o') { s.frozen = 4; gain(s, 250, 'level'); } else gain(s, 50, 'tick');
    }
    s.frozen -= dt;
    if (s.frozen <= 0) {
      for (const f of s.foes) {
        walk(f, (3.3 + s.level * 0.3) * dt, (q) => {
          let ways = DIRS.filter(([x, y]) => open(q.cx + x, q.cy + y));
          if (ways.length > 1) ways = ways.filter(([x, y]) => x !== -q.dx || y !== -q.dy || !(q.dx || q.dy));
          if (rand() < 0.3) return ways[Math.floor(rand() * ways.length)];
          const d = ([x, y]) => Math.hypot(q.cx + x - m.x, q.cy + y - m.y);
          return ways.reduce((best, w) => (d(w) < d(best) ? w : best));
        });
      }
    }
    if (!(s.safe > 0) && s.foes.some((f) => near(f, m, 0.65))) {
      lose(s);
      [s.me, s.foes, s.want] = [mover(...START), sparks(s.level), null];
    }
    if (!s.left.size) {
      gain(s, 1000, 'level');
      s.level++;
      [s.me, s.foes, s.left, s.want] = [mover(...START), sparks(s.level), dots(), null];
    }
  },
  draw(s, pen, [a, b, c]) {
    const px = (x) => OX + x * CELL, py = (y) => OY + y * CELL;
    MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') return pen.rect(px(x) + 3, py(y) + 3, 8, 8, (x + y) % 2 ? '#2b7a72' : b);
      if (!s.left.has(`${x},${y}`)) return;
      if (ch === 'o') pen.circle(px(x) + 7, py(y) + 7, 4, c);
      else pen.rect(px(x) + 6, py(y) + 6, 3, 3, c);
    }));
    for (const f of s.foes) {
      const col = s.frozen > 0 ? '#9fb4c8' : '#ff5a5a', [x, y] = [px(f.x) + 7, py(f.y) + 7];
      pen.poly([[x, y - 7], [x + 3, y - 2], [x + 7, y], [x + 2, y + 3], [x, y + 7], [x - 3, y + 2], [x - 7, y], [x - 2, y - 3]], col);
    }
    if (!(s.safe > 0) || Math.floor(s.t * 10) % 2) pen.circle(px(s.me.x) + 7, py(s.me.y) + 7, 6, a);
  },
};
