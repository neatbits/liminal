// Ballene man kan kaste (throwable i katalogen: basketballen, core/object-catalog-props.js): E plukker opp den nærmeste, den
// holdes foran en, og venstre museknapp kaster – hold inne for et hardere kast. E slipper den. Går ballen ned gjennom ringen på
// en kurv (core/hoops.js), klinger det. Faller den ut over kanten (ruter med lufta under, nivåene i byen), ligger den der den
// begynte igjen. Fysikken er SoftPlay (view3d/softplay.js hold/release); rommet endres ikke.
import { OBJECTS, poser } from '../core/objects.js';
import { floorAt } from '../core/heights.js';
import { voidCell } from '../core/sky-cells.js';
import { collectTargets, checkThrowHit, throwLabel } from '../core/throw-targets.js';
import { EYE } from './walker.js';
import { bump, duckPlop } from '../audio/effects.js';

export const THROW = Object.freeze({
  REACH: 2.0, // m: så nær man må stå for å plukke opp
  HAND: [0.72, -0.22, 0.16], // m: foran øynene, litt ned og til høyre (godt klar av egen kollisjon)
  MIN: 5.5, MAX: 11.5, // m/s: kort trykk og helt ladet
  CHARGE: 0.85, // s: til helt ladet
  LOFT: 0.18, // rad: mild bue når man sikter rett fram/opp; 0 når man kaster nedover
});

/** Farten (vx, vy, vz) for et kast mot yaw/pitch etter hold sekunder ladning. Ren hjelp (testes). */
export function throwVelocity(yaw, pitch, hold) {
  const k = Math.min(1, Math.max(0, hold / THROW.CHARGE));
  const speed = THROW.MIN + (THROW.MAX - THROW.MIN) * k;
  const loft = pitch < 0 ? Math.max(0, THROW.LOFT * (1 + pitch / 0.45)) : THROW.LOFT;
  const up = Math.min(1.42, Math.max(-1.42, pitch + loft));
  return [-Math.sin(yaw) * Math.cos(up) * speed, Math.sin(up) * speed, -Math.cos(yaw) * Math.cos(up) * speed];
}

export class BallCarry {
  /** @param walk gåmodusen; @param soft SoftPlay */
  constructor(walk, soft) {
    this.walk = walk;
    this.soft = soft;
    this.held = null; // objektindeksen i hånda
    this.charge = null; // sekunder venstre knapp har vært holdt inne
    this.last = new Map(); // forrige midtpunkt per ball (for treffmål)
    this.cool = new Map(); // nedkjøling per ball så samme treff ikke gjentas i hvile
    this.targets = null;
    this.scored = 0;
    this._down = (e) => { if (e.button === 0 && this._live()) this.charge = 0; };
    this._up = (e) => { if (e.button === 0 && this.charge != null) this._throw(); };
    globalThis.window?.addEventListener('mousedown', this._down);
    globalThis.window?.addEventListener('mouseup', this._up);
  }

  /** Nytt rom eller tilbakestilt: ingenting i hånda, målene på nytt. */
  reset(level) {
    this.held = this.charge = null;
    this.last.clear();
    this.cool.clear();
    this.level = level;
    const poseOf = level ? poser(level) : null;
    this.targets = collectTargets(level, poseOf);
  }

  _live() {
    return this.held != null && this.walk.active && !this.walk.paused && !this.walk.session?.touch;
  }

  _balls() {
    const hasGolf = (this.level?.objects ?? []).some((o) => o.id === 'golflane' || o.id === 'golfmill');
    return (this.level?.objects ?? []).flatMap((o, i) => (OBJECTS[o.id]?.throwable && !o.fixed && !o.wrongDuck && !(hasGolf && o.id === 'golfball') ? [i] : []));
  }

