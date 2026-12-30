// Filmkamera-modus for opptak og trailere (F7 i gåmodus): demper musebevegelser som et tungt
// stativhode, glatter ut akselerasjon/bremsing, fjerner hodevugging og lar deg justere farten (- / =).
const LOOK_SCALE = 0.55; // roligere følsomhet så små håndbevegelser ikke rykker
const LOOK_DAMP = 4.8; // eksponentiell demping på blikket (1/s)
const MOVE_DAMP = 3.2; // myk dolly-start og -stopp (1/s)
const MIN_SPEED = 0.3;
const MAX_SPEED = 1.5;
const DEFAULT_SPEED = 0.65;
const RUN_BOOST = 1.75; // hold Shift for litt raskere glid

export class CinematicCamera {
  constructor(walk) {
    this.walk = walk;
    this.on = false;
    this.speed = DEFAULT_SPEED;
    this._rx = 0;
    this._ry = 0;
    this._fwd = 0;
    this._str = 0;
  }

  set(on) {
    const next = Boolean(on);
    if (this.on === next) return;
    this.on = next;
    this.reset();
    this.walk.walker.bobScale = next ? 0 : (this.walk.drift.on ? 0.35 : 1);
  }

  toggle() {
    this.set(!this.on);
    const pct = Math.round(this.speed * 100);
    this.walk.hud.flash(
      this.on ? `Cinematic camera on (${pct}% speed · - / = speed · F7 off · H hides HUD)` : 'Cinematic camera off',
      3200,
    );
  }

  nudgeSpeed(delta) {
    if (!this.on) return false;
    this.speed = Math.max(MIN_SPEED, Math.min(MAX_SPEED, Math.round((this.speed + delta) * 20) / 20));
    this.walk.hud.flash(`Camera speed: ${Math.round(this.speed * 100)}%`, 1600);
    return true;
  }

  reset() {
    this._rx = this._ry = this._fwd = this._str = 0;
  }

  /**
   * Filtrerer input (blikket og bevegelsen) når filmkameraet er på; ellers returneres `raw` uendret.
   * Restdemping av muse-deltaer bevarer nøyaktig total dreining og kjemper aldri mot portaler eller teleportering.
   */
  input(dt, raw) {
    if (!this.on || !raw) return raw;
    this.walk.walker.bobScale = 0;
    const [dx, dy] = raw.consumeLook();
    this._rx += dx * LOOK_SCALE;
    this._ry += dy * LOOK_SCALE;
    const lk = 1 - Math.exp(-dt * LOOK_DAMP);
    const outX = this._rx * lk;
    const outY = this._ry * lk;
    this._rx -= outX;
    this._ry -= outY;
    if (Math.abs(this._rx) < 1e-4) this._rx = 0;
    if (Math.abs(this._ry) < 1e-4) this._ry = 0;

    const mul = this.speed * (raw.running ? RUN_BOOST : 1);
    let tf = raw.forward * mul;
    let ts = raw.strafe * mul;
    const len = Math.hypot(raw.forward, raw.strafe);
    if (len > 1) { tf /= len; ts /= len; }
    const mk = 1 - Math.exp(-dt * MOVE_DAMP);
    this._fwd += (tf - this._fwd) * mk;
    this._str += (ts - this._str) * mk;
    if (Math.abs(this._fwd) < 1e-4) this._fwd = 0;
    if (Math.abs(this._str) < 1e-4) this._str = 0;

    const mag = Math.hypot(this._fwd, this._str);
    const run = mag > 1;
    const scale = run ? 0.5 : 1; // RUN = 2 × WALK i walker.js
    return {
      forward: this._fwd * scale,
      strafe: this._str * scale,
      running: run,
      jumping: raw.jumping,
      diving: raw.diving,
      consumeLook: () => [outX, outY],
    };
  }
}
