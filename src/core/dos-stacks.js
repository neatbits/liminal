// STACKS.EXE — eksklusivt 1984 ASCII-sokoban (bokkasse-puslespill) for den unike 3D CRT-PC-en på nivå 21 (The Library).
// Skyv bokkassene [□] inn på hyllemerkene [·] (blir [◆] når de står riktig) gjennom 5 håndlagde arkivrom.
// Kontroller: WASD/Piltaster: gå/skyv · Z: angre · R: start rom på nytt · N/P: neste/forrige rom · Q/Esc: DOS.
// Ren logikk (ingen DOM/Three.js).

const LEVELS = [
  {
    name: 'AISLE 01 — RETURNS CART',
    map: [
      '  #####  ',
      '###   ###',
      '# · $ @ #',
      '#   $ · #',
      '###   ###',
      '  #####  ',
    ],
  },
  {
    name: 'AISLE 02 — PERIODICALS',
    map: [
      '  ###### ',
      '  # ·· # ',
      '###  $ ##',
      '#   $@$ #',
      '#   #·  #',
      '#       #',
      '#########',
    ],
  },
  {
    name: 'AISLE 03 — MICROFICHE VAULT',
    map: [
      '  #####  ',
      '###   ###',
      '# · $ · #',
      '#  $@$  #',
      '#  #·#  #',
      '#       #',
      '#########',
    ],
  },
  {
    name: 'AISLE 04 — RESTRICTED FOLIO',
    map: [
      ' ######## ',
      ' #  ··  # ',
      '## $  $ ##',
      '#  #  #  #',
      '#   @$   #',
      '#  ·     #',
      '##########',
    ],
  },
  {
    name: 'AISLE 05 — CLOSED STACKS',
    map: [
      '  ###### ',
      '  # ·· # ',
      '###  # ##',
      '#  $ $  #',
      '#  # @# #',
      '#   $ · #',
      '###   ###',
      '  #####  ',
    ],
  },
];

function parseLevel(spec) {
  const walls = new Set();
  const goals = new Set();
  const boxes = new Set();
  let player = [1, 1];
  const h = spec.map.length;
  const w = Math.max(...spec.map.map((r) => r.length));
  spec.map.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const k = `${x},${y}`;
      if (ch === '#') walls.add(k);
      else if (ch === '·') goals.add(k);
      else if (ch === '$') boxes.add(k);
      else if (ch === '*') { goals.add(k); boxes.add(k); }
      else if (ch === '@') player = [x, y];
      else if (ch === '+') { goals.add(k); player = [x, y]; }
    });
  });
  return { w, h, walls, goals, boxes, player };
}

export class StacksGame {
  constructor({ best = 0, onBest = null } = {}) {
    this.best = Math.max(0, best || 0);
    this.onBest = onBest;
    this.idx = 0;
    this.solvedSet = new Set();
    this._load(0);
  }

  _load(i) {
    this.idx = (i + LEVELS.length) % LEVELS.length;
    this.st = parseLevel(LEVELS[this.idx]);
    this.moves = 0;
    this.undo = [];
    this.won = false;
    this.msg = 'Push every book crate [□] onto a shelf mark [·].';
  }

  tick() { return { changed: false }; }

