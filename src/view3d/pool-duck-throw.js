// Løft og kast alle endene i Pool Day (view3d/pool-extras.js): E plukker opp enhver and fra
// bassengene, sklien, båndet eller gulvet; venstre museknapp lader og kaster (E slipper).
// Lander anda i et basseng, plopper den rett tilbake i andeløypen.
import * as THREE from 'three';
import { TILE, getTile, WATER_SURFACE } from '../core/level.js';
import { groundAt } from '../core/heights.js';
import { throwVelocity, THROW } from './ball-carry.js';
import { duckPlop, bump } from '../audio/effects.js';
import { OUTDOOR } from '../gen/pool-sauna.js';

const REACH = 2.4;
const GRAVITY = 9.8;

export class PoolDuckThrow {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.held = null;
    this.charge = null;
    this._down = (e) => { if (e.button === 0 && this._live()) this.charge = 0; };
    this._up = (e) => { if (e.button === 0 && this.charge != null) this._throw(); };
    globalThis.window?.addEventListener('mousedown', this._down);
    globalThis.window?.addEventListener('mouseup', this._up);
  }

  get v() {
    return this.run.ex.v;
  }

  _live() {
    const v = this.v;
    return this.held != null && this.run.active && v.walk.active && !v.walk.paused && !v.walk.session?.touch;
  }

  /** Nærmeste synlige and innenfor rekkevidde og blikkfeltet, eller null. */
  _aimed() {
    const loop = this.run.loop;
    if (!loop || this.held || this.run.boat?.active || this.run.extras?.floating) return null;
    const cam = this.v.camera;
    const look = cam.getWorldDirection(new THREE.Vector3());
    const to = new THREE.Vector3();
    let best = null, bestScore = Infinity;
    for (const d of loop.ducks) {
      if (d.away || d.state === 'held') continue;
      to.set(d.x, d.y + 0.08, d.z).sub(cam.position);
      const dist = to.length();
      if (dist > REACH || dist < 0.05) continue;
      const angle = look.angleTo(to);
      if (angle > 0.48) continue;
      const score = angle + dist * 0.08;
      if (score < bestScore) { best = d; bestScore = score; }
    }
    return best;
  }

  prompt() {
    const touch = this.v.walk.session?.touch;
    if (this.held) return touch ? 'Tap Use to throw the duck' : 'Hold left mouse button to throw · E – drop';
    const d = this._aimed();
    if (!d) return null;
    const name = this.run.keep.kindOf(d.i)?.label ?? 'duck';
    return `${touch ? 'Tap Use to' : 'E –'} pick up ${name}`;
  }

  use() {
    if (this.held) {
      if (this.v.walk.session?.touch) this._throw(0.45);
      else this._release(1.4, 0.7);
      return true;
    }
    const d = this._aimed();
    if (!d) return false;
    this.held = d;
    this.charge = null;
    d.state = 'held';
    d.vx = d.vy = d.vz = 0;
    d.from = null;
    if (this.v.walk.sound) duckPlop(this.v.audio, 0.14);
    return true;
  }

  _throw(hold = this.charge ?? 0) {
    this.charge = null;
    if (!this.held) return;
    const w = this.v.walk.walker;
    const [vx, vy, vz] = throwVelocity(w.yaw, w.pitch, hold);
    this._release(vx, vy, vz);
  }

  _release(a, b, c) {
    const d = this.held;
    if (!d) return;
    const w = this.v.walk.walker;
    this.held = null;
    this.charge = null;
    d.state = 'thrown';
    if (c === undefined) {
      d.vx = -Math.sin(w.yaw) * a + (w.vx ?? 0);
      d.vy = b;
      d.vz = -Math.cos(w.yaw) * a + (w.vz ?? 0);
    } else {
      d.vx = a + (w.vx ?? 0);
      d.vy = b;
      d.vz = c + (w.vz ?? 0);
    }
    if (this.v.walk.sound) duckPlop(this.v.audio, 0.12);
  }

  update(dt) {
    const loop = this.run.loop;
    const level = this.run.run?.level;
    if (!loop || !level) return;
    dt = Math.min(dt, 0.05);

    if (this.held) {
      if (this.charge != null) this.charge += dt;
      const cam = this.v.camera;
      const w = this.v.walk.walker;
      const k = this.charge != null ? Math.min(1, this.charge / THROW.CHARGE) : 0;
      const reach = 0.68 - 0.14 * k;
      const look = cam.getWorldDirection(new THREE.Vector3());
      const right = new THREE.Vector3(-look.z, 0, look.x).normalize();
      const d = this.held;
      d.x = cam.position.x + look.x * reach + right.x * 0.18;
      d.y = cam.position.y + look.y * reach - 0.16 + 0.06 * k;
      d.z = cam.position.z + look.z * reach + right.z * 0.18;
      d.yaw = w.yaw + Math.PI * 0.85;
    }

    const pd = level.poolDay;
    const { lower, basin } = pd;
    for (const d of loop.ducks) {
      if (d.state !== 'thrown') continue;
      d.vy -= GRAVITY * dt;
      const nx = d.x + d.vx * dt;
      const nz = d.z + d.vz * dt;
      if (getTile(level, Math.floor(nx), Math.floor(d.z)) === TILE.WALL) d.vx = -d.vx * 0.45;
      else d.x = nx;
      if (getTile(level, Math.floor(d.x), Math.floor(nz)) === TILE.WALL) d.vz = -d.vz * 0.45;
      else d.z = nz;
      d.y += d.vy * dt;
      d.yaw += dt * 3.2;

      const inLower = d.x >= lower.x0 + 0.15 && d.x <= lower.x1 + 0.85 && d.z >= lower.z0 + 0.15 && d.z <= lower.z1 + 0.85;
      const inUpper = d.x >= basin.x0 + 0.15 && d.x <= basin.x1 + 0.85 && d.z >= basin.z0 + 0.15 && d.z <= basin.z1 + 0.85;
      const inOut = d.x >= OUTDOOR.CHANNEL.x0 && d.x <= OUTDOOR.POOL.x1 + 0.85 && d.z >= OUTDOOR.POOL.z0 + 0.15 && d.z <= OUTDOOR.POOL.z1 + 0.85;

      if (inLower && d.y <= WATER_SURFACE + loop.lift(d.x, d.z)) {
        Object.assign(d, { state: 'lower', y: WATER_SURFACE + loop.lift(d.x, d.z), vy: 0, vx: d.vx * 0.2, vz: d.vz * 0.2 });
        loop.splashes.push({ pool: 'lower', x: d.x, z: d.z, s: 0.65 });
      } else if (inUpper && d.y <= basin.water) {
        Object.assign(d, { state: 'upper', y: basin.water, vy: 0, vx: d.vx * 0.2, vz: d.vz * 0.2 });
        loop.splashes.push({ pool: 'upper', x: d.x, z: d.z, s: 0.55 });
      } else if (inOut && d.y <= OUTDOOR.POOL.water) {
        Object.assign(d, { state: 'landed', y: OUTDOOR.POOL.water, vx: 0, vy: 0, vz: 0 });
        loop.splashes.push({ pool: 'upper', x: d.x, z: d.z, s: 0.55 });
      } else {
        const floor = groundAt(level, d.x, d.z, d.y);
        if (d.y <= floor + 0.04) {
          d.y = floor + 0.04;
          if (Math.abs(d.vy) > 1.2) {
            d.vy = -d.vy * 0.32;
            d.vx *= 0.55;
            d.vz *= 0.55;
            if (this.v.walk.sound) bump(this.v.audio, 0.22, 'soft');
          } else {
            Object.assign(d, { state: 'landed', vx: 0, vy: 0, vz: 0 });
          }
        }
      }
    }
  }

  stop() {
    if (this.held) {
      this.held.state = 'lower';
      this.held = null;
    }
    this.charge = null;
  }

  dispose() {
    this.stop();
    globalThis.window?.removeEventListener('mousedown', this._down);
    globalThis.window?.removeEventListener('mouseup', this._up);
  }
}
