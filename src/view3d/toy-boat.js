// Lekebåten i Pool Day (Boat på kontrollbordet, view3d/pool-controls.js): båten settes ut i det store bassenget ved bordet, og man styrer
// den sett bakfra (tredjeperson). W/S gir gass og bakker, A/D svinger, musa snur kameraet rundt båten, og hjulet på musa zoomer inn og ut.
// Båten følger rundgangen som endene (world/duck-loop.js boat): kjører man den inn i munningen på sklien eller over enden av båndet,
// tas den med. Esc slipper roret, uten pause (view3d/boat-escape.js). Mens man styrer, sitter man fast der man
// står (walker.seated), og kameraet settes etter gåeren (view3d/explore.js oppdaterer etter gåmodus). Esc uten pause: view3d/boat-escape.js.
import { holdEscape, letGoEscape } from './boat-escape.js';
export const BOAT_CAM = {
  START: 1.4, MIN: 0.35, MAX: 9, // avstand bak båten (m), og hvor nær og langt hjulet kan zoome
  PITCH: -0.32, // ser litt ned på båten
  AIM: 0.1, // kameraet sikter så høyt over vannlinjen
  ABOVE: 0.12, // og går aldri lavere enn så langt over vannflaten der kameraet er (bølgetoppene også)
  FOLLOW: 2.5, // per sekund: så fort høyden følger båten (den gynger i bølgene; bildet gjør det ikke)
  MARGIN: 0.3, // i bassengene holder kameraet seg over vannet: høyst så langt utenfor kanten (ellers inn i solsengene og planter)
  SPAWN: { state: 'lower', x: 11.5, z: 14.6, yaw: Math.PI }, // nær bordet (unna båndet), med baugen mot nord (inn i bassenget)
  HINT: 'W/S: throttle · A/D: steer · mouse: look around · scroll: zoom · Esc: let go',
};

export class BoatControl {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.active = false;
    this.dist = BOAT_CAM.START;
    this._wheel = (e) => {
      if (!this.active) return;
      this.dist = Math.min(BOAT_CAM.MAX, Math.max(BOAT_CAM.MIN, this.dist * Math.exp(Math.sign(e.deltaY) * 0.12)));
    };
    this._key = (e) => {
      if (!this.active || e.code !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation(); // ikke videre til viewer (Esc slipper ellers musa: pause)
      this.release(true); // view3d/boat-escape.js
    };
  }

  get v() {
    return this.run.ex.v;
  }

  /** Bordet: båten ut i vannet (første gang) og roret i hånden. Kameraet går bak båten. */
  take() {
    const loop = this.run.loop;
    if (!loop || this.active) return;
    const { state, x, z, yaw } = BOAT_CAM.SPAWN;
    const boat = loop.boat ?? loop.launchBoat(state, x, z, yaw);
    loop.helm = { throttle: 0, steer: 0 };
    const w = this.v.walk.walker;
    this.saved = { yaw: w.yaw, pitch: w.pitch };
    w.seated = true; // man står der man står; musa snur bare kameraet
    w.yaw = boat.yaw + Math.PI; // bak båten, mot baugen (gåeren ser langs (−sin yaw, −cos yaw))
    w.pitch = BOAT_CAM.PITCH;
    this.active = true;
    this.aimY = null; // høyden kameraet sikter mot, glatt etter båten
    this.curDist = null; // avstanden nå (glir mot hjulets, kortere ved kanten)
    window.addEventListener('wheel', this._wheel, { passive: true });
    window.addEventListener('keydown', this._key, true);
    holdEscape();
    this.v.hud.flash(BOAT_CAM.HINT, 6000);
  }

  /** Slipp roret: tilbake til seg selv ved bordet. Båten blir liggende og flyter videre med endene. byEscape: med Esc (ingen pause). */
  release(byEscape = false) {
    if (!this.active) return;
    this.active = false;
    letGoEscape(this.v.walk.session, byEscape);
    const loop = this.run.loop;
    if (loop) loop.helm = null;
    const w = this.v.walk.walker;
    w.seated = false;
    if (this.saved) [w.yaw, w.pitch] = [this.saved.yaw, this.saved.pitch];
    window.removeEventListener('wheel', this._wheel);
    window.removeEventListener('keydown', this._key, true);
  }

  /** Hver ramme (etter gåmodus): roret fra tastene, og kameraet bak båten der musa har snudd det. */
  update(dt = 1 / 60) {
    if (!this.active) return;
    const v = this.v, loop = this.run.loop, boat = loop?.boat;
    if (!boat) return this.release();
    const input = v.walk.input;
    loop.helm.throttle = Math.max(-1, Math.min(1, input.forward));
    loop.helm.steer = -Math.max(-1, Math.min(1, input.strafe)); // D: til høyre
    const w = v.walk.walker, cam = v.camera;
    const [cy, sy, cp, sp] = [Math.cos(w.yaw), Math.sin(w.yaw), Math.cos(w.pitch), Math.sin(w.pitch)];
    // Høyden glir etter båten (den gynger i bølgene og hopper ned sklien, men bildet skal ikke rykke) – raskt når den faller langt.
    const want = boat.y + BOAT_CAM.AIM;
    this.aimY = this.aimY == null || Math.abs(want - this.aimY) > 1 ? want : this.aimY + (want - this.aimY) * Math.min(1, dt * BOAT_CAM.FOLLOW);
    // Avstanden: hjulet bestemmer, men flyter båten, går kameraet ikke lenger ut enn til kanten av bassenget (+ MARGIN) – nærmere når
    // båten er ved kanten. Avstanden glir, så bildet ikke rykker.
    const far = this._room(boat, sy * cp, cy * cp);
    this.curDist = this.curDist == null ? Math.min(this.dist, far) : this.curDist + (Math.min(this.dist, far) - this.curDist) * Math.min(1, dt * 6);
    const dist = this.curDist;
    const [x, z] = [boat.x + sy * cp * dist, boat.z + cy * cp * dist];
    const water = this._water(x, z, boat); // vannflaten under kameraet (med bølgene), eller båtens høyde
    cam.position.set(x, Math.max(this.aimY - sp * dist, water + BOAT_CAM.ABOVE), z);
    cam.rotation.set(w.pitch, w.yaw, 0, 'YXZ');
    cam.updateMatrixWorld();
  }

  /** Hvor langt kameraet kan gå bak båten (langs (dx, dz) per meter avstand) før det er utenfor bassenget båten flyter i. */
  _room(boat, dx, dz) {
    const pool = this.run.loop.pools[boat.state];
    if (!pool) return Infinity; // i sklien, på båndet eller i lufta: fritt
    const m = BOAT_CAM.MARGIN;
    const exit = (p, d, lo, hi) => (d > 1e-6 ? (hi + m - p) / d : d < -1e-6 ? (lo - m - p) / d : Infinity);
    return Math.max(BOAT_CAM.MIN, Math.min(exit(boat.x, dx, pool.x0, pool.x1), exit(boat.z, dz, pool.z0, pool.z1)));
  }

  /** Vannflaten i (x, z): i det store bassenget med bølgene (DuckLoop.lift), ellers der båten flyter. */
  _water(x, z, boat) {
    const loop = this.run.loop, lower = loop.pools.lower;
    const over = x >= lower.x0 && x <= lower.x1 && z >= lower.z0 && z <= lower.z1;
    return over ? lower.y + loop.lift(x, z) : boat.y;
  }

  prompt() {
    return this.active ? 'Esc – let go of the boat' : null;
  }
}
