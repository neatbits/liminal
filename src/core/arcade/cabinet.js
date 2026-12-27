// Kabinettet rundt et arkadespill: tittelbildet med rekorden, spillet, og GAME OVER. Det samme for alle ti (index.js). Ren logikk;
// tegner på en `pen` (kit.js). Lydene hentes med sounds() av den som viser skjermen (view3d/arcade-play.js).
import { ARCADE_VARIANTS } from '../arcades.js';
import { GAMES } from './index.js';
import { W, H, TOP } from './kit.js';

export const FIRST_HIGH = 12500; // rekorden som er malt på maskinene
const REPEAT = [0.22, 0.09]; // s: før en holdt retning gjentas, og mellom gjentakelsene
const REST = 0.7; // s: så lenge GAME OVER står før man kan begynne igjen

const sign = (v) => (v > 0.4 ? 1 : v < -0.4 ? -1 : 0);

export class Cabinet {
  /** @param v varianten (core/arcades.js), high: rekorden */
  constructor(v, high = FIRST_HIGH, rand = Math.random) {
    this.info = ARCADE_VARIANTS[v];
    this.game = GAMES[this.info.motif];
    this.rand = rand;
    this.high = Math.max(FIRST_HIGH, high || 0);
    this.phase = 'title'; // 'title' | 'play' | 'over'
    this.t = 0;
    this.record = false; // slo rekorden i dette spillet
    this.state = this.game.start(rand);
    this.held = { fire: true, x: 0, y: 0, wx: 0, wy: 0 }; // fire: mellomrom holdt fra før teller ikke som et trykk
    this.queue = [];
  }

  /** Trykk i én retning: straks, og så gjentatt mens den holdes. */
  _tap(axis, value, dt) {
    const h = this.held, now = sign(value), wait = `w${axis}`;
    if (now !== h[axis]) {
      h[axis] = now;
      h[wait] = REPEAT[0];
      return now;
    }
    if (!now || (h[wait] -= dt) > 0) return 0;
    h[wait] = REPEAT[1];
    return now;
  }

  /** @param raw { x, y (opp), fire }: det som holdes nå */
  update(dt, { x = 0, y = 0, fire = false } = {}) {
    this.t += dt;
    const hit = fire && !this.held.fire;
    this.held.fire = fire;
    const inp = { x, y, fire, hit, tapX: this._tap('x', x, dt), tapY: this._tap('y', y, dt) };
    if (this.phase !== 'play') {
      if (hit && (this.phase === 'title' || this.t > REST)) this._start();
      return;
    }
    const s = this.state;
    s.t += dt;
    if (s.safe > 0) s.safe -= dt;
    this.game.step(s, dt, inp, this.rand);
    this.queue.push(...s.sfx.splice(0));
    if (s.score > this.high) {
      if (!this.record) this.queue.push('level');
      this.record = true;
      this.high = s.score;
    }
    if (s.over) {
      this.phase = 'over';
      this.t = 0;
      this.queue.push('over');
    }
  }

  _start() {
    this.state = this.game.start(this.rand);
    this.phase = 'play';
    this.t = 0;
    this.record = false;
    this.queue.push('start');
  }

  /** Lydene siden sist, uten like. */
  sounds() {
    return [...new Set(this.queue.splice(0))];
  }

  draw(pen) {
    const { info, state: s } = this, [a, b, c] = info.colors, num = (n) => String(Math.min(999999, n)).padStart(6, '0');
    pen.rect(0, 0, W, H, info.background);
    this.game.draw(s, pen, info.colors);
    pen.rect(0, 0, W, TOP, '#05060a');
    pen.text(num(s.score), 6, 13, 12, '#ffffff', 'left');
    pen.text(`HI ${num(this.high)}`, W / 2 + 12, 13, 12, c);
    for (let k = 0; k < s.lives; k++) pen.rect(W - 12 - k * 11, 6, 7, 7, a);
    if (this.phase === 'play') return;
    pen.rect(0, TOP, W, H - TOP, 'rgba(4,5,12,0.72)');
    const blink = Math.floor(this.t * 2) % 2 === 0;
    if (this.phase === 'title') {
      pen.text(info.name, W / 2 + 1.5, 71.5, 25, b);
      pen.text(info.name, W / 2, 70, 25, c);
      this.game.keys.split(' · ').forEach((line, k) => pen.text(line, W / 2, 104 + k * 15, 11, '#ffffff'));
    } else {
      pen.text('GAME OVER', W / 2, 78, 27, b);
      pen.text(num(s.score), W / 2, 106, 19, '#ffffff');
      if (this.record) pen.text('NEW HIGH SCORE', W / 2, 128, 13, c);
    }
    if (blink) pen.text(this.phase === 'title' ? 'PRESS SPACE TO START' : 'SPACE – PLAY AGAIN', W / 2, 172, 13, a);
  }
}
