// Feilsøking i Pool Day: F9 slår den av og på, og så hopper talltastene rett til det sjeldne – klokka settes dit det skjer (core/pool-wonders.js
// findTime), så lyset og himmelen stemmer – eller gir alle endene, de gjemte endene eller øyeblikkene. Mens den er på, lagres ingenting fra
// besøket (view3d/pool-keep.js test), og ingen prestasjoner tjenes. «-» tar en rett inn i andestua (døren åpnes).
import { bearAt, skierAt, lanternAt, auroraAt, meteorAt, meetingAt, findTime } from '../core/pool-wonders.js';
import { CYCLE } from '../core/day-arc.js';
import { KINDS } from '../core/pool-ducks.js';
import { HIDDEN } from '../core/pool-hidden.js';
import { MOMENTS } from '../core/pool-moments.js';
import { DOOR, doorInfo, toggleDoor } from '../core/doors.js';
import { GALLERY } from '../gen/pool-gallery.js';
import { startPoolDayOver } from './pool-keep.js';

/** Fasen i døgnet (sekunder inn i runden, core/day-arc.js) for natt og morgen. */
const NIGHT = 1100, DAWN = 1700;

const ACTIONS = {
  Digit1: ['bear', 'a bear on the hillside'],
  Digit2: ['skier', 'a skier coming down'],
  Digit3: ['lantern', 'a lantern crossing at night'],
  Digit4: ['aurora', 'northern lights'],
  Digit5: ['meteor', 'a shooting star (look up, north)'],
  Digit6: ['night', 'night'],
  Digit7: ['dawn', 'just before sunrise'],
  Digit8: ['ducks', 'every duck (the door opens)'],
  Digit9: ['hidden', 'every hidden duck found'],
  Digit0: ['moments', 'every moment found'],
  Minus: ['room', 'into the duck room (8 first fills the shelves)'],
  Equal: ['reset', 'start Pool Day over (forgets everything saved)'],
  BracketLeft: ['meeting', 'the ducks’ meeting (night)'],
};

const KEY = (code) => ({ Minus: '-', Equal: '=', BracketLeft: '[' })[code] ?? code.slice(-1);
export const DEBUG_HELP = `Debug (nothing is saved): ${Object.entries(ACTIONS).map(([code, [, label]]) => `${KEY(code)} ${label}`).join(' · ')}. F9 to turn off.`;

export class PoolDebug {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.on = false;
    this._key = (e) => this.key(e);
  }

  start() {
    window.addEventListener('keydown', this._key);
  }

  stop() {
    window.removeEventListener('keydown', this._key);
    this.on = false;
  }

  key(e) {
    const v = this.run.ex.v;
    if (!this.run.active || v.mode !== 'walk' || v.walk.paused || e.ctrlKey || e.metaKey || e.repeat) return;
    if (e.code === 'F9') {
      e.preventDefault();
      this.on = !this.on;
      if (this.on) this.run.keep.test = true; // fra nå av lagres ingenting fra besøket
      v.hud.flash(this.on ? DEBUG_HELP : 'Debug off (this visit is still not saved).', this.on ? 12000 : 2500, { big: this.on });
      return;
    }
    const action = this.on && ACTIONS[e.code];
    if (!action) return;
    e.preventDefault();
    const done = this.act(action[0]);
    if (action[0] !== 'reset') v.hud.flash(done ? `Debug: ${action[1]}` : `Debug: no ${action[1]} found`, 3000);
  }

  /** Inn i andestua: døren åpnes (uansett låsen), og man står innenfor den, vendt mot hyllene på sørveggen. */
  _room() {
    const walk = this.run.ex.v.walk, level = walk.level, w = walk.walker;
    const [x, z] = GALLERY.DOOR, i = z * level.w + x;
    if (doorInfo(level, x, z)?.state === DOOR.CLOSED) {
      const state = toggleDoor(level, i, x + 0.5, z - 1, 0.28);
      if (state !== null) walk.doors?.set(i, state);
    }
    this.run.rest.stand();
    Object.assign(w, { x: x + 0.5, z: GALLERY.ROOM.z0 + 1.3, yaw: Math.PI, pitch: -0.1, vx: 0, vz: 0 }); // yaw π: mot sør
    return true;
  }

  /** Hopp til det sjeldne, eller gi det. Returnerer false om det ikke finnes. */
  act(what) {
    const run = this.run, keep = run.keep, rec = keep.rec, t = run.run.t, desk = run.controls?.state;
    const jump = (to) => to !== null && ((run.run.t = to), true);
    const phase = (p) => t - (t % CYCLE) + p + ((t % CYCLE) > p ? CYCLE : 0);
    if (desk && ['aurora', 'meteor', 'lantern', 'bear', 'skier'].includes(what)) [desk.snow, desk.time] = [0, 0]; // klart vær, klokka går
    if (what === 'bear') return jump(findTime(t, (s) => (bearAt(s)?.p ?? 1) < 0.3 && (bearAt(s)?.p ?? -1) > 0.25, { step: 0.5 }));
    if (what === 'skier') return jump(findTime(t, (s) => (skierAt(s)?.p ?? 1) < 0.15 && (skierAt(s)?.p ?? -1) > 0.1, { step: 0.5 }));
    if (what === 'lantern') return jump(findTime(t, (s) => (lanternAt(s)?.p ?? 1) < 0.3 && (lanternAt(s)?.p ?? -1) > 0.2, { step: 1 }));
    if (what === 'aurora') return jump(findTime(t, (s) => auroraAt(s) > 0.9, { step: 5 }));
    if (what === 'meteor') {
      const at = findTime(t, (s) => meteorAt(s) !== null, { step: 0.1 });
      return jump(at === null ? null : at - 1.5); // et halvannet sekund før: se opp mot nord
    }
    if (what === 'room') return this._room();
    if (what === 'reset') return startPoolDayOver(this.run.ex.v), true;
    if (what === 'meeting') return jump(findTime(t, (s) => (meetingAt(s)?.p ?? -1) > 0.05, { step: 5 }));
    if (what === 'night') return jump(phase(NIGHT));
    if (what === 'dawn') return jump(phase(DAWN));
    if (!rec) return false;
    if (what === 'ducks') {
      for (const k of KINDS) if (!rec.kinds.includes(k.id)) keep.give(k);
      return true;
    }
    if (what === 'hidden') {
      rec.hidden = HIDDEN.map((h) => h.id);
      return true;
    }
    if (what === 'moments') {
      rec.moments = MOMENTS.map((m) => m.id);
      keep.watch.found = [...rec.moments];
      return true;
    }
    return false;
  }
}
