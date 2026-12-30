// Drømmegange i gåmodus (G / «Drift»): autopiloten (world/autopilot.js) styrer gåeren sakte
// rundt – med myke svinger og lite hodebevegelse – og går gjennom dører til ingensteds videre
// til nye nivåer. Musen kan fortsatt se seg rundt; trykker man en gåtast, tar man over selv.
import { Autopilot } from '../world/autopilot.js';

const TURN = 1.45; // hvor raskt den svinger (1/s)
const LOOK_HOLD = 1.6; // s før blikket glir rolig tilbake når spilleren selv ser seg rundt med musen

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Drift {
  constructor(walk) {
    this.walk = walk;
    this.on = false;
    this.pilot = null;
    this.time = 0;
    this.lookHold = 0;
  }

  set(on) {
    if (this.on === on) return;
    this.on = on;
    this.lookHold = 0;
    this.pilot = on && this.walk.level ? new Autopilot(this.walk.level, Math.random, { exits: !this.walk.exitsOff?.() }) : null;
    this.walk.walker.bobScale = on ? 0.3 : 1;
    this.walk.hud.setDrifting(on);
  }

  toggle() {
    if (this.walk.noDrift) return; // Noclip, Night Shift, Spot the wrong, The Descent, City Archive
    this.set(!this.on);
    this.walk.hud.flash(this.on ? 'Drifting… press a movement key to take over' : 'Drift off', 2500);
  }

  /** Nytt rom eller nytt nivå: ny rute. */
  reset() {
    if (this.on) this.pilot = new Autopilot(this.walk.level, Math.random, { exits: !this.walk.exitsOff?.() });
  }

  /**
   * Input for gåeren denne rammen, eller null når man går selv.
   * @returns {{ forward, strafe, running, consumeLook } | null}
   */
  input(dt) {
    const real = this.walk.input;
    if (!this.on) return null;
    if (real.forward || real.strafe) {
      this.set(false); // man tar over selv
      return null;
    }
    this.time += dt;
    this.lookHold = Math.max(0, this.lookHold - dt);
    const consumeLook = () => {
      const look = real.consumeLook();
      if (Math.hypot(look[0], look[1]) > 0.5) this.lookHold = LOOK_HOLD;
      return look;
    };
    const w = this.walk.walker;
    const step = this.pilot?.update(dt, w);
    if (step?.exit) {
      w.yaw += wrap(step.exit.yaw - w.yaw) * Math.min(1, dt * TURN * 2);
      this.walk.onExit?.(step.exit);
      return { forward: 0, strafe: 0, running: false, consumeLook };
    }
    let forward = 0;
    if (step && step.yaw !== null) {
      // Subtil, rolig sidesveip mens man glir framover — men kjemp aldri mot spillerens egen mus.
      const sway = Math.sin(this.time * 0.28) * 0.1;
      const diff = wrap(step.yaw + (this.lookHold > 0 ? 0 : sway) - w.yaw);
      const steer = this.lookHold > 0 ? 0.35 : 1;
      w.yaw += diff * Math.min(1, dt * TURN * steer);
      // Saktere i krappe svinger, og blikket sakte tilbake mot horisonten når musen hviler.
      forward = step.forward * Math.max(0.28, Math.cos(wrap(step.yaw - w.yaw)));
      if (this.lookHold <= 0) w.pitch += (-0.03 - w.pitch) * Math.min(1, dt * 0.55);
    }
    return { forward, strafe: 0, running: false, consumeLook };
  }
}
