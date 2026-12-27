// Mikroflyet i Noclip 39 (gen/flight.js): E ved flyet setter seg i det. Man ser det i tredjeperson, bak og over flyet; V bytter til
// setet (cockpit) og tilbake. Musa sikter: flyet svinger og stiger mot der man ser (world/microlight.js), W/S skrur gassen opp og ned,
// A/D gir litt ekstra sving. Se opp i god fart for å lette. Tar man helt feil – inn i en vegg eller et tårn, ned i gatene, for hard
// landing – smeller det, og nivået begynner på nytt ved inngangen (view3d/nightmare.js wakeAtWayIn); flyet står der det sto. Det samme
// skjer om man går utfor kanten av en balkong. Står flyet stille på et gulv, går man ut med E. Byen og flyet: world/flight-world.js.
// På innflygingen trekker en mild hjelp siktet mot midtlinjen av rullebanen (world/flight-approach.js), og to hint sier hva lysene er.
import { getTile, TILE } from '../core/level.js';
import { voidCell } from '../core/sky-cells.js';
import { MICROLIGHT, toWorld, flyPlane } from '../world/microlight.js';
import { flightSpace, cameraReach } from '../world/flight-space.js';
import { runwayOf, steerAssist } from '../world/flight-approach.js';
import { planeEngine, planeCrash } from '../audio/plane-engine.js';
import { BODY } from './player-body.js';
import { wakeAtWayIn } from './nightmare.js';

