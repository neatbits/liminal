// Overgangene med en scene i Noclip (gen/seam-pieces.js) mens man går gjennom dem: heisen (view3d/seam-lift.js), strimlene som
// dyttes til side, lyset fra et tog som går forbi ute, svingdøra som går rundt med en, lampen i portalen, pipet i kassa, blitsene i
// fotoautomaten, sceneteppet som går fra hverandre og klappingen i salen. Gjenstandene ligger i begge områdene ved skjøten (de tegnes
// hver sin halvdel), så alt flyttes i begge: i gangens mål (u langs, v på tvers), regnet fra der de sto (userData.base).
import * as THREE from 'three';
import { seamSound } from '../audio/seam-sounds.js';
import { seamSpec } from '../gen/seam-kinds.js';
import { LAST_LEVEL } from '../gen/noclip-levels.js';
import { SEAM } from '../gen/zone-corridor.js';
import { SeamLift } from './seam-lift.js';

const S = SEAM.S;
const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion();
const p = new THREE.Vector3();
const clamp = (x) => Math.max(0, Math.min(1, x));
const crossed = (prev, u, at) => prev !== null && (prev - at) * (u - at) < 0;
const BOOTH = { count: [0, 0.7, 1.4], flash: [2.1, 3.0, 3.9, 4.8] }; // s: nedtellingen og de fire bildene