  _near() {
    const w = this.walk.walker;
    let best = null;
    for (const i of this._balls()) {
      const p = this.soft.bodyPose(i);
      if (!p || Math.abs(p.y - (w.floorY + 0.6)) > 1.3) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < THROW.REACH && (!best || d < best.d)) best = { i, d };
    }
    return best?.i ?? null;
  }

  prompt() {
    const touch = this.walk.session?.touch;
    if (this.held != null) return touch ? 'Tap Use to throw' : 'Hold the left mouse button to throw · E – drop it';
    const near = this._near();
    if (near == null) return null;
    const name = throwLabel(this.level.objects[near]?.id);
    return `${touch ? 'Tap Use to' : 'E –'} pick up the ${name}`;
  }

  /** E: plukk opp, eller slipp (på berøringsskjerm: kast). */
  use() {
    if (this.held != null) {
      if (this.walk.session?.touch) this._throw(0.5);
      else this._let(0.6, 0.6);
      return true;
    }
    const i = this._near();
    if (i == null) return false;
    this.held = i;
    this._hand();
    return true;
  }

  _throw(hold = this.charge ?? 0) {
    this.charge = null;
    if (this.held == null) return;
    const w = this.walk.walker;
    // Plasser ballen rent langs sikteretningen rett før slipp, godt klar av spillerens kollisjonskropp.
    const eye = w.floorY + EYE * (w.scale ?? 1);
    const cp = Math.cos(w.pitch), sp = Math.sin(w.pitch), sy = Math.sin(w.yaw), cy = Math.cos(w.yaw);
    this.soft.hold(this.held, w.x - sy * cp * 0.78, eye + sp * 0.78 - 0.08, w.z - cy * cp * 0.78);
    this._let(...throwVelocity(w.yaw, w.pitch, hold));
  }

  /** Slipp med farten framover (fwd) og opp, eller med en hel fart (vx, vy, vz). */
  _let(a, b, c) {
    const w = this.walk.walker, i = this.held;
    this.held = null;
    const v = c === undefined ? [-Math.sin(w.yaw) * a, b, -Math.cos(w.yaw) * a] : [a, b, c];
    this.soft.release(i, v[0] + (w.vx ?? 0), v[1], v[2] + (w.vz ?? 0));
  }

  /** Ballen i hånda foran kameraet: følger både yaw og pitch, og trekkes litt tilbake mens man lader kastet. */
  _hand() {
    const w = this.walk.walker;
    const [fwd, down, right] = THROW.HAND;
    const k = this.charge != null ? Math.min(1, this.charge / THROW.CHARGE) : 0;
    const reach = fwd - 0.14 * k;
    const cp = Math.cos(w.pitch), sp = Math.sin(w.pitch), sy = Math.sin(w.yaw), cy = Math.cos(w.yaw);
    const eye = w.floorY + EYE * (w.scale ?? 1);
    const x = w.x - sy * cp * reach + cy * right;
    const y = eye + sp * reach + down + 0.08 * k;
    const z = w.z - cy * cp * reach - sy * right;
    this.soft.hold(this.held, x, y, z);
  }

  update(dt) {
    if (!this.soft.phys || !this.level) return;
    if (this.held != null) this._hand();
    if (this.charge != null) this.charge += dt;
    for (const i of this._balls()) {
      const c = this.cool.get(i) ?? 0;
      if (c > 0) this.cool.set(i, Math.max(0, c - dt));
      const p = this.soft.bodyPose(i);
      if (!p) continue;
      const prev = this.last.get(i);
      if (prev && i !== this.held && (this.cool.get(i) ?? 0) === 0) {
        const hit = checkThrowHit(this.level.objects[i]?.id, prev, p, this.targets, this.level);
        if (hit) { this.cool.set(i, 1.4); this._hit(hit); }
      }
      this.last.set(i, p);
      this._fallen(i, p);
    }
  }

  /** Ut over kanten (lufta uten gulv under, f.eks. bynivåene): ligger der den begynte igjen. */
  _fallen(i, p) {
    const l = this.level, [x, z] = [Math.floor(p.x), Math.floor(p.z)];
    const off = x < 0 || z < 0 || x >= l.w || z >= l.h || voidCell(l, z * l.w + x);
    if (!off || p.y > floorAt(l, x, z) + 0.5) return;
    const o = l.objects[i];
    const start = poser(l)(o);
    const lift = OBJECTS[o.id]?.loose?.radius ?? 0.12;
    this.soft.hold(i, start.x, start.y + lift, start.z);
    this.soft.release(i, 0, 0, 0);
    this.last.delete(i);
  }

  _hit(hit) {
    if (hit.count) this.scored++;
    if (this.walk.sound) {
      if (hit.sound === 'plop' || hit.sound === 'squeak') duckPlop(this.walk.audio, 0.25);
      else if (hit.sound === 'snow') bump(this.walk.audio, 0.22, 'soft');
      else if (hit.sound === 'arcade' || hit.sound === 'golf') bump(this.walk.audio, 0.32, 'ball');
      else bump(this.walk.audio, 0.35, hit.sound);
    }
    const msg = hit.count && this.scored > 1 ? `${hit.text} ${this.scored}` : hit.text;
    this.walk.hud.flash(msg, 1600);
  }

  dispose() {
    globalThis.window?.removeEventListener('mousedown', this._down);
    globalThis.window?.removeEventListener('mouseup', this._up);
  }
}
