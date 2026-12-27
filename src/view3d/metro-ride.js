// T-banen på nivå 3 i Noclip (gen/city-metro.js): vogna står med dørene åpne ved perrongen (dørbladene i modellen glir: mesh.userData
// .slide, world/object-slides.js). Går man inn og blir stående, lukkes dørene, og den går inn i tunnelen; der står den i mørket i
// RIDE.TUNNEL sekunder – inne i et sort skall (metrosleeve) med lysene som glir forbi – mens det rister, hopper i mørket til den andre
// tunnelen og ruller inn på stasjonen ute i byen (world/metro-route.js). Man kan gå i vogna hele veien (gjerdet: midtgangen og
// døråpningene) og flyttes med den. Står man på perrongen der vogna ikke er, står den der likevel: de to stasjonene ser ikke
// hverandre. Kameraet settes på nytt etter at vogna (og en selv) er flyttet, så det ikke henger etter.
import { RIDE, ridePlan, rideAt, inCar, fence, onCarFloor, shake } from '../world/metro-route.js';
import { seamSound } from '../audio/seam-sounds.js';
import { metroRideAudio, metroJoint } from '../audio/metro-sound.js';

const SPAN = 18; // m: lysene ute går rundt over så lang strekning (omtrent vognas lengde)
const DOOR_OUT = 0.005; // m: liten klaring inn i lommen i sideveggen før dørbladene glir til siden

