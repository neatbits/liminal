// CORRIDOR.EXE — 1984 ASCII-labyrintspill for 3D CRT-terminalene (MERIDIAN DOS v2.4).
// Prosedyregenererte etasjer av Sector 0 med ekte lommelykt-sikt i ASCII (# vegg, @ deg, K nøkkel,
// B batteri, D utgang, S skygge). Ren logikk (ingen DOM/Three.js).

const GW = 56;
const GH = 15;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Genererer én garantert sammenhengende etasje med rom, korridorer, nøkkel, batteri, dør og skygge. */
function makeFloor(floorNum, seed) {
  const rand = rng(seed + floorNum * 7919);
  const grid = Array.from({ length: GH }, () => Array(GW).fill('#'));
  const rooms = [];
  const carve = (x0, y0, x1, y1) => {
    for (let y = Math.max(1, y0); y <= Math.min(GH - 2, y1); y++) {
      for (let x = Math.max(1, x0); x <= Math.min(GW - 2, x1); x++) grid[y][x] = '.';
    }
  };
  for (let tries = 0; tries < 36 && rooms.length < 7; tries++) {
    const rw = 4 + Math.floor(rand() * 7);
    const rh = 3 + Math.floor(rand() * 4);
    const rx = 1 + Math.floor(rand() * (GW - rw - 2));
    const ry = 1 + Math.floor(rand() * (GH - rh - 2));
    if (rooms.some((r) => rx <= r.x + r.w + 1 && rx + rw + 1 >= r.x && ry <= r.y + r.h + 1 && ry + rh + 1 >= r.y)) continue;
    carve(rx, ry, rx + rw - 1, ry + rh - 1);
    const cx = Math.floor(rx + rw / 2), cy = Math.floor(ry + rh / 2);
    if (rooms.length) {
      const prev = rooms[rooms.length - 1];
      carve(Math.min(prev.cx, cx), prev.cy, Math.max(prev.cx, cx), prev.cy);
      carve(cx, Math.min(prev.cy, cy), cx, Math.max(prev.cy, cy));
    }
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx, cy });
  }
  if (!rooms.length) {
    carve(2, 2, GW - 3, GH - 3);
    rooms.push({ cx: 4, cy: 7 }, { cx: GW - 5, cy: 7 });
  }
  const open = [];
  for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) if (grid[y][x] === '.') open.push([x, y]);
  const px = rooms[0].cx, py = rooms[0].cy;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const byFar = [...open].sort((a, b) => dist(b, [px, py]) - dist(a, [px, py]));
  const [dx, dy] = byFar[0];
  const [kx, ky] = byFar[Math.min(byFar.length - 1, Math.floor(byFar.length * 0.35))];
  const batCell = open.find(([x, y]) => (x !== px || y !== py) && (x !== dx || y !== dy) && (x !== kx || y !== ky) && dist([x, y], [px, py]) > 8);
  const shadowCell = floorNum >= 2 ? byFar[Math.min(byFar.length - 1, Math.floor(byFar.length * 0.15))] : null;
  return {
    grid,
    seen: Array.from({ length: GH }, () => Array(GW).fill(false)),
    player: { x: px, y: py },
    door: { x: dx, y: dy },
    key: { x: kx, y: ky, taken: false },
    battery: batCell ? { x: batCell[0], y: batCell[1], taken: false } : null,
    shadow: shadowCell ? { x: shadowCell[0], y: shadowCell[1], tick: 0 } : null,
  };
}

export class CorridorGame {
  constructor({ best = 1, onBest = null, seed = Date.now() & 0xffff } = {}) {
    this.best = Math.max(1, best || 1);
    this.onBest = onBest;
    this.seed = seed;
    this._reset();
  }

  _reset() {
    this.floor = 1;
    this.bat = 100;
    this.turns = 0;
    this.over = false;
    this.msg = 'Find key [K], then reach the exit door [D].';
    this._enterFloor(1);
  }

  _enterFloor(n) {
    this.floor = n;
    if (n > this.best) { this.best = n; this.onBest?.(n); }
    this.state = makeFloor(n, this.seed);
    this._updateLight();
  }

  _lightRadius() {
    return this.bat <= 0 ? 2.4 : 3.4 + (this.bat / 100) * 4.2;
  }

