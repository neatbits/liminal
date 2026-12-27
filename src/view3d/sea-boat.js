// Båten på havet i Noclip (gen/sea.js, nivå 78): E ved båten går om bord – man står ved rattet inne i styrehuset og ser det hele i
// tredjeperson, bak og over båten. W/S gass og bakk, A/D roret, musa ser seg rundt, hjulet zoomer. E der det er kai eller brygge
// inntil skroget, går i land (der gangen videre er, ved havnen – eller tilbake der man kom fra). Båten selv (bølgene, modellen) er i
// verdenen (world/sea-world.js); bevegelsen er world/sea-boat.js. Esc er vanlig pause: man står fortsatt ved roret etterpå.
import { TILE, getTile } from '../core/level.js';
import { groundAt } from '../core/heights.js';
import { objectGround, OBJECTS } from '../core/objects.js';
import { poser } from '../core/object-pose.js';
import { SEA_BOAT, steerSea, hullDistance, shoreSpot, onBoat } from '../world/sea-boat.js';
import { seaHeight, seaOpen } from '../world/sea.js';
import * as THREE from 'three';

export const SEA_CAM = {
  START: 12, // m bak båten
  MIN: 4.5,
  MAX: 30,
  PITCH: -0.3, // rad: litt ovenfra når man går om bord
  AIM: 2.4, // m over vannlinjen: det kameraet ser mot
  ABOVE: 0.7, // m: minst så høyt over vannet
  WAKE: [1.5, 0.3], // fra så stor fart (m/s) ringer ved baugen, så ofte (s)
  HINT: 'W/S throttle · A/D rudder · mouse to look around · scroll to zoom',
};

