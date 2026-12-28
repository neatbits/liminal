// Klatring på bassengstiger (core/pool-ladders.js) i gåmodus: E fra vannet klatrer opp på kanten,
// E fra kanten klatrer ned i vannet. W opp, S ned, E slipper taket når som helst.
import { WATER_SURFACE } from '../core/level.js';
import { groundAt } from '../core/heights.js';
import { nearSwimLadder } from '../core/pool-ladders.js';
import { t } from '../core/i18n.js';

const SPEED = 1.45; // m/s opp/ned trinnene
const RUNG = 0.30; // m mellom hvert klikk på ståltrinnene
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class PoolClimb {
  /** @param walk view3d/walkmode.js */
  constructor(walk) {
    this.walk = walk;
    this.on = null; // aktiv stige fra swimLadderPose
    this._rung = 0;
  }

  get active() {
    return this.on !== null;
  }

  stop() {
    this.on = null;
  }

  prompt() {
    const w = this.walk;
    if (this.on) return t('W / S – climb · E – let go');
    const n = nearSwimLadder(w.level, w.walker);
    if (!n) return null;
    if (w.session.touch) return n.down ? 'Tap Use to climb in' : 'Tap Use to climb out';
    return t(n.down ? 'E – climb in' : 'E – climb out');
  }

  /** E: ta tak i bassengstigen, eller slipp taket hvis man allerede klatrer. */
  use() {
    if (this.on) {
      this._release(false);
      return true;
    }
    const w = this.walk;
    const n = nearSwimLadder(w.level, w.walker);
    if (!n) return false;
    const l = n.ladder;
    const wk = w.walker;
    wk.diving = false;
    wk.stand();
    wk.vx = wk.vz = wk.vy = 0;
    wk.x = l.climbX;
    wk.z = l.climbZ;
    // Vend mot stigen og kanten (bort fra vannet).
    wk.yaw = Math.atan2(l.dx, l.dz);
    wk.pitch = clamp(wk.pitch, -0.6, 0.5);
    wk.floorY = n.down ? l.topY - 0.22 : Math.max(l.bottomY, Math.min(l.topY - 0.35, WATER_SURFACE - 1.15));
    this._rung = Math.floor(wk.floorY / RUNG);
    this.on = l;
    if (w.sound) w.audio.step('tile', 0.35);
    return true;
  }

  _release(toDeck) {
    const l = this.on;
    this.on = null;
    if (!l) return;
    const w = this.walk;
    const wk = w.walker;
    if (toDeck) {
      wk.x = l.deckX;
      wk.z = l.deckZ;
      wk.floorY = l.topY;
      if (w.sound) w.audio.step('tile', 0.55);
    } else {
      wk.floorY = groundAt(w.level, wk.x, wk.z, wk.floorY);
      w.play.splash(wk.x, wk.z, 0.5);
      if (w.sound) w.audio.step('water', 0.5);
    }
    wk.vx = wk.vz = wk.vy = 0;
  }

  update(dt, input, camera) {
    const l = this.on;
    if (!l) return;
    const w = this.walk;
    const wk = w.walker;
    const [lx, ly] = input.consumeLook();
    const sens = 0.0022 * wk.sensitivity;
    wk.yaw -= lx * sens;
    wk.pitch = clamp(wk.pitch + (wk.invertY ? ly : -ly) * sens, -1.35, 1.35);
    wk.floorY += clamp(input.forward, -1, 1) * SPEED * dt;
    const rung = Math.floor(wk.floorY / RUNG);
    if (rung !== this._rung) {
      this._rung = rung;
      if (w.sound) w.audio.step(wk.floorY < WATER_SURFACE - 0.5 ? 'water' : 'tile', 0.32);
    }
    if (wk.floorY >= l.topY && input.forward > 0) {
      this._release(true);
    } else if (wk.floorY <= l.bottomY && input.forward < 0) {
      this._release(false);
    } else {
      wk.floorY = clamp(wk.floorY, l.bottomY, l.topY);
    }
    wk.applyToCamera(camera);
  }
}