  _updateLight() {
    const { player, seen } = this.state;
    const r = this._lightRadius();
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        if (Math.hypot(x - player.x, y - player.y) <= r) seen[y][x] = true;
      }
    }
  }

  tick() { return { changed: false }; }

  key(k, code = '') {
    const up = String(k || '').toUpperCase();
    if (code === 'Escape' || up === 'Q') return { quit: true, summary: `CORRIDOR.EXE exited (Floor ${this.floor} · Best ${this.best}).` };
    if (up === 'R') { this._reset(); return { changed: true, beep: 'start' }; }
    if (this.over) return { changed: false };
    const dir = { ARROWUP: [0, -1], W: [0, -1], ARROWDOWN: [0, 1], S: [0, 1], ARROWLEFT: [-1, 0], A: [-1, 0], ARROWRIGHT: [1, 0], D: [1, 0] }[up];
    if (!dir) return { changed: false };
    const { grid, player, key, battery, door, shadow } = this.state;
    const nx = player.x + dir[0], ny = player.y + dir[1];
    if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || grid[ny][nx] === '#') return { changed: false, beep: 'bump' };
    player.x = nx; player.y = ny;
    this.turns += 1;
    this.bat = Math.max(0, this.bat - 1.15);
    let beep = 'step';
    if (!key.taken && nx === key.x && ny === key.y) {
      key.taken = true;
      this.msg = 'Picked up brass key [K]! Exit door [D] is unlocked.';
      beep = 'pickup';
    } else if (battery && !battery.taken && nx === battery.x && ny === battery.y) {
      battery.taken = true;
      this.bat = Math.min(100, this.bat + 38);
      this.msg = 'Fresh cell [B] loaded (+38% flashlight battery).';
      beep = 'pickup';
    } else if (nx === door.x && ny === door.y) {
      if (key.taken) {
        this.bat = Math.min(100, this.bat + 18);
        this._enterFloor(this.floor + 1);
        this.msg = this.floor === 2 ? 'Floor 2: Something moves in the dark [S]...' : `Descended to Floor ${this.floor}. Keep moving.`;
        return { changed: true, beep: 'level' };
      }
      this.msg = 'Exit door [D] is locked — find the key [K] first.';
      beep = 'bump';
    } else if (this.bat <= 15 && this.bat > 0) {
      this.msg = 'Flashlight battery critically low!';
    }
    if (shadow) {
      shadow.tick += 1;
      const inBeam = Math.hypot(shadow.x - player.x, shadow.y - player.y) <= this._lightRadius();
      if (shadow.tick >= (inBeam ? 3 : 2)) {
        shadow.tick = 0;
        const stepX = Math.sign(player.x - shadow.x), stepY = Math.sign(player.y - shadow.y);
        const tries = Math.abs(player.x - shadow.x) >= Math.abs(player.y - shadow.y) ? [[stepX, 0], [0, stepY]] : [[0, stepY], [stepX, 0]];
        for (const [sx, sy] of tries) {
          if ((sx || sy) && grid[shadow.y + sy]?.[shadow.x + sx] === '.') { shadow.x += sx; shadow.y += sy; break; }
        }
      }
      if (shadow.x === player.x && shadow.y === player.y) {
        this.over = true;
        this.msg = `THE SHADOW CAUGHT YOU ON FLOOR ${this.floor} (BEST ${this.best}) — R:RETRY`;
        this._updateLight();
        return { changed: true, beep: 'gameover' };
      }
    }
    this._updateLight();
    return { changed: true, beep };
  }

  render() {
    const { grid, seen, player, key, battery, door, shadow } = this.state;
    const r = this._lightRadius();
    const border = `+${'-'.repeat(GW)}+`;
    const rows = [
      { text: `FL:${String(this.floor).padStart(2, '0')}  BEST:${String(this.best).padStart(2, '0')}  BAT:${String(Math.round(this.bat)).padStart(3, ' ')}%  KEY:${key.taken ? 'YES' : 'NO '}`, tone: 'hi' },
      { text: border, tone: 'dim' },
    ];
    for (let y = 0; y < GH; y++) {
      let line = '|';
      const spans = [];
      for (let x = 0; x < GW; x++) {
        const d = Math.hypot(x - player.x, y - player.y);
        const lit = d <= r;
        let ch = ' ';
        let tone = lit ? 'fg' : 'dim';
        if (x === player.x && y === player.y) { ch = '@'; tone = 'hi'; }
        else if (shadow && lit && x === shadow.x && y === shadow.y) { ch = 'S'; tone = 'hi'; }
        else if (!key.taken && lit && x === key.x && y === key.y) { ch = 'K'; tone = 'hi'; }
        else if (battery && !battery.taken && lit && x === battery.x && y === battery.y) { ch = 'B'; tone = 'hi'; }
        else if (seen[y][x] && x === door.x && y === door.y) { ch = 'D'; tone = key.taken ? 'hi' : 'fg'; }
        else if (seen[y][x]) { ch = grid[y][x] === '#' ? '#' : (lit ? '·' : ' '); }
        line += ch;
        if (tone !== 'fg' && ch !== ' ') spans.push([x + 1, ch, tone]);
      }
      rows.push({ text: `${line}|`, tone: 'fg', spans });
    }
    rows.push({ text: border, tone: 'dim' });
    rows.push({ text: this.msg.slice(0, 58), tone: this.over ? 'hi' : 'fg' });
    rows.push({ text: 'WASD/ARROWS:MOVE     R:RESTART     Q/ESC:EXIT TO DOS', tone: 'dim' });
    return {
      mode: 'app',
      title: 'CORRIDOR.EXE // SECTOR 0 LABYRINTH',
      right: `FL ${this.floor} · ESC DOS`,
      rows,
      sig: `C|${this.floor}|${player.x},${player.y}|${this.turns}|${this.over ? 1 : 0}|${Math.round(this.bat)}`,
    };
  }
}
