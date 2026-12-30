// SECTOR.EXE — eksklusiv 1984 tekstmodus-minesveiper (sikringsskanner) for den unike 3D CRT-PC-en på nivå 85 (Office).
// Kartlegg døde ballaster/sikringer [✕] i et 14 × 10 rutenett over Sector 0 med piltaster, Space (skann) og F (flagg).
// Første skann er alltid garantert trygt (åpner et trygt felt). Ren logikk (ingen DOM/Three.js).

const BW = 14;
const BH = 10;
const MINES = 20;

export class SectorGame {
  constructor({ best = 0, onBest = null, rand = Math.random } = {}) {
    this.best = Math.max(0, best || 0); // antall fullførte rutenett
    this.onBest = onBest;
    this.rand = rand;
    this._reset();
  }

  _reset() {
    this.cx = Math.floor(BW / 2);
    this.cy = Math.floor(BH / 2);
    this.mines = new Set();
    this.open = new Set();
    this.flags = new Set();
    this.seeded = false;
    this.over = false;
    this.won = false;
    this.step = 0;
    this.msg = `Isolate ${MINES} dead ballasts. SPACE:probe  F:flag.`;
  }

  _seed(safeX, safeY) {
    this.seeded = true;
    const pool = [];
    for (let y = 0; y < BH; y++) {
      for (let x = 0; x < BW; x++) {
        if (Math.abs(x - safeX) <= 1 && Math.abs(y - safeY) <= 1) continue;
        pool.push([x, y]);
      }
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (let i = 0; i < Math.min(MINES, pool.length); i++) this.mines.add(`${pool[i][0]},${pool[i][1]}`);
  }

  _adj(x, y) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((dx || dy) && this.mines.has(`${x + dx},${y + dy}`)) n += 1;
    }
    return n;
  }

  _reveal(sx, sy) {
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      const k = `${x},${y}`;
      if (x < 0 || y < 0 || x >= BW || y >= BH || this.open.has(k) || this.flags.has(k)) continue;
      this.open.add(k);
      if (this._adj(x, y) === 0) {
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx || dy) q.push([x + dx, y + dy]);
      }
    }
  }

  tick() { return { changed: false }; }

  key(k, code = '') {
    const up = String(k || '').toUpperCase();
    if (code === 'Escape' || up === 'Q') return { quit: true, summary: `SECTOR.EXE exited (Cleared grids: ${this.best}).` };
    if (up === 'R') { this._reset(); return { changed: true, beep: 'start' }; }
    const dir = { ARROWUP: [0, -1], W: [0, -1], ARROWDOWN: [0, 1], S: [0, 1], ARROWLEFT: [-1, 0], A: [-1, 0], ARROWRIGHT: [1, 0], D: [1, 0] }[up];
    if (dir) {
      this.cx = (this.cx + dir[0] + BW) % BW;
      this.cy = (this.cy + dir[1] + BH) % BH;
      this.step += 1;
      return { changed: true, beep: 'step' };
    }
    if (this.over || this.won) {
      if (k === ' ' || k === 'Enter') { this._reset(); return { changed: true, beep: 'start' }; }
      return { changed: false };
    }
    const ck = `${this.cx},${this.cy}`;
    if (up === 'F') {
      if (this.open.has(ck)) return { changed: false };
      if (this.flags.has(ck)) this.flags.delete(ck); else this.flags.add(ck);
      this.step += 1;
      this.msg = `Flags placed: ${this.flags.size} / ${MINES}.`;
      return { changed: true, beep: 'step' };
    }
    if (k === ' ' || k === 'Enter') {
      if (this.flags.has(ck) || this.open.has(ck)) return { changed: false };
      if (!this.seeded) this._seed(this.cx, this.cy);
      this.step += 1;
      if (this.mines.has(ck)) {
        this.over = true;
        for (const m of this.mines) this.open.add(m);
        this.msg = 'BALLAST ARC FAULT! Grid tripped — press R or SPACE.';
        return { changed: true, beep: 'gameover' };
      }
      this._reveal(this.cx, this.cy);
      if (this.open.size >= BW * BH - this.mines.size) {
        this.won = true;
        this.best += 1;
        this.onBest?.(this.best);
        this.msg = `SECTOR GRID STABILIZED! Cleared: ${this.best} — R for next.`;
        return { changed: true, beep: 'level' };
      }
      this.msg = `Safe cells cleared: ${this.open.size}/${BW * BH - this.mines.size}.`;
      return { changed: true, beep: 'pickup' };
    }
    return { changed: false };
  }

  render() {
    const GW = 56, GH = 15;
    const ox = Math.floor((GW - BW * 3) / 2);
    const oy = Math.floor((GH - BH) / 2);
    const border = `+${'-'.repeat(GW)}+`;
    const left = Math.max(0, MINES - this.flags.size);
    const rows = [
      { text: `FAULTS:${String(left).padStart(2, '0')}  FLAGS:${String(this.flags.size).padStart(2, '0')}/${MINES}  CLEARED:${this.best}  POS:${String(this.cx + 1).padStart(2, '0')},${String(this.cy + 1).padStart(2, '0')}`, tone: 'hi' },
      { text: border, tone: 'dim' },
    ];
    for (let ry = 0; ry < GH; ry++) {
      const cells = Array(GW).fill(' ');
      const spans = [];
      const ly = ry - oy;
      if (ly >= 0 && ly < BH) {
        for (let lx = 0; lx < BW; lx++) {
          const k = `${lx},${ly}`, cur = lx === this.cx && ly === this.cy;
          let ch = '·', tone = 'dim';
          if (this.flags.has(k) && !this.open.has(k)) { ch = '⚑'; tone = 'hi'; }
          else if (this.open.has(k)) {
            if (this.mines.has(k)) { ch = '✕'; tone = 'hi'; }
            else { const n = this._adj(lx, ly); ch = n ? String(n) : ' '; tone = n ? 'fg' : 'dim'; }
          }
          const base = ox + lx * 3;
          const L = cur ? '[' : ' ', R = cur ? ']' : ' ';
          cells[base] = L; cells[base + 1] = ch; cells[base + 2] = R;
          if (cur) { spans.push([base + 1, L, 'hi'], [base + 2, ch, 'hi'], [base + 3, R, 'hi']); }
          else if (tone !== 'fg' && ch !== ' ') spans.push([base + 2, ch, tone]);
        }
      }
      rows.push({ text: `|${cells.join('')}|`, tone: 'fg', spans });
    }
    rows.push({ text: border, tone: 'dim' });
    rows.push({ text: this.msg.slice(0, 58), tone: this.over || this.won ? 'hi' : 'fg' });
    rows.push({ text: 'WASD/ARROWS:MOVE  SPACE:PROBE  F:FLAG  R:NEW  ESC:DOS', tone: 'dim' });
    return {
      mode: 'app',
      title: 'SECTOR.EXE // BALLAST FAULT SCANNER',
      right: `${left} LEFT · ESC DOS`,
      rows,
      sig: `X|${this.step}|${this.cx},${this.cy}|${this.over ? 1 : 0}|${this.won ? 1 : 0}`,
    };
  }
}
