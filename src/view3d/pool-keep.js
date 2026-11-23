// Det Pool Day husker og teller (core/pool-keep.js, lagret i rekordene): klokka, kontrollbordet og endene settes tilbake når man kommer,
// tellerne (ender ned sklien, egne turer, soloppganger, tid) går mens man er der, en ny sort and kommer hvert minutt (core/pool-ducks.js;
// tavla teller ned; man kan ikke lage flere selv), øyeblikkene (core/pool-moments.js) oppdages, tavla (world/pool-board.js) viser det,
// og setningen når man går ut (summary). Alt lagres jevnlig og når man går, og prestasjonene sjekkes da (view3d/achievements.js).
import { loadRuns, saveRuns } from '../core/storage.js';
import { readPoolDay, withPoolDay, boardRows, poolDayLine } from '../core/pool-keep.js';
import { KINDS, PLAIN, kindFor, kindDue } from '../core/pool-ducks.js';
import { MomentWatch, momentHint } from '../core/pool-moments.js';
import { dayClock, dawnsBetween, TIME_SPEEDS } from '../core/day-arc.js';
import { SWELL } from '../world/swell.js';
import { BOARD, createPoolBoard, boardLines } from '../world/pool-board.js';
import { noteAchievements } from './achievements.js';
import { CONTROLS } from './pool-controls.js';

export const KEEP = Object.freeze({ SAVE: 20, BOARD: 1 }); // sekunder mellom lagringene og mellom hver gang tavla oppdateres

export class PoolKeep {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.rec = null;
    this.visit = null;
    this.board = null;
  }

  get v() {
    return this.run.ex.v;
  }

  /** Når man kommer: det som huskes (readPoolDay). Returnerer det. */
  start() {
    const sizes = { waves: SWELL.LEVELS.length, jets: CONTROLS.JETS.length, flow: CONTROLS.FLOW.length, hall: CONTROLS.HALL.length,
      pool: CONTROLS.POOL.length, snow: CONTROLS.SNOW.length, time: TIME_SPEEDS.length, fire: CONTROLS.FIRE.length };
    const seed = 1 + Math.floor(Math.random() * 0x7ffffffe); // rekkefølgen sortene kommer i, første gang
    this.rec = readPoolDay(loadRuns().poolDay, { sizes, seed });
    this.first = this.rec.visits === 0;
    this.rec.visits++;
    this.visit = { seconds: 0, slid: 0, rides: 0, dawns: 0, kinds: [], moments: [], night: false };
    this.watch = new MomentWatch(this.rec.moments);
    this.saveIn = KEEP.SAVE;
    this.boardIn = 0;
    this.riding = false;
    this.slid = 0;
    return this.rec;
  }

  /** Sekunder til neste and, eller null når alle er her (kontrollbordet og tavla). */
  get next() {
    return this.rec ? boardRows(this.rec).next : null;
  }

  /** Sorten til and nr. i (world/ducks.js): endene er samlingen. */
  kindOf(i) {
    return this.rec ? kindFor(i, this.rec.kinds) : PLAIN;
  }

  /** Verdenen som vises: tavla på veggen. Endene i den nye DuckLoop-en har talt null. */
  attach(world) {
    this.board?.dispose();
    this.board = createPoolBoard();
    world.group.add(this.board.group);
    this.boardIn = 0;
    this.slid = this.run.loop?.slid ?? 0;
  }

  /** En ny sort (hvert minutt, core/pool-ducks.js kindDue): ned i det øvre bassenget, som and nr. kinds.length. */
  _arrive(kind) {
    const rec = this.rec, loop = this.run.loop;
    rec.lastKind = rec.counts.presence;
    const [d] = loop.add(1);
    if (!d) return;
    rec.kinds.push(kind.id);
    this.visit.kinds.push(kind.id);
    this.run.parts?.ducks.setKind(d.i, kind);
    const n = `(${rec.kinds.length} of ${KINDS.length})`;
    this.v.hud.flash(kind.rare ? `That one is shiny. A golden duck ${n}` : `New duck: ${kind.label} ${n}`, kind.rare ? 5000 : 3500);
    this._save();
  }

  /** Man har sett bjørnen (view3d/pool-wonders.js): telles, og prestasjonen sjekkes. */
  sawBear() {
    if (!this.rec) return;
    this.rec.counts.bears++;
    this.visit.bears = (this.visit.bears ?? 0) + 1;
    this._save();
  }

  /** Det øyeblikkene ser på (core/pool-moments.js). */
  _ctx(t, day) {
    const run = this.run, { basin, lower } = run.run.level.poolDay;
    const w = this.v.walk.walker;
    const [h, m] = dayClock(t).split(':').map(Number);
    const where = run._inside(basin) && w.floorY < basin.water ? 'upper' : run._inside(lower) ? 'lower' : null;
    return { desk: run.controls?.state ?? {}, hour: h + m / 60, night: day.night, where, boat: run.boat.active, ducks: this.rec.kinds.length };
  }

  /** Hver ramme: dt i sekunder (ekte), klokka fra t0 til t1, day = dayAt(t1). */
  update(dt, t0, t1, day, parts) {
    const rec = this.rec, visit = this.visit, loop = this.run.loop;
    if (!rec) return;
    rec.t = t1;
    rec.counts.presence += dt;
    visit.seconds += dt;
    const slid = (loop?.slid ?? 0) - this.slid;
    this.slid = loop?.slid ?? 0;
    rec.counts.slid += Math.max(0, slid);
    visit.slid += Math.max(0, slid);
    const riding = this.v.walk.rider?.active ?? false;
    if (riding && !this.riding) {
      rec.counts.rides++;
      visit.rides++;
    }
    this.riding = riding;
    if (day.night > 0.8) visit.night = true;
    const dawns = dawnsBetween(t0, t1);
    rec.counts.dawns += dawns;
    visit.dawns += dawns;
    const due = loop && kindDue(rec.kinds, rec.seed, rec.counts.presence, rec.lastKind);
    if (due) this._arrive(due);
    for (const m of this.watch.update(dt, this._ctx(t1, day))) {
      rec.moments.push(m.id);
      visit.moments.push(m.id);
      this.v.hud.flash(`✦ ${m.label}`, 4000);
      this._save();
    }
    this.boardIn -= dt;
    if (this.board && this.boardIn <= 0) {
      this.boardIn = KEEP.BOARD;
      this.board.setLight(parts.sample(BOARD.X - 0.3, BOARD.Y, BOARD.Z));
      this.board.draw(boardLines(boardRows(rec), momentHint(rec.moments)));
    }
    this.saveIn -= dt;
    if (this.saveIn <= 0) this._save();
  }

  /** Lagrer det som huskes, og sjekker prestasjonene. */
  _save() {
    const rec = this.rec;
    if (!rec) return;
    this.saveIn = KEEP.SAVE;
    if (this.run.controls) rec.desk = { ...this.run.controls.state };
    saveRuns(withPoolDay(loadRuns(), rec));
    noteAchievements(this.v);
  }

  /** Setningen når man går ut (core/pool-keep.js poolDayLine), eller null. Før stop. */
  summary() {
    return this.rec ? poolDayLine(this.visit, this.rec) : null;
  }

  stop() {
    this._save();
    this.board?.dispose();
    this.board = null;
    this.rec = null;
  }
}