export const PLANE_CAM = {
  DIST: 7.5, // m bak flyet
  ABOVE: 1.5, // m over flyets origo: det kameraet ser mot
  EASE: 4, // m/s: så fort kameraet glir ut igjen bak flyet når det ikke lenger er en vegg i veien
  REACH: 3.0, // m fra flyet: så nær må man stå for å sette seg i
  EYE: [0, 0.94, -0.94], // øynene i det åpne setet (lokalt i flyet)
  SEAT_ORIGIN: [0, -0.68, -1.0], // origo til PlayerBody.group (lokalt i flyet) så hoftene ligger rett på seteputen
  CEILING: 140, // m: god høyde over de høyeste tårnene før nesen dempes
  RANGE: 1150, // m fra midten av nivået: over 2,3 km fritt flyrom før flyet snur av seg selv
  CRASH: 1.1, // s fra smellet til skjermen er svart
  HINT: 'Mouse to aim · W/S throttle · A/D rudder · look up to lift off · V to change view',
  ROUTE: 'Follow the red lights.',
  RUNWAY: 'The runway – line up with the lights. Two white and two red by the runway: the right height.',
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Microlight {
  /** @param viewer visningen (view3d/viewer.js); explorer: utforskingen (view3d/explore.js), for å begynne nivået på nytt */
  constructor(viewer, explorer) {
    this.v = viewer;
    this.ex = explorer;
    this.on = false;
    this.cockpit = false;
    this.crash = 0; // s igjen til nivået begynner på nytt, når det har gått galt
  }

  get walk() {
    return this.v.walk;
  }

  /** Flyturen i verdenen man er i (world/flight-world.js), eller null. */
  get flight() {
    return this.walk.world?.flight ?? null;
  }

  get active() {
    return this.on;
  }

  get space() {
    const level = this.walk.level;
    if (this._spaceFor !== level) [this._spaceFor, this._space] = [level, flightSpace(level)];
    return this._space;
  }

  _say(verb) {
    return `${this.walk.session?.touch ? 'Tap Use to' : 'E –'} ${verb}`;
  }

  _near() {
    const p = this.flight?.plane;
    const w = this.walk.walker;
    return !!p && p.ground && Math.hypot(p.x - w.x, p.z - w.z) < PLANE_CAM.REACH && Math.abs(p.y - MICROLIGHT.WHEEL - w.floorY) < 1;
  }

  /** Står flyet stille på et gulv (i salen eller på en balkong)? Da kan man gå ut. */
  _parked() {
    const p = this.flight?.plane;
    return !!p && p.ground && p.v < 0.6 && getTile(this.walk.level, Math.floor(p.x), Math.floor(p.z)) === TILE.FLOOR;
  }

  prompt() {
    if (!this.flight || !this.walk.active || this.crash) return null;
    if (this.on) return this._parked() ? this._say('climb out') : null;
    return this._near() ? this._say('get in the plane') : null;
  }

  use() {
    if (!this.flight || !this.walk.active || this.crash) return false;
    if (this.on) {
      if (this._parked()) this._leave();
      return true; // i flyet: E går aldri til en dør
    }
    if (!this._near()) return false;
    // Før avgang på nivå 39 må rullebanelysene i hangaren slås på (view3d/noclip-moments.js).
    if (this.ex?.depth === 39) {
      const check = this.ex.noclip?.things?.moments?.checkRide(39);
      if (check && !check.ok) {
        this.walk.hud.flash(check.hint, 5000);
        return true;
      }
    }
    const w = this.walk.walker;
    this.on = true;
    this.cockpit = false;
    this.boom = undefined; // kameraet begynner der det er plass (_camera)
    w.vx = w.vz = 0;
    w.yaw = this.flight.plane.yaw;
    w.pitch = -0.12;
    this.walk.hud.flash(PLANE_CAM.HINT, 8000);
    return true;
  }

  /** V: tredjeperson eller setet. false utenfor flyet (da er V det vanlige). */
  toggleView() {
    if (!this.on || this.crash) return false;
    this.cockpit = !this.cockpit;
    return true;
  }

  /** Ut av flyet, ved siden av setet på venstre side. */
  _leave() {
    const p = this.flight.plane;
    const w = this.walk.walker;
    this.release();
    const [x, , z] = toWorld({ ...p, pitch: 0, roll: 0 }, [-1.25, 0, -1.0]);
    [w.x, w.z, w.floorY, w.pitch] = [x, z, p.y - MICROLIGHT.WHEEL, 0];
  }

  /** Ut av flyet (gått ut, ut av gåmodus, et annet område): kroppen ses ikke lenger, og kameraet er øynene igjen. */
  release() {
    if (!this.on) return;
    this.on = false;
    if (this.flight?.plane) this.flight.plane.running = false;
    const w = this.walk.walker;
    delete w.bodyYaw;
    delete w.bodyTilt;
    w.seated = false;
    w.piloting = false;
    w.vx = w.vz = 0;
    this.v.body.group.visible = false;
    if (this.walk.sound) planeEngine(this.walk.audio, 0, 0);
  }

  /** Hver ramme mens man går (ikke i flyet): utfor kanten av en balkong er det bare byen under – da begynner nivået på nytt. */
  watch(dt) {
    const level = this.walk.level;
    if (!level?.flight || this.on || this.ex.busy) return;
    if (this.crash) {
      this.crash = Math.max(0, this.crash - dt);
      if (this.crash === 0) this._restart();
      return;
    }
    const w = this.walk.walker;
    const [cx, cz] = [Math.floor(w.x), Math.floor(w.z)];
    if (cx < 0 || cz < 0 || cx >= level.w || cz >= level.h) return;
    if (voidCell(level, cz * level.w + cx) && w.floorY < level.flight.floor - 0.6) this._fail(false);
  }

  _fail(loud) {
    this.crash = PLANE_CAM.CRASH;
    this.v.hud.glitch?.();
    if (loud && this.walk.sound) planeCrash(this.walk.audio);
  }

  /** Hver ramme i flyet (fra gåmodus, i stedet for gåeren): styringen, der man sitter, kameraet og lyden. */
  update(dt, input, camera) {
    const flight = this.flight;
    if (!flight) return this.release();
    const p = flight.plane;
    const w = this.walk.walker;
    const [lx, ly] = input.consumeLook();
    const sens = 0.0022 * w.sensitivity;
    w.yaw -= lx * sens;
    w.pitch = clamp(w.pitch - ly * sens * (w.invertY ? -1 : 1), -1.2, 1.0);
    if (!this.crash) this._fly(dt, input, p);
    this._seat(p, w);
    flight.place?.();
    this._camera(camera, p, w, dt);
  }

  _fly(dt, input, p) {
    const level = this.walk.level;
    const ctl = { throttle: clamp(input.forward, -1, 1), aimYaw: this.walk.walker.yaw, aimPitch: this.walk.walker.pitch + 0.1, rudder: -clamp(input.strafe, -1, 1) };
    ctl.aimPitch = Math.min(ctl.aimPitch, (PLANE_CAM.CEILING - p.y) * 0.04); // disen over byen: nesen ned
    const [cx, cz] = [level.w / 2, level.h / 2];
    if (Math.hypot(p.x - cx, p.z - cz) > PLANE_CAM.RANGE) { // ytterst i disen: flyet snur av seg selv
      ctl.aimYaw = Math.atan2(-(cx - p.x), -(cz - p.z));
      if (!this.turned) this.walk.hud.flash('Nothing out there but haze. The plane turns back.', 3500);
      this.turned = true;
    } else this.turned = false;
    const told = this._toldFor === level ? this._told : (this._told = new Set());
    this._toldFor = level;
    const s = steerAssist(p, ctl, runwayOf(level.flight)); // innflygingen: siktet trekkes mot midtlinjen (world/flight-approach.js)
    const tell = (key, text, ms) => !told.has(key) && (told.add(key), this.walk.hud.flash(text, ms));
    if (!p.ground && p.y > level.flight.floor + 4) tell('route', PLANE_CAM.ROUTE, 4000);
    if (s.funnel && !p.ground && s.d > 80) tell('runway', PLANE_CAM.RUNWAY, 6000);
    const out = flyPlane(p, ctl, dt, this.space);
    if (out?.crash) return this._fail(true);
    if (out?.touchdown && this.walk.sound) this.walk.audio.step?.('concrete', 1.4);
    if (out?.touchdown) this._landed(p, level, tell);
    if (!p.ground && p.v < MICROLIGHT.STALL * 0.9 && !this.stalled) this.walk.hud.flash('Too slow – nose down', 2000);
    this.stalled = !p.ground && p.v < MICROLIGHT.STALL * 0.9;
    if (this.walk.sound) planeEngine(this.walk.audio, p.throttle, p.v);
  }

  /**
   * Landet: på et tak i byen (en malt ring – man kan ikke gå ut der, men lette igjen; de man har vært på telles), på taket ved den
   * vestre salen (der kan man gå ut) eller på rullebanen. Flyet er ens eget etterpå: man kan lette igjen og fly så lenge man vil.
   */
  _landed(p, level, tell) {
    const under = this.space.ground(p.x, p.z, p.y);
    const pads = this.space.city.pads ?? [];
    if (under.roof) {
      const k = pads.findIndex(([x0, z0, x1, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1);
      const seen = this._roofsFor === level ? this._roofs : (this._roofs = new Set());
      this._roofsFor = level;
      if (k >= 0 && !seen.has(k)) {
        seen.add(k);
        this.walk.hud.flash(`A roof in the city – ${seen.size} of ${pads.length}. Nowhere to climb down from here. Look up to take off again.`, 5000);
      }
      return;
    }
    const inside = (r) => !!r && p.x > r[0] && p.x < r[2] + 1 && p.z > r[1] && p.z < r[3] + 1;
    if (inside(level.flight.rooftop?.rect)) tell('rooftop', 'The roof by the hall. Stop, and you can climb out.', 4500);
    else if (inside(level.flight.landing)) tell('free', 'Landed. The way on is through the hall – or take off again and fly as long as you like.', 6000);
  }

  /** Gåeren sitter i det åpne setet: kroppen (view3d/player-body.js) følger flyets stigning og krengning, synlig i tredjeperson. */
  _seat(p, w) {
    const [x, y, z] = toWorld(p, PLANE_CAM.SEAT_ORIGIN);
    [w.x, w.z, w.floorY] = [x, z, y + BODY.sit];
    w.vx = w.vz = 0;
    w.seated = true;
    w.piloting = true;
    w.bodyYaw = p.yaw;
    w.bodyTilt = [-p.pitch, -p.roll]; // kroppen vender mot +z: stigning og krengning snus
    p.running = true;
    this.v.body.group.visible = !this.cockpit;
  }

  _camera(camera, p, w, dt) {
    let x, y, z;
    if (this.cockpit) [x, y, z] = toWorld(p, PLANE_CAM.EYE);
    else { // bak flyet, men aldri inn i en vegg eller et tak: kameraet trekkes inn med en gang og glir ut igjen
      const [cy, sy, cp, sp] = [Math.cos(w.yaw), Math.sin(w.yaw), Math.cos(w.pitch), Math.sin(w.pitch)];
      const dir = [sy * cp, -sp, cy * cp];
      const from = [p.x, p.y + PLANE_CAM.ABOVE, p.z];
      const reach = cameraReach(this.space, from, dir, PLANE_CAM.DIST);
      this.boom = Math.min(reach, (this.boom ?? reach) + dt * PLANE_CAM.EASE);
      [x, y, z] = from.map((v, i) => v + dir[i] * this.boom);
    }
    if (this.crash) { // smellet: kameraet rister, og så blir det svart og nivået begynner på nytt
      const k = this.crash / PLANE_CAM.CRASH;
      [x, y, z] = [x + (Math.random() - 0.5) * 0.4 * k, y + (Math.random() - 0.5) * 0.4 * k, z + (Math.random() - 0.5) * 0.4 * k];
      this.crash = Math.max(0, this.crash - dt);
      if (this.crash === 0) this._restart();
    }
    camera.position.set(x, y, z);
    camera.rotation.set(w.pitch, w.yaw, this.cockpit ? p.roll * 0.6 : 0, 'YXZ');
    camera.updateMatrixWorld();
  }

  /** Nivået på nytt ved inngangen (områdene bygges på nytt, med flyet der det sto). */
  _restart() {
    this.release();
    this.crash = 0;
    wakeAtWayIn(this.ex, { sub: `Back at the way into level ${this.ex.depth}. The plane is where it was.` });
  }
}