const v3 = new THREE.Vector3();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class SeaBoat {
  /** @param viewer visningen (view3d/viewer.js): gåmodusen, kroppen og lyden */
  constructor(viewer) {
    this.v = viewer;
    this.on = false;
    this.dist = SEA_CAM.START;
    this._wheel = (e) => {
      if (this.on) this.dist = clamp(this.dist * Math.exp(Math.sign(e.deltaY) * 0.12), SEA_CAM.MIN, SEA_CAM.MAX);
    };
  }

  get walk() {
    return this.v.walk;
  }

  /** Havet i verdenen man går i (world/sea-world.js), eller null. */
  get sea() {
    return this.walk.world?.sea ?? null;
  }

  get active() {
    return this.on;
  }

  _say(verb) {
    return `${this.walk.session?.touch ? 'Tap Use to' : 'E –'} ${verb}`;
  }

  prompt() {
    const sea = this.sea;
    if (!sea || !this.walk.active) return null;
    if (this.on) return this._shore() ? this._say('step ashore') : this.walk.session?.touch ? null : 'W/S – throttle · A/D – rudder';
    const w = this.walk.walker;
    return hullDistance(sea.boat, w.x, w.z) <= SEA_BOAT.REACH ? this._say('board the boat') : null;
  }

  use() {
    const sea = this.sea;
    if (!sea || !this.walk.active) return false;
    if (this.on) {
      const spot = this._shore();
      if (spot) this._leave(spot);
      return true; // om bord: E går aldri til en dør
    }
    const w = this.walk.walker;
    if (hullDistance(sea.boat, w.x, w.z) > SEA_BOAT.REACH) return false;
    // På nivå 78 må bryggebryteren/havnelyset slås på før man legger ut (view3d/noclip-moments.js).
    if (this.v.explorer?.depth === 78) {
      const check = this.v.explorer.noclip?.things?.moments?.checkRide(78);
      if (check && !check.ok) {
        this.walk.hud.flash(check.hint, 5000);
        return true;
      }
    }
    this.on = true;
    w.vx = w.vz = 0;
    w.yaw = sea.boat.yaw + Math.PI; // kameraet bak båten, mot baugen
    w.pitch = SEA_CAM.PITCH;
    this.dist = SEA_CAM.START;
    this.cam = null;
    window.addEventListener('wheel', this._wheel, { passive: true });
    this.walk.hud.flash(SEA_CAM.HINT, 7000);
    return true;
  }

  /** Der man kan gå i land nå (world/sea-boat.js shoreSpot): kai (gulv) eller en brygge, eller null. */
  _shore() {
    const level = this.walk.level;
    return shoreSpot(this.sea.boat, (x, z) => {
      const deck = objectGround(level, x, z);
      if (deck) return deck.y;
      return getTile(level, Math.floor(x), Math.floor(z)) === TILE.FLOOR ? groundAt(level, x, z, 0) : null;
    });
  }

  _leave(spot) {
    const w = this.walk.walker;
    this.release();
    [w.x, w.z, w.floorY] = [spot.x, spot.z, spot.y];
    w.pitch = 0;
  }

  /** Av båten (i land, ut av gåmodus eller et annet rom): kroppen ses ikke lenger, og kameraet er øynene igjen. */
  release() {
    if (!this.on) return;
    this.on = false;
    const w = this.walk.walker;
    delete w.bodyYaw;
    delete w.atHelm;
    w.vx = w.vz = 0;
    this.v.body.group.visible = false;
    if (this.walk.sound) this.walk.audio.slide(0);
    window.removeEventListener('wheel', this._wheel);
  }

  /** Bare vann (ikke kai, kanten av kartet eller under en brygge): der kan skroget være. */
  _open() {
    const level = this.walk.level;
    if (this._piersFor !== level) {
      const pose = poser(level);
      this._piersFor = level;
      this._piers = level.objects.filter((o) => OBJECTS[o.id]?.sink != null).map((o) => { // bryggene og holmen med fyret
        const p = pose(o);
        return [p.x - p.w / 2 - 0.15, p.z - p.d / 2 - 0.15, p.x + p.w / 2 + 0.15, p.z + p.d / 2 + 0.15];
      });
    }
    return (x, z) => seaOpen(level, x, z) && !this._piers.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  }

  /** Hver ramme om bord (fra gåmodus, i stedet for gåeren): roret, der man står, og kameraet bak båten. */
  update(dt, input, camera) {
    const sea = this.sea;
    if (!sea) return this.release();
    const w = this.walk.walker, b = sea.boat;
    const [lx, ly] = input.consumeLook();
    const sens = 0.0022 * w.sensitivity;
    w.yaw -= lx * sens;
    w.pitch = clamp(w.pitch - ly * sens, -1.2, 0.45);
    const helm = { throttle: clamp(input.forward, -1, 1), steer: -clamp(input.strafe, -1, 1) };
    const hit = steerSea(b, helm, dt, this._open());
    if (hit > 0.8) {
      const [x, z] = onBoat(b, [0, Math.sign(b.v || 1) * -SEA_BOAT.LENGTH * 0.45]); // baugen (farten er snudd)
      this.walk.play.splash(x, z, Math.min(3, hit));
      if (this.walk.sound) this.walk.audio.splash(Math.min(3, hit), 0.8);
    }
    if (this.walk.sound) this.walk.audio.slide(Math.abs(b.v) * 0.45); // vannet langs skroget
    this.wake = (this.wake ?? 0) - dt;
    if (Math.abs(b.v) > SEA_CAM.WAKE[0] && this.wake <= 0) { // ringer i vannet ved baugen (world/ripples.js)
      this.wake = SEA_CAM.WAKE[1];
      this.walk.play.splash(...onBoat(b, [0, Math.sign(b.v) * SEA_BOAT.LENGTH * 0.5]), Math.min(1.2, Math.abs(b.v) / 5));
    }
    // Man står ved roret (der modellen er nå: world/sea-world.js plasserte den tidligere i bildet), vendt mot baugen.
    const world = sea.group.parent;
    sea.helm.getWorldPosition(v3);
    if (world) v3.sub(world.position);
    [w.x, w.z, w.floorY] = [v3.x, v3.z, v3.y];
    w.vx = w.vz = 0;
    w.bodyYaw = b.yaw - Math.PI; // view3d/player-body.js
    w.atHelm = true; // hendene på rattet
    this.v.body.group.visible = true;
    // Kameraet: bak og over båten i retningen man ser, aldri under vannet.
    const [cy, sy, cp, sp] = [Math.cos(w.yaw), Math.sin(w.yaw), Math.cos(w.pitch), Math.sin(w.pitch)];
    const aimY = v3.y - (SEA_BOAT.DECK - SEA_BOAT.DRAFT) + SEA_CAM.AIM;
    this.cam = this.cam == null ? this.dist : this.cam + (this.dist - this.cam) * Math.min(1, dt * 5);
    const [x, z] = [v3.x + sy * cp * this.cam, v3.z + cy * cp * this.cam];
    const water = seaHeight(this.walk.level, this.walk.world?.shared?.uTime.value ?? 0)(x, z);
    camera.position.set(x, Math.max(aimY - sp * this.cam, water + SEA_CAM.ABOVE), z);
    camera.rotation.set(w.pitch, w.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
  }
}