export class MetroRide {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.st = null;
  }

  get v() {
    return this.noclip.ex.v;
  }

  _spec() {
    const zones = this.noclip.zones;
    return zones?.active ? zones.zone?.level?.metro ?? null : null;
  }

  /** Ingen E her: man går inn og ut selv. */
  prompt() {
    return null;
  }

  use() {
    return false;
  }

  stop() {
    metroRideAudio(this.v.audio, 0);
    const w = this.v.walk?.walker;
    if (w && this.st) w.carry = null;
    this.st = null;
  }

  /** Ny vogn i området: ved stasjonen nærmest en, med dørene åpne. */
  _start(zone, spec, w) {
    const side = Math.abs(w.x - spec.docks[0]) <= Math.abs(w.x - spec.docks[1]) ? 0 : 1;
    this.st = { zone, side, x: spec.docks[side], phase: 'dock', t: 0, open: 1, board: 0, arrived: false, time: 0, dist: 0, flow: 0, joint: 0, prev: [w.x, w.z] };
  }

  update(dt) {
    const v = this.v, spec = this._spec();
    if (!spec || !v.walk.active) return void (this.st && this.stop());
    if (v.walk.paused) return void metroRideAudio(v.audio, 0);
    const zone = this.noclip.zones.zone, w = v.walk.walker;
    if (this.st?.zone !== zone) this._start(zone, spec, w);
    const st = this.st;
    const aboard = inCar(spec, st.x, ...st.prev);
    const dx = this._step(dt, spec, w);
    // Med vogna flyttes man (og der man sto i forrige bilde), så gjerdet regnes i vogna.
    if (aboard && dx) {
      w.x += dx;
      st.prev[0] += dx;
    }
    [w.x, w.z] = fence(spec, st.x, st.open > 0.85, st.prev, [w.x, w.z], w.radius);
    st.prev = [w.x, w.z];
    w.carry = (x, z) => (onCarFloor(spec, st.x, x, z) ? spec.y : null);
    this._place(zone);
    if (aboard && st.phase === 'ride') this._camera(v, w);
  }

  /** Dørene, avgangen og turen. Returnerer hvor langt vogna flyttet seg (m). */
  _step(dt, spec, w) {
    const st = this.st;
    st.time += dt;
    const inside = inCar(spec, st.x, w.x, w.z);
    if (st.phase === 'dock') {
      if (!inside) { st.arrived = false; st.warned = false; } // kom man med den, må man ut før den går tilbake
      // Står man på den andre perrongen (man gikk tilbake fra nivået etter), venter vogna der: stasjonene ser ikke hverandre.
      const far = 1 - st.side;
      if (!inside && Math.abs(w.x - spec.docks[far]) < Math.abs(w.x - spec.docks[st.side]) - 20) {
        const moved = spec.docks[far] - st.x;
        Object.assign(st, { side: far, x: spec.docks[far] });
        return moved;
      }
      // Avgang fra stasjonen under bakken krever billett fra billettautomaten i forhallen (view3d/noclip-moments.js).
      if (inside && !st.arrived && st.side === 0) {
        const check = this.noclip.things?.moments?.checkRide(3);
        if (check && !check.ok) {
          if (!st.warned) {
            st.warned = true;
            this.v.hud.flash(check.hint, 5200);
          }
          st.board = 0;
          return 0;
        }
      }
      st.board = inside && !st.arrived ? st.board + dt : 0;
      if (st.board > RIDE.BOARD) {
        Object.assign(st, { phase: 'closing', board: 0 });
        this._sound('chime', 0.32);
      }
      return 0;
    }
    if (st.phase === 'closing') {
      if (!inside) { // ut igjen før dørene var lukket: de går opp igjen
        st.phase = 'opening';
        return 0;
      }
      st.open = Math.max(0, st.open - dt / RIDE.DOORS);
      if (st.open === 0) {
        Object.assign(st, { phase: 'wait', t: 0 });
        this._sound('slide', 0.3);
      }
      return 0;
    }
    if (st.phase === 'opening') {
      st.open = Math.min(1, st.open + dt / RIDE.DOORS);
      if (st.open === 1) st.phase = 'dock';
      return 0;
    }
    if (st.phase === 'wait') {
      if ((st.t += dt) > RIDE.WAIT) Object.assign(st, { phase: 'ride', t: 0, plan: ridePlan(spec, st.side), dist: 0, joint: 0 });
      return 0;
    }
    const at = rideAt(spec, st.plan, (st.t += dt));
    const moved = at.x - st.x;
    Object.assign(st, { x: at.x, flow: at.flow, stage: at.phase });
    st.dist += at.flow * dt;
    const speed = Math.min(1, at.flow / (RIDE.V * 0.88)); // jevn marsjlyd gjennom hele tunnelen uten bølging
    if (this.v.walk.sound) {
      metroRideAudio(this.v.audio, speed);
      const nextJoint = Math.floor(st.dist / RIDE.JOINT);
      if (nextJoint > st.joint) {
        st.joint = nextJoint;
        metroJoint(this.v.audio, speed);
      }
    } else metroRideAudio(this.v.audio, 0);
    if (at.phase === 'done') {
      metroRideAudio(this.v.audio, 0);
      Object.assign(st, { phase: 'opening', t: 0, side: st.plan.to, flow: 0, arrived: true, stage: null });
      this._sound('ding', 0.28);
    }
    return moved;
  }

  /** Vogna med dørbladene, og mørket og lysene ute (bare i tunnelen), der de skal være nå. */
  _place(zone) {
    const st = this.st;
    const dir = st.plan?.dir ?? 1;
    for (const it of zone.world?.objects?.items ?? []) {
      const o = it?.userData.object;
      if (!o?.metro) continue;
      it.userData.base ??= it.position.clone();
      const base = it.userData.base;
      const dark = st.phase === 'ride' && st.stage === 'tunnel';
      if (o.metro === 'car') {
        it.position.x = base.x + st.x - o.at;
        const s = it.scale.x, out = Math.min(1, st.open * 4) * DOOR_OUT;
        for (const m of it.children) if (m.userData.slide) m.position.set((m.userData.slide * RIDE.SLIDE * st.open) / s, 0, -out / s); // ut og til siden
      } else if (o.metro === 'sleeve') {
        it.visible = dark;
        it.position.x = base.x + st.x - o.at;
      } else if (o.metro === 'streak') {
        it.visible = dark;
        const run = (o.k * SPAN) / 3 - st.dist * RIDE.STREAK * dir;
        const rel = ((run % SPAN) + SPAN) % SPAN - SPAN / 2;
        it.position.x = base.x + st.x + rel - o.at;
      }
    }
  }

  /** Kameraet etter vogna, og ristingen. */
  _camera(v, w) {
    const st = this.st;
    w.applyToCamera(v.camera);
    v.camera.position.y += v.walk.base ?? 0;
    const s = shake(st.flow, st.time, st.dist);
    v.camera.position.y += s.y;
    v.camera.rotation.z += s.roll;
    v.body?.update(0, w, v.walk.base ?? 0, v.world.field, v.walk.flashlight?.level ?? 0); // kroppen følger med
  }

  _sound(name, gain, rate = 1) {
    if (this.v.walk.sound) seamSound(this.v.audio, name, gain, rate);
  }
}
