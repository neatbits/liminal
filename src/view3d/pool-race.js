// Andeløpet (Race på kontrollbordet, view3d/pool-controls.js; core/pool-race.js): første trykk stiller opp noen ender, flere trykk bytter
// hvem man gjetter på (den snurrer, så man ser hvem det er), og etter noen sekunder uten trykk slippes alle i toppen av sklien. Den første
// som når båndet, vinner. Bordet viser det, og en beskjed sier hvordan det gikk.
import { RACE, lineUp, ordinal, raceOutcome } from '../core/pool-race.js';
import { DUCKS } from '../world/duck-loop.js';

export class PoolRace {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.state = 'idle'; // idle | pick | running | done
    this.runners = [];
    this.pick = 0;
    this.left = 0;
    this.result = null;
  }

  get v() {
    return this.run.ex.v;
  }

  _name(d) {
    return this.run.keep.kindOf(d.i).label;
  }

  /** Trykk på skjermen. */
  press() {
    if (this.state === 'running') return this.v.hud.flash('The race is on.', 1500);
    if (this.state === 'pick') {
      this._spin(false);
      this.pick = (this.pick + 1) % this.runners.length;
      this.left = RACE.PICK;
      return this._spin(true);
    }
    const loop = this.run.loop;
    this.runners = loop ? lineUp(loop.ducks, Math.random) : [];
    if (this.runners.length < 2) {
      this.runners = [];
      return this.v.hud.flash('Not enough ducks for a race yet.', 2500);
    }
    Object.assign(this, { state: 'pick', pick: 0, left: RACE.PICK, result: null });
    this._spin(true);
    this.v.hud.flash(`${this.runners.length} ducks line up. Press again to change your pick – they go in a few seconds.`, 4000);
  }

  _spin(on) {
    const d = this.runners[this.pick];
    if (d) d.spin = on;
  }

  /** Hver ramme: nedtellingen, starten, og hvem som når båndet. */
  update(dt) {
    if (this.state === 'pick') {
      this.left -= dt;
      if (this.left <= 0) this._start();
    } else if (this.state === 'running') {
      this.time += dt;
      for (const d of this.runners) if (d.state === 'belt' && !this.finished.includes(d.i)) this.finished.push(d.i);
      if (this.finished.length === this.runners.length || this.time > RACE.LIMIT) this._end();
    }
  }

  /** Alle slippes i toppen av sklien, tett etter hverandre (de glir dit fra der de var). */
  _start() {
    this._spin(false);
    this.runners.forEach((d, k) => Object.assign(d, { state: 'slide', s: k * RACE.GAP, v: DUCKS.SLIDE.wet, from: [d.x, d.z] }));
    Object.assign(this, { state: 'running', finished: [], time: 0 });
    this.v.hud.flash(`Go! Your pick: ${this._name(this.runners[this.pick])}.`, 2500);
  }

  _end() {
    const out = raceOutcome(this.finished, this.runners, this.runners[this.pick].i);
    const byI = (i) => this.runners.find((d) => d.i === i);
    const winner = out.winner !== null ? this._name(byI(out.winner)) : null;
    this.result = { ...out, winnerName: winner };
    this.state = 'done';
    const pick = this._name(this.runners[this.pick]);
    const text = !winner ? 'Nobody reached the belt.'
      : out.won ? `${winner} wins – your pick! Well guessed.`
      : `${winner} wins. Your pick, ${pick}, came ${out.place ? ordinal(out.place) : 'nowhere'}.`;
    this.v.hud.flash(text, 5000);
    if (out.won) this.run.keep.wonRace();
  }

  /** Skjermen på bordet: { main, sub }. */
  show() {
    if (this.state === 'pick') return { main: this._name(this.runners[this.pick]), sub: `your pick · go in ${Math.ceil(this.left)} s`, n: 0 };
    if (this.state === 'running') return { main: 'Racing', sub: `${this.finished.length} of ${this.runners.length} at the belt`, n: 0 };
    if (this.state === 'done') return { main: this.result.winnerName ?? '—', sub: this.result.won ? 'won – your pick!' : 'won the last race', n: 0 };
    return { main: 'Ready', sub: 'press to line up', n: 0 };
  }

  hint() {
    return this.state === 'pick' ? 'race: change your pick' : this.state === 'running' ? 'race: running' : 'race: line up the ducks';
  }

  stop() {
    this._spin(false);
    this.state = 'idle';
    this.runners = [];
  }
}
