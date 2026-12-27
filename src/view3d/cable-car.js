// Taubanen i Noclip 91 (gen/city-cablecar.js): kabinen henger ved perrongen bak vernet. E tar en inn (man står i kabinen og kan se
// seg rundt, ikke gå: walker.seated), den går over kløften til den andre stasjonen, og E slipper en ut på perrongen der. Står
// kabinen ved den andre stasjonen, kaller E den hit. walker.carry gir gulvet i kabinen mens den henger over lufta.
import { seamSound } from '../audio/seam-sounds.js';

export const CABLE_RIDE = { wait: 1.4, ride: 21, reach: 2.4, out: 0.8 }; // s: før den går og turen; m: hvor nær man må stå, og ut av kanten
const ease = (t) => t * t * (3 - 2 * t);

/** Kabinens plass og fase etter en tur som begynte i from mot to og har gått t sekunder. Ren hjelp (testes). */
export function cabinAt(from, to, t) {
  const k = Math.min(1, Math.max(0, t / CABLE_RIDE.ride));
  return { x: from + (to - from) * ease(k), done: k >= 1 };
}

/** Hvilken stasjon (0 vest, 1 øst) man står på ved løpet, eller null når man ikke står ved kanten. Ren hjelp (testes). */
export function stationAt(spec, x, z) {
  const [lx0, lz0, lx1, lz1] = spec.lane;
  if (z < lz0 - 1 || z > lz1 + 1) return null;
  if (x <= lx0 && x > lx0 - CABLE_RIDE.reach) return 0;
  if (x >= lx1 && x < lx1 + CABLE_RIDE.reach) return 1;
  return null;
}

/** Der man settes ned på perrongen ved stasjon side når man går ut, innenfor vernet. Ren hjelp (testes). */
export function stepOutAt(spec, side) {
  const [lx0, , lx1] = spec.lane;
  return [side ? lx1 + CABLE_RIDE.out : lx0 - CABLE_RIDE.out, spec.z];
}

export class CableCar {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.st = null;
  }

  get v() {
    return this.noclip.ex.v;
  }

  stop() {
    const w = this.v.walk?.walker;
    if (w) {
      w.carry = null;
      if (this.st?.aboard) w.seated = false;
    }
    this.st = null;
  }

  _spec() {
    const zones = this.noclip.zones;
    return zones?.active ? zones.zone?.level?.cable ?? null : null;
  }

  /** Teksten ved E: inn, ut, eller kall kabinen hit. */
  prompt() {
    const spec = this._spec(), st = this.st;
    if (!spec || !st) return null;
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (st.aboard) return st.phase === 'dock' ? `${e} step out` : null;
    const side = stationAt(spec, this.v.walk.walker.x, this.v.walk.walker.z);
    if (side == null) return null;
    if (st.phase === 'ride') return null;
    return side === st.side ? `${e} step into the cable car` : `${e} call the cable car`;
  }

  /** E: inn i kabinen, ut av den, eller kall den hit. Returnerer true når E ble brukt. */
  use() {
    const spec = this._spec(), st = this.st;
    if (!spec || !st || st.phase === 'ride') return false;
    const w = this.v.walk.walker;
    if (st.aboard) {
      [w.x, w.z] = stepOutAt(spec, st.side);
      [w.vx, w.vz, w.seated, st.aboard] = [0, 0, false, false];
      this._sound('ding', 0.25);
      return true;
    }
    const side = stationAt(spec, w.x, w.z);
    if (side == null) return false;
    if (side !== st.side) {
      this._go(spec); // kalt hit: den kommer tom
      return true;
    }
    // Avgang fra vestre tårn krever taubanepass fra skranken (view3d/noclip-moments.js).
    if (side === 0) {
      const check = this.noclip.things?.moments?.checkRide(91);
      if (check && !check.ok) {
        this.v.hud.flash(check.hint, 5000);
        return true;
      }
    }
    Object.assign(st, { aboard: true, t: 0 });
    [w.x, w.z, w.vx, w.vz] = [st.x, spec.z, 0, 0];
    w.seated = w.onGround = true; // man står i kabinen: se seg rundt, ikke gå (view3d/walker.js)
    this._sound('ding', 0.25);
    return true;
  }

  _go(spec) {
    Object.assign(this.st, { phase: 'ride', t: 0, from: this.st.x, to: spec.dock[1 - this.st.side] });
    this._sound('ride', 0.45);
  }

  update(dt) {
    const v = this.v, spec = this._spec();
    if (!spec || !v.walk.active) return void (this.st && this.stop());
    if (v.walk.paused) return;
    const zone = this.noclip.zones.zone, w = v.walk.walker;
    if (this.st?.zone !== zone) {
      if (this.st?.aboard) w.seated = false;
      this.st = { zone, x: spec.dock[0], side: 0, phase: 'dock', t: 0, aboard: false };
    }
    const st = this.st;
    w.carry = (x, z) => (Math.abs(x - st.x) < spec.half[0] && Math.abs(z - spec.z) < spec.half[1] ? spec.y : null);
    if (st.phase === 'dock') {
      // Går man inn, går den etter en liten stund – men bare én gang: fremme står den til man går ut (left).
      if (st.aboard && !st.left && (st.t += dt) > CABLE_RIDE.wait) {
        st.left = true;
        this._go(spec);
      }
    } else {
      st.t += dt;
      const { x, done } = cabinAt(st.from, st.to, st.t);
      st.x = x;
      if (done) {
        Object.assign(st, { phase: 'dock', side: 1 - st.side, t: 0 });
        this._sound('ding', 0.3);
        if (st.aboard) v.hud.flash(`${v.walk.session?.touch ? 'Tap Use' : 'E'} to step out.`, 3000);
      }
    }
    if (st.phase === 'dock' && !st.aboard) st.left = false;
    if (st.aboard) [w.x, w.z, w.vx, w.vz] = [st.x, spec.z, 0, 0];
    for (const it of zone.world?.objects?.items ?? []) {
      if (!it?.userData.object?.cable) continue;
      it.userData.base ??= it.position.x;
      it.position.x = it.userData.base + st.x - spec.dock[0];
    }
  }

  _sound(name, gain) {
    if (this.v.walk.sound) seamSound(this.v.audio, name, gain);
  }
}
