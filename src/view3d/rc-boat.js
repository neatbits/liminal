// Lekebåten i alle rom (toyboat, core/object-catalog.js): står man ved en lekebåt som flyter, gir E roret – som i Pool Day
// (view3d/toy-boat.js), men for de flytende gjenstandene i ethvert rom (world/floaters.js steered/helm). W/S gass og bakk, A/D svinger,
// musa snur kameraet rundt båten, hjulet zoomer, og Esc slipper roret uten pause (view3d/boat-escape.js). Mens man styrer,
// står man der man står (walker.seated). Kameraet settes etter gåmodus (view3d/explore.js kaller update).
import { WATER_SURFACE, TILE, getTile } from '../core/level.js';
import { BOAT_CAM } from './toy-boat.js';
import { holdEscape, letGoEscape } from './boat-escape.js';

export const RC_BOAT = { ID: 'toyboat', REACH: 1.8 };

export class RcBoat {
  /** @param walk gåmodusen (view3d/walkmode.js) */
  constructor(walk) {
    this.walk = walk;
    this.body = null; // den som styres (Floaters-kroppen), eller null
    this.dist = BOAT_CAM.START;
    this._wheel = (e) => {
      if (this.body) this.dist = Math.min(BOAT_CAM.MAX, Math.max(BOAT_CAM.MIN, this.dist * Math.exp(Math.sign(e.deltaY) * 0.12)));
    };
    this._key = (e) => {
      if (!this.body || e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation(); // ikke videre til viewer (Esc slipper ellers musa: pause)
      this.release(true); // view3d/boat-escape.js
    };
  }

  get active() {
    return this.body !== null;
  }

  get floaters() {
    return this.walk.play?.floaters ?? null;
  }

  /** Lekebåten nærmest, innen rekkevidde fra der man står. */
  _near() {
    const w = this.walk.walker;
    let best = null, d = RC_BOAT.REACH;
    for (const b of this.floaters?.bodies ?? []) {
      if (b.id !== RC_BOAT.ID) continue;
      const k = Math.hypot(b.x - w.x, b.z - w.z);
      if (k < d) [best, d] = [b, k];
    }
    return best;
  }

  prompt() {
    if (this.body) return 'Esc – let go of the boat';
    return this.walk.active && this._near() ? `${this.walk.session?.touch ? 'Tap Use to' : 'E –'} steer the toy boat` : null;
  }

  use() {
    if (this.body) return true;
    const b = this._near();
    if (!b) return false;
    const w = this.walk.walker, f = this.floaters;
    f.steered = b;
    f.helm = { throttle: 0, steer: 0 };
    this.body = b;
    this.saved = { yaw: w.yaw, pitch: w.pitch };
    w.seated = true;
    w.yaw = b.yaw + Math.PI; // bak båten
    w.pitch = BOAT_CAM.PITCH;
    this.aimY = null;
    this.curDist = null;
    window.addEventListener('wheel', this._wheel, { passive: true });
    window.addEventListener('keydown', this._key, true);
    holdEscape();
    this.walk.hud.flash(BOAT_CAM.HINT, 6000);
    return true;
  }

  release(byEscape = false) {
    if (!this.body) return;
    letGoEscape(this.walk.session, byEscape);
    const w = this.walk.walker, f = this.floaters;
    if (f) [f.steered, f.helm] = [null, null];
    this.body = null;
    w.seated = false;
    if (this.saved) [w.yaw, w.pitch] = [this.saved.yaw, this.saved.pitch];
    window.removeEventListener('wheel', this._wheel);
    window.removeEventListener('keydown', this._key, true);
  }

  /** Hver ramme (etter gåmodus): roret fra tastene, og kameraet bak båten, over vannet og innenfor veggene. */
  update(dt, camera) {
    const b = this.body;
    if (!b) return;
    if (!this.walk.active || !this.floaters?.bodies.includes(b)) return this.release(); // ut av gåmodus, eller et nytt rom
    const input = this.walk.input, f = this.floaters;
    f.helm.throttle = Math.max(-1, Math.min(1, input.forward));
    f.helm.steer = -Math.max(-1, Math.min(1, input.strafe));
    const w = this.walk.walker;
    const [cy, sy, cp, sp] = [Math.cos(w.yaw), Math.sin(w.yaw), Math.cos(w.pitch), Math.sin(w.pitch)];
    // Ikke gjennom vegger: kortere avstand om strålen bak båten treffer en vegg (prøvd hver 10. cm).
    let room = this.dist;
    for (let s = 0.1; s <= this.dist; s += 0.1) {
      if (getTile(this.walk.level, Math.floor(b.x + sy * cp * s), Math.floor(b.z + cy * cp * s)) === TILE.WALL) { room = Math.max(BOAT_CAM.MIN, s - 0.25); break; }
    }
    this.curDist = this.curDist == null ? room : this.curDist + (room - this.curDist) * Math.min(1, dt * 6);
    // Høyden glir etter båten på bølgene (Waves i rommet), og kameraet holder seg over vannflaten der det er.
    const lift = f.wave?.lift ?? (() => 0);
    const want = WATER_SURFACE + lift(b.x, b.z) + BOAT_CAM.AIM;
    this.aimY = this.aimY == null ? want : this.aimY + (want - this.aimY) * Math.min(1, dt * BOAT_CAM.FOLLOW);
    const [x, z] = [b.x + sy * cp * this.curDist, b.z + cy * cp * this.curDist];
    camera.position.set(x, Math.max(this.aimY - sp * this.curDist, WATER_SURFACE + lift(x, z) + BOAT_CAM.ABOVE), z);
    camera.rotation.set(w.pitch, w.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }
}
