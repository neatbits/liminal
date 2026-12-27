// PRISM DROP: stenger av tre prismer faller i en sjakt. Tre eller flere like på linje – også på skrå – forsvinner.
import { base, gain } from './kit.js';

export const COLS = 8;
export const ROWS = 13;
const CELL = 13;
const [OX, OY] = [20, 28];
const WAYS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const stick = (rand) => [0, 0, 0].map(() => 1 + Math.floor(rand() * 4));

/** Rutene som er med i en rekke på tre eller flere like: indekser i grid. */
export function matches(grid) {
  const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : grid[y * COLS + x]);
  const out = new Set();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const v = at(x, y);
    if (!v) continue;
    for (const [dx, dy] of WAYS) {
      if (at(x - dx, y - dy) === v) continue;
      let n = 1;
      while (at(x + dx * n, y + dy * n) === v) n++;
      if (n >= 3) for (let k = 0; k < n; k++) out.add((y + dy * k) * COLS + x + dx * k);
    }
  }
  return out;
}

/** Alt faller ned i hullene. */
export function settle(grid) {
  for (let x = 0; x < COLS; x++) {
    const col = [];
    for (let y = ROWS - 1; y >= 0; y--) if (grid[y * COLS + x]) col.push(grid[y * COLS + x]);
    for (let y = ROWS - 1; y >= 0; y--) grid[y * COLS + x] = col[ROWS - 1 - y] ?? 0;
  }
}

const free = (s, x, y) => x >= 0 && x < COLS && [0, 1, 2].every((k) => y + k < ROWS && (y + k < 0 || !s.grid[(y + k) * COLS + x]));

export default {
  keys: 'A/D – move · Space – shuffle · S – drop',
  start: (rand) => base({ lives: 1, grid: new Array(COLS * ROWS).fill(0), x: 3, y: -2, piece: stick(rand), next: stick(rand), fall: 0, flash: null, wait: 0, chain: 0, cleared: 0 }),
  step(s, dt, inp, rand) {
    if (s.flash) {
      // Rekkene blinker et øyeblikk, forsvinner, og det over faller – kanskje til en ny rekke.
      if ((s.wait -= dt) > 0) return;
      for (const i of s.flash) s.grid[i] = 0;
      settle(s.grid);
      s.flash = null;
      return check(s);
    }
    if (inp.tapX && free(s, s.x + inp.tapX, s.y)) s.x += inp.tapX;
    if (inp.hit || inp.tapY > 0) {
      s.piece.unshift(s.piece.pop());
      s.sfx.push('tick');
    }
    s.fall += dt * (inp.y < -0.4 ? 18 : 1.6 + Math.min(6, s.cleared / 12));
    while (s.fall >= 1) {
      s.fall -= 1;
      if (free(s, s.x, s.y + 1)) { s.y++; continue; }
      if (s.y < 0) { s.over = true; s.lives = 0; s.sfx.push('die'); return; }
      s.piece.forEach((v, k) => { s.grid[(s.y + k) * COLS + s.x] = v; });
      s.sfx.push('bounce');
      Object.assign(s, { piece: s.next, next: stick(rand), x: 3, y: -2, fall: 0, chain: 0 });
      return check(s);
    }
  },
  draw(s, pen, [a, b, c]) {
    const colors = [null, a, b, c, '#8dff7a'];
    const gem = (x, y, v) => {
      const [px, py] = [OX + x * CELL, OY + y * CELL];
      pen.rect(px + 1, py + 1, CELL - 2, CELL - 2, colors[v]);
      pen.rect(px + 2, py + 2, 4, 2, 'rgba(255,255,255,0.6)');
    };
    pen.rect(OX - 3, OY - 3, COLS * CELL + 6, ROWS * CELL + 6, b);
    pen.rect(OX, OY, COLS * CELL, ROWS * CELL, '#0d0813');
    const blink = s.flash && Math.floor(s.wait * 20) % 2;
    s.grid.forEach((v, i) => { if (v && !(blink && s.flash.has(i))) gem(i % COLS, Math.floor(i / COLS), v); });
    if (!s.flash) s.piece.forEach((v, k) => { if (s.y + k >= 0) gem(s.x, s.y + k, v); });
    pen.text('NEXT', 180, 48, 11, c);
    s.next.forEach((v, k) => gem(11.8, 2.4 + k, v));
    pen.text('MATCH 3', 180, 130, 11, a);
    pen.text(`${s.cleared}`, 180, 148, 14, '#ffffff');
  },
};

function check(s) {
  const m = matches(s.grid);
  if (!m.size) return;
  s.chain++;
  s.cleared += m.size;
  s.flash = m;
  s.wait = 0.35;
  gain(s, m.size * 60 * s.chain, s.chain > 1 ? 'level' : 'point');
}
