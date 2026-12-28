// Å være i hallen i Pool Day: sette seg (E ved en solseng, lenestol eller benk – blikket senkes, hint og knapper blir borte, og klokka går
// litt fortere; gå eller E for å reise seg), legge en kubbe på peisen (vedkurven, view3d/pool-controls.js addLog) og finne de gjemte endene
// (core/pool-hidden.js: E plukker en opp, og den settes på benken under tavla). E virker på det man ser på, innenfor rekkevidde.
import * as THREE from 'three';
import { objectPose, FACING } from '../core/object-pose.js';
import { yawFromDir } from '../core/spawn.js';
import { HIDDEN, hiddenSpot, shelfSpot } from '../core/pool-hidden.js';
import { createDucks } from '../world/ducks.js';

export const REST = Object.freeze({
  REACH: 2.2, // m: så nær må det man vil bruke, være
  ANGLE: 0.4, // rad: så rett må man se på det
  SEATS: { deckchair: 0.72, tubchair: 0.6, indoorbench: 0.62, saunabench: 0.42 }, // hvor mye lavere øynene er når man sitter (m)
  TIME: 4, // klokka går så mye fortere mens man sitter (når den går som vanlig)
  OUT: 0.35, // m foran setet man står når man reiser seg
});

const PROMPTS = { seat: 'sit down', logs: 'put a log on the fire', duck: 'pick up the duck' };

export class PoolRest {
  /** @param run view3d/pool-day.js (PoolDayRun) */
  constructor(run) {
    this.run = run;
    this.seat = null; // { x, z, yaw, drop, out: [x, z] } mens man sitter
    this.drop = 0; // hvor langt ned blikket er nå (glir mot setets)
    this.ducks = null;
    this.still = HIDDEN.map(() => ({ x: 0, y: -10, z: 0, yaw: 0, state: 'still', phase: 0 })); // endene slik world/ducks.js vil ha dem
  }

  get v() {
    return this.run.ex.v;
  }

  get seated() {
    return this.seat !== null;
  }

  /** Klokka går så mye fortere nå (view3d/pool-day.js). */
  get timeScale() {
    return this.seat ? REST.TIME : 1;
  }

  /** Verdenen som vises: de gjemte endene (egen instansgruppe, i hver sin farge). */
  attach(world, sample) {
    this.ducks?.dispose();
    this.ducks = createDucks(HIDDEN.length, world.shared, sample, (i) => HIDDEN[i]);
    world.group.add(this.ducks.group);
  }

  /** Det man kan bruke med E: setene, vedkurven og de gjemte endene man ikke har funnet. */
  _targets() {
    const level = this.run.run.level;
    const out = [];
    for (const o of level.objects) {
      if (REST.SEATS[o.id] !== undefined) {
        const p = objectPose(level, o);
        out.push({ kind: 'seat', x: p.x, y: p.y + 0.45, z: p.z, o, p });
      } else if (o.id === 'logbasket') {
        const p = objectPose(level, o);
        out.push({ kind: 'logs', x: p.x, y: p.y + 0.35, z: p.z });
      }
    }
    const found = this.run.keep.rec?.hidden ?? [];
    for (const h of HIDDEN) {
      const s = !found.includes(h.id) && hiddenSpot(level, h);
      if (s) out.push({ kind: 'duck', x: s.x, y: s.y + 0.12, z: s.z, h });
    }
    return out;
  }

  /** Det man ser på og når (nærmest midt i blikket), eller null. */
  _aimed() {
    const camera = this.v.camera;
    const look = camera.getWorldDirection(new THREE.Vector3());
    const to = new THREE.Vector3();
    let best = null, angle = REST.ANGLE;
    for (const t of this._targets()) {
      to.set(t.x, t.y, t.z).sub(camera.position);
      const d = to.length();
      if (d > REST.REACH || d < 1e-3) continue;
      const a = look.angleTo(to);
      if (a < angle) [best, angle] = [t, a];
    }
    return best;
  }

  prompt() {
    if (this.seat) return null;
    const t = this._aimed();
    return t ? `E – ${PROMPTS[t.kind]}` : null;
  }

  /** E: reis deg, eller bruk det man ser på. Returnerer om E ble brukt. */
  use() {
    if (this.seat) return this.stand(), true;
    const t = this._aimed();
    if (!t) return false;
    if (t.kind === 'seat') this._sit(t);
    else if (t.kind === 'logs') this.run.controls?.addLog();
    else this.run.keep.foundHidden(t.h);
    return true;
  }

  /** Sett deg: midt på setet, med ansiktet samme vei som det (forsiden mot FACING[rot]). */
  _sit({ o, p }) {
    const [fx, fz] = FACING[o.rot & 3];
    const reach = (fx ? p.w : p.d) / 2 + REST.OUT;
    this.seat = { x: p.x, z: p.z, yaw: yawFromDir(fx, fz), drop: REST.SEATS[o.id], out: [p.x + fx * reach, p.z + fz * reach] };
    const w = this.v.walk.walker;
    [w.yaw, w.pitch] = [this.seat.yaw, -0.05];
    w.seated = true;
    w.seatYaw = this.seat.yaw;
    this.v.hud.root.classList.add('resting');
    this.v.hud.flash('Move or press E to get up.', 2500);
  }

  /** Reis deg: foran setet. */
  stand() {
    if (!this.seat) return;
    const w = this.v.walk.walker;
    [w.x, w.z] = this.seat.out;
    w.vx = w.vz = 0;
    w.seated = false;
    w.seatYaw = null;
    this.seat = null;
    this.v.hud.root.classList.remove('resting');
  }

  /** Hver ramme (etter gåmodus): på setet til man går, blikket glir ned og opp, og de gjemte endene der de er. */
  update(dt, time) {
    const w = this.v.walk.walker, input = this.v.walk.input;
    if (this.seat && (input.forward || input.strafe || input.jumping)) this.stand();
    if (this.seat) {
      [w.x, w.z, w.vx, w.vz] = [this.seat.x, this.seat.z, 0, 0];
    }
    const target = this.seat?.drop ?? 0;
    this.drop += (target - this.drop) * Math.min(1, dt * 4);
    if (!this.run.extras?.floating) w.seatDrop = this.drop;
    this._ducks(time);
  }

  /** De gjemte endene: der de ligger, eller på benken under tavla i den rekkefølgen de ble funnet. */
  _ducks(time) {
    if (!this.ducks) return;
    const level = this.run.run.level, found = this.run.keep.rec?.hidden ?? [];
    HIDDEN.forEach((h, i) => {
      const k = found.indexOf(h.id);
      const s = k >= 0 ? shelfSpot(level, k) : hiddenSpot(level, h);
      Object.assign(this.still[i], s ? { x: s.x, y: s.y + 0.045, z: s.z, yaw: s.yaw } : { y: -10 });
    });
    this.ducks.update(this.still, time);
  }

  stop() {
    this.stand();
    const w = this.v.walk.walker;
    w.seatDrop = 0;
    this.drop = 0;
    this.ducks?.dispose();
    this.ducks = null;
  }
}
