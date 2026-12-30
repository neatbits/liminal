// RELAY.EXE — klassisk 1984 DOS-Snake / kommunal strømlinje-ruting for 3D CRT-terminalene.
// Styr den lysende strømkabelen rundt i Sector 0-rutenettet og koble sammen ◆-noder uten å treffe
// vegger eller egen kabel. Kjører i sanntid via tick(dt). Ren logikk (ingen DOM/Three.js).

const AW = 56;
const AH = 15;

const HEAD = { '1,0': '►', '-1,0': '◄', '0,-1': '▲', '0,1': '▼' };

function segChar(prev, cur, next) {
  const ax = prev[0] - cur[0], ay = prev[1] - cur[1];
  const bx = next[0] - cur[0], by = next[1] - cur[1];
  if (ax === -bx && ay === 0 && by === 0) return '═';
  if (ay === -by && ax === 0 && bx === 0) return '║';
  const has = (dx, dy) => (ax === dx && ay === dy) || (bx === dx && by === dy);
  if (has(1, 0) && has(0, 1)) return '╔';
  if (has(-1, 0) && has(0, 1)) return '╗';
  if (has(1, 0) && has(0, -1)) return '╚';
  if (has(-1, 0) && has(0, -1)) return '╝';
  return '═';
}

export class RelayGame {
  constructor({ best = 0, onBest = null, rand = Math.random } = {}) {
    this.best = Math.max(0, best || 0);
    this.onBest = onBest;
    this.rand = rand;
    this._reset();
  }

  _reset() {
    const cx = Math.floor(AW / 2), cy = Math.floor(AH / 2);
    this.snake = [[cx, cy], [cx - 1, cy], [cx - 2, cy], [cx - 3, cy]];
    this.dir = [1, 0];
    this.queue = [];
    this.score = 0;
    this.links = 0;
    this.paused = false;
    this.over = false;
    this.acc = 0;
    this.stepId = 0;
    this.bonus = null; // { x, y, ttl }
    this.node = this._freeCell();
    this.msg = 'Link power nodes [◆] without crossing the grid.';
  }