export class SeamPieces {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.state = new Map(); // overgang nr. t → tilstanden der
    this.lift = new SeamLift(this);
  }

  get v() {
    return this.noclip.ex.v;
  }

  stop() {
    this.state.clear();
    this.lift.active = null;
  }

  prompt() {
    return this.lift.prompt();
  }

  use() {
    return this.lift.use();
  }

  /** Hvor man står: overgangen t og (u, v) i gangens mål, eller null utenfor gangene. */
  _where() {
    const zones = this.noclip.zones;
    const zone = zones.zone;
    if (!zone?.level) return null;
    const w = this.v.walk.walker;
    if (zone.entry !== null && w.x < S + 0.5) return { t: zones.c, u: w.x, v: w.z - zone.entry };
    if (!zone.last && w.x > zone.level.w - S - 0.5) return { t: zones.c + 1, u: w.x - (zone.level.w - S), v: w.z - zone.exit };
    return null;
  }

  /** Det som beveger seg i overgang nr. t, i alle områdene som er bygget (begge sider av skjøten). */
  _items(t) {
    const out = [];
    for (const zone of this.noclip.zones.list) {
      for (const it of zone?.world?.objects?.items ?? []) {
        const o = it?.userData.object;
        if (!o?.anim || o.seam !== t) continue;
        it.userData.base ??= { p: it.position.clone(), q: it.quaternion.clone(), s: it.scale.clone() };
        out.push(it);
      }
    }
    return out;
  }

  update(dt) {
    const v = this.v;
    const zones = this.noclip.zones;
    if (!zones.active || v.walk.paused || !v.walk.active) return;
    const at = this._where();
    for (const t of [zones.c, zones.c + 1]) {
      const piece = t > 0 && t < LAST_LEVEL ? seamSpec(t, LAST_LEVEL).piece : null;
      if (!piece) continue;
      if (!this.state.has(t)) this.state.set(t, { prev: null });
      const st = this.state.get(t);
      const here = at?.t === t ? at : null;
      this._piece(piece, st, this._items(t), here, dt);
      st.prev = here ? here.u : null;
    }
  }

  _piece(piece, st, items, at, dt) {
    const prev = st.prev;
    if (piece === 'lift') return this.lift.update(st, items, at, prev, dt);
    if (piece === 'strips') this._strips(st, items, at, dt);
    if (piece === 'train') this._train(st, items, at, prev, dt);
    if (piece === 'revolving') this._revolve(st, items, at);
    if (piece === 'security') {
      if (at && crossed(prev, at.u, 4.9) && Math.abs(at.v - 1.5) < 0.6) {
        st.lamp = 1.8;
        this._sound('okchime', 0.28);
      }
      st.lamp = Math.max(0, (st.lamp ?? 0) - dt);
      for (const it of items) it.visible = st.lamp > 0;
    }
    if (piece === 'checkout' && at && crossed(prev, at.u, 3.05) && at.v < 1.7) this._sound('scan', 0.3);
    if (piece === 'garage' && at && crossed(prev, at.u, 3.5)) this._sound('rattle', 0.35);
    if (piece === 'photobooth') this._booth(st, items, at, dt);
    if (piece === 'stage') this._stage(st, items, at, dt);
  }

  /** Strimlene henger fra toppen og dyttes vekk fra en, svinger litt etter og legger seg. */
  _strips(st, items, at, dt) {
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base, d = it.userData;
      const vk = 1.1 + 0.2 * o.k;
      let target = 0;
      if (at) {
        const du = at.u - 3.5;
        const push = clamp(1 - Math.abs(du) / 0.5) * clamp(1 - (Math.abs(at.v - vk) - 0.2) / 0.25);
        target = (du < 0 ? 1 : -1) * push * 1.35;
        if (push > 0.5 && !st.whoosh) {
          st.whoosh = true;
          this._sound('whoosh', 0.22);
        }
        if (Math.abs(du) > 1.2) st.whoosh = false;
      }
      d.angV = ((d.angV ?? 0) + ((target - (d.ang ?? 0)) * 60 - (d.angV ?? 0) * 6) * dt);
      d.ang = (d.ang ?? 0) + d.angV * dt;
      q.setFromAxisAngle(AXIS_Z, d.ang);
      it.quaternion.copy(q).multiply(base.q);
      p.set(0, -2.0, 0).applyQuaternion(q);
      it.position.set(base.p.x + p.x, base.p.y + 2.0 + p.y, base.p.z + p.z);
    }
  }

  /** Signalet når man går inn i vognen, og et tog som passerer ute i tunnelen midt i den. */
  _train(st, items, at, prev, dt) {
    if (at && (crossed(prev, at.u, 1.3) || crossed(prev, at.u, 5.7))) this._sound('chime', 0.3);
    if (at && !st.passed && (crossed(prev, at.u, 2.8) || crossed(prev, at.u, 4.2))) {
      st.passed = true;
      st.streak = 0;
      this._sound('rumble', 0.5);
    }
    if (!at) st.passed = false;
    if (st.streak !== undefined) st.streak += dt;
    const k = st.streak === undefined ? -1 : st.streak / 1.4;
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base;
      it.visible = k >= 0 && k < 1;
      it.position.x = base.p.x + o.dir * 3.6 * Math.max(0, k);
    }
  }

  /** Vingene går rundt med en: man står alltid midt i et rom mellom to vinger, så de aldri går gjennom en. */
  _revolve(st, items, at) {
    st.theta ??= Math.PI / 4;
    if (at) {
      const [du, dv] = [at.u - 4, at.v - 1.5];
      if (Math.hypot(du, dv) < 1.2) {
        const phi = Math.atan2(-dv, du);
        const k = Math.round((st.theta - phi - Math.PI / 4) / (Math.PI / 2));
        const theta = phi + Math.PI / 4 + (k * Math.PI) / 2;
        st.turned = (st.turned ?? 0) + Math.abs(theta - st.theta);
        if (st.turned > 0.6) {
          st.turned = 0;
          this._sound('whoosh', 0.16);
        }
        st.theta = theta;
      }
    }
    for (const it of items) it.quaternion.setFromAxisAngle(AXIS_Y, st.theta).multiply(it.userData.base.q);
  }

  /** Fotoautomaten: forhengene skyves til side der man går, og inne teller den ned og tar fire bilder (blitsen i HUD-en). */
  _booth(st, items, at, dt) {
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base, d = it.userData;
      const want = at && Math.abs(at.v - 1.5) < 0.8 ? clamp(1 - (Math.abs(at.u - o.at) - 0.35) / 0.8) : 0;
      d.open = (d.open ?? 0) + (want - (d.open ?? 0)) * Math.min(1, dt * 5);
      const sx = 1 - 0.78 * d.open;
      it.scale.set(base.s.x * sx, base.s.y, base.s.z);
      it.position.z = base.p.z - 0.49 * (1 - sx);
    }
    if (at && !st.shot && at.u > 3.35 && at.u < 4.65 && Math.abs(at.v - 1.5) < 0.5) [st.shot, st.clock] = [true, 0];
    if (!at || at.u < 2 || at.u > 6.5) st.shot = false;
    if (st.clock === undefined) return;
    const was = st.clock;
    st.clock += dt;
    for (const c of BOOTH.count) if (was < c && st.clock >= c) this._sound('count', 0.25);
    for (const f of BOOTH.flash) {
      if (was >= f || st.clock < f) continue;
      this.v.hud.photoFlash();
      this._sound('shutter', 0.4);
    }
    if (st.clock > BOOTH.flash.at(-1) + 0.5) st.clock = undefined;
  }

  /** Sceneteppet går fra hverandre når man kommer nær (fra begge sider), og i spotlyset klapper én person langt ute i salen. */
  _stage(st, items, at, dt) {
    const want = at ? clamp((2.3 - Math.abs(at.u - 3.88)) / 1.3) : 0;
    if (want > 0.2 && !st.opened) {
      st.opened = true;
      this._sound('whoosh', 0.3, 0.6);
    }
    if (want === 0) st.opened = false;
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base, d = it.userData;
      d.open = (d.open ?? 0) + (want - (d.open ?? 0)) * Math.min(1, dt * 2.5);
      const sx = 1 - 0.62 * d.open;
      it.scale.set(base.s.x * sx, base.s.y, base.s.z);
      it.position.z = base.p.z + o.dir * 0.8 * (1 - sx);
    }
    const inSpot = at && Math.hypot(at.u - 6, at.v - 1.5) < 0.55;
    if (inSpot && !st.clapped) {
      st.clapped = true;
      this._sound('claps', 0.45);
    }
    if (!at) st.clapped = false;
  }

  _sound(name, gain, rate = 1) {
    if (this.v.walk.sound) seamSound(this.v.audio, name, gain, rate);
  }
}