  key(k, code = '') {
    const up = String(k || '').toUpperCase();
    if (code === 'Escape' || up === 'Q') return { quit: true, summary: `STACKS.EXE exited (${this.solvedSet.size}/${LEVELS.length} aisles shelved).` };
    if (up === 'R') { this._load(this.idx); return { changed: true, beep: 'start' }; }
    if (up === 'N') { this._load(this.idx + 1); return { changed: true, beep: 'step' }; }
    if (up === 'P') { this._load(this.idx - 1); return { changed: true, beep: 'step' }; }
    if (up === 'Z' || up === 'U') {
      const prev = this.undo.pop();
      if (!prev) return { changed: false };
      this.st.player = prev.player;
      this.st.boxes = new Set(prev.boxes);
      this.moves = Math.max(0, this.moves - 1);
      this.won = false;
      this.msg = 'Undid last step.';
      return { changed: true, beep: 'step' };
    }
    if (this.won && (k === 'Enter' || k === ' ')) { this._load(this.idx + 1); return { changed: true, beep: 'start' }; }
    if (this.won) return { changed: false };
    const dir = { ARROWUP: [0, -1], W: [0, -1], ARROWDOWN: [0, 1], S: [0, 1], ARROWLEFT: [-1, 0], A: [-1, 0], ARROWRIGHT: [1, 0], D: [1, 0] }[up];
    if (!dir) return { changed: false };
    const { walls, boxes, goals, player } = this.st;
    const nx = player[0] + dir[0], ny = player[1] + dir[1], nk = `${nx},${ny}`;
    if (walls.has(nk)) return { changed: false, beep: 'bump' };
    let pushed = false;
    if (boxes.has(nk)) {
      const bx = nx + dir[0], by = ny + dir[1], bk = `${bx},${by}`;
      if (walls.has(bk) || boxes.has(bk)) return { changed: false, beep: 'bump' };
      this.undo.push({ player: [...player], boxes: [...boxes] });
      boxes.delete(nk); boxes.add(bk);
      pushed = true;
    } else {
      this.undo.push({ player: [...player], boxes: [...boxes] });
    }
    if (this.undo.length > 80) this.undo.shift();
    player[0] = nx; player[1] = ny;
    this.moves += 1;
    let onGoal = 0;
    for (const g of goals) if (boxes.has(g)) onGoal += 1;
    if (onGoal === goals.size) {
      this.won = true;
      this.solvedSet.add(this.idx);
      if (this.solvedSet.size > this.best) { this.best = this.solvedSet.size; this.onBest?.(this.best); }
      this.msg = `AISLE CLEARED IN ${this.moves} MOVES! Press SPACE for next.`;
      return { changed: true, beep: 'level' };
    }
    const beep = pushed && goals.has(`${nx + dir[0]},${ny + dir[1]}`) ? 'pickup' : 'step';
    this.msg = `${LEVELS[this.idx].name} — ${onGoal}/${goals.size} shelved.`;
    return { changed: true, beep };
  }

  render() {
    const { w, h, walls, goals, boxes, player } = this.st;
    const GW = 56, GH = 15;
    const ox = Math.floor((GW - w * 2) / 2);
    const oy = Math.floor((GH - h) / 2);
    const border = `+${'-'.repeat(GW)}+`;
    const rows = [
      { text: `AISLE:${this.idx + 1}/${LEVELS.length}  MOVES:${String(this.moves).padStart(3, '0')}  CLEARED:${this.solvedSet.size}/${LEVELS.length}  BEST:${this.best}/${LEVELS.length}`, tone: 'hi' },
      { text: border, tone: 'dim' },
    ];
    for (let ry = 0; ry < GH; ry++) {
      const cells = Array(GW).fill(' ');
      const spans = [];
      const ly = ry - oy;
      if (ly >= 0 && ly < h) {
        for (let lx = 0; lx < w; lx++) {
          const k = `${lx},${ly}`, cx = ox + lx * 2;
          let ch = ' ', tone = 'fg';
          if (walls.has(k)) { ch = '#'; tone = 'dim'; }
          else if (player[0] === lx && player[1] === ly) { ch = '@'; tone = 'hi'; }
          else if (boxes.has(k) && goals.has(k)) { ch = '◆'; tone = 'hi'; }
          else if (boxes.has(k)) { ch = '□'; tone = 'hi'; }
          else if (goals.has(k)) { ch = '·'; tone = 'fg'; }
          if (ch !== ' ' && cx >= 0 && cx < GW) {
            cells[cx] = ch;
            if (walls.has(k) && cx + 1 < GW) { cells[cx + 1] = '#'; spans.push([cx + 2, '#', 'dim']); }
            if (tone !== 'fg') spans.push([cx + 1, ch, tone]);
          }
        }
      }
      rows.push({ text: `|${cells.join('')}|`, tone: 'fg', spans });
    }
    rows.push({ text: border, tone: 'dim' });
    rows.push({ text: this.msg.slice(0, 58), tone: this.won ? 'hi' : 'fg' });
    rows.push({ text: 'WASD/ARROWS:PUSH  Z:UNDO  R:RESET  N:NEXT  Q/ESC:DOS', tone: 'dim' });
    return {
      mode: 'app',
      title: 'STACKS.EXE // MERIDIAN LIBRARY ARCHIVE',
      right: `AISLE ${this.idx + 1}/${LEVELS.length} · ESC DOS`,
      rows,
      sig: `S|${this.idx}|${this.moves}|${this.won ? 1 : 0}|${player[0]},${player[1]}`,
    };
  }
}