  _freeCell() {
    const used = new Set(this.snake.map(([x, y]) => `${x},${y}`));
    if (this.node) used.add(`${this.node[0]},${this.node[1]}`);
    if (this.bonus) used.add(`${this.bonus.x},${this.bonus.y}`);
    for (let i = 0; i < 400; i++) {
      const x = Math.floor(this.rand() * AW), y = Math.floor(this.rand() * AH);
      if (!used.has(`${x},${y}`)) return [x, y];
    }
    for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) if (!used.has(`${x},${y}`)) return [x, y];
    return [0, 0];
  }

  _stepInterval() {
    const base = Math.max(0.068, 0.135 - this.links * 0.0024);
    // Litt langsommere vertikalt fordi tegn er høyere enn de er brede på CRT-skjermen.
    return this.dir[1] !== 0 ? base * 1.25 : base;
  }

  key(k, code = '') {
    const up = String(k || '').toUpperCase();
    if (code === 'Escape' || up === 'Q') return { quit: true, summary: `RELAY.EXE exited (Score ${this.score} · Best ${this.best}).` };
    if (up === 'R') { this._reset(); return { changed: true, beep: 'start' }; }
    if (up === 'P' || k === ' ') {
      if (this.over) { this._reset(); return { changed: true, beep: 'start' }; }
      this.paused = !this.paused;
      this.msg = this.paused ? 'PAUSED — press P or SPACE to resume.' : 'Relay live.';
      return { changed: true, beep: 'step' };
    }
    const want = { ARROWUP: [0, -1], W: [0, -1], ARROWDOWN: [0, 1], S: [0, 1], ARROWLEFT: [-1, 0], A: [-1, 0], ARROWRIGHT: [1, 0], D: [1, 0] }[up];
    if (!want || this.over || this.paused) return { changed: false };
    const last = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    if ((want[0] === -last[0] && want[1] === -last[1]) || (want[0] === last[0] && want[1] === last[1])) return { changed: false };
    if (this.queue.length < 2) this.queue.push(want);
    return { changed: false };
  }

  tick(dt) {
    if (this.over || this.paused) return { changed: false };
    this.acc += Math.min(dt, 0.1);
    const step = this._stepInterval();
    if (this.acc < step) return { changed: false };
    this.acc -= step;
    if (this.queue.length) this.dir = this.queue.shift();
    const [hx, hy] = this.snake[0];
    const nx = hx + this.dir[0], ny = hy + this.dir[1];
    const hitWall = nx < 0 || ny < 0 || nx >= AW || ny >= AH;
    const hitSelf = this.snake.slice(0, -1).some(([x, y]) => x === nx && y === ny);
    if (hitWall || hitSelf) {
      this.over = true;
      this.msg = `SHORT CIRCUIT! SCORE ${this.score} (BEST ${this.best}) — R:RETRY`;
      this.stepId += 1;
      return { changed: true, beep: 'gameover' };
    }
    this.snake.unshift([nx, ny]);
    let beep = null;
    if (nx === this.node[0] && ny === this.node[1]) {
      this.score += 10;
      this.links += 1;
      this.node = this._freeCell();
      if (this.links % 5 === 0 && !this.bonus) {
        const [bx, by] = this._freeCell();
        this.bonus = { x: bx, y: by, ttl: 42 };
      }
      this.msg = `Node linked! Grid load ${this.links} · Score ${this.score}.`;
      beep = 'pickup';
    } else if (this.bonus && nx === this.bonus.x && ny === this.bonus.y) {
      this.score += 30;
      this.bonus = null;
      this.msg = 'SURGE BONUS +30!';
      beep = 'level';
    } else {
      this.snake.pop();
    }
    if (this.bonus && --this.bonus.ttl <= 0) this.bonus = null;
    if (this.score > this.best) { this.best = this.score; this.onBest?.(this.score); }
    this.stepId += 1;
    return { changed: true, beep };
  }

  render() {
    const border = `+${'-'.repeat(AW)}+`;
    const grid = Array.from({ length: AH }, () => Array(AW).fill(' '));
    const spansByRow = Array.from({ length: AH }, () => []);
    grid[this.node[1]][this.node[0]] = '◆';
    spansByRow[this.node[1]].push([this.node[0] + 1, '◆', 'hi']);
    if (this.bonus) {
      grid[this.bonus.y][this.bonus.x] = '★';
      spansByRow[this.bonus.y].push([this.bonus.x + 1, '★', 'hi']);
    }
    for (let i = this.snake.length - 1; i >= 0; i--) {
      const [x, y] = this.snake[i];
      let ch = '═';
      if (i === 0) ch = HEAD[`${this.dir[0]},${this.dir[1]}`] ?? '►';
      else if (i === this.snake.length - 1) ch = this.snake[i - 1][0] !== x ? '═' : '║';
      else ch = segChar(this.snake[i - 1], this.snake[i], this.snake[i + 1]);
      grid[y][x] = ch;
      if (i === 0) spansByRow[y].push([x + 1, ch, 'hi']);
    }
    const rows = [
      { text: `SCORE:${String(this.score).padStart(4, '0')}   BEST:${String(this.best).padStart(4, '0')}   NODES:${String(this.links).padStart(2, '0')}`, tone: 'hi' },
      { text: border, tone: 'dim' },
      ...grid.map((row, y) => ({ text: `|${row.join('')}|`, tone: 'fg', spans: spansByRow[y] })),
      { text: border, tone: 'dim' },
      { text: this.msg.slice(0, 58), tone: this.over ? 'hi' : 'fg' },
      { text: 'WASD/ARROWS:STEER   P:PAUSE   R:RESTART   Q/ESC:DOS', tone: 'dim' },
    ];
    return {
      mode: 'app',
      title: 'RELAY.EXE // SECTOR 0 GRID LINK',
      right: `${this.score} PTS · ESC DOS`,
      rows,
      sig: `R|${this.stepId}|${this.paused ? 1 : 0}|${this.over ? 1 : 0}`,
    };
  }
}
