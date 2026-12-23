// Heisen i overgangen (gen/seam-pieces.js lift): kabinen står over skjøten med tette dører i begge ender.
// Inne i kabinen trykker spilleren E for å kjøre opp/ned til neste nivå; dørene glir igjen, kabinen rister
// og lyset blafrer et øyeblikk mens etasjetallet tikker videre, det plinger, og døren på andre siden åpner seg.
// Utenfor en lukket dør kan E også brukes for å tilkalle/åpne heisen. Styres fra view3d/seam-pieces.js.
import { seamSound } from '../audio/seam-sounds.js';

const DOOR_U = [3.97, 6.03]; // dørene langs gangen (u), front og bak
const CAB = [4.22, 5.78]; // inne i kabinen
const TIME = { close: 1.0, ride: 4.2, open: 1.0 };
const BODY = 0.3; // så nær en lukket dør man kommer
const ease = (u) => u * u * (3 - 2 * u); // myk start og stopp på heisdørene

export class SeamLift {
  constructor(pieces) {
    this.pieces = pieces;
    this.active = null; // { L, at, inCab, waiting } for nåværende ramme (brukes av prompt/use)
  }

  /** st: overgangens tilstand; items: dørene og tallene (alle områdene); at: { u, v } der man står, eller null; prev: forrige u. */
  update(st, items, at, prev, dt) {
    const L = (st.lift ??= { side: 0, to: 0, phase: 'idle', time: 0, open: [1, 0], ride: false });
    const inCab = !!at && at.u > CAB[0] && at.u < CAB[1] && Math.abs(at.v - 1.5) < 1.45;
    const waiting = !!at && !inCab && this._waiting(L, at);
    if (at) this.active = { L, at, inCab, waiting };
    else if (this.active?.L === L) this.active = null;
    this._step(L, dt, inCab);
    if (at) this._hold(L, at, prev);
    this._show(L, items);
  }

  /** Tekst nederst på skjermen når man er inne i heisen eller ved en lukket heisdør. */
  prompt() {
    const a = this.active;
    if (!a) return null;
    const verb = this.pieces.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (a.inCab) {
      if (a.L.phase === 'idle') return `${verb} ${a.L.side === 0 ? 'ride elevator up' : 'ride elevator back'}`;
      if (a.L.phase === 'ride' || a.L.phase === 'close') return 'Elevator moving…';
      return null;
    }
    if (a.waiting && a.L.phase === 'idle') return `${verb} call elevator`;
    return null;
  }

  /** E: kjør heisen når man står inne, eller åpne døra utenfra. Returnerer true når E ble brukt. */
  use() {
    const a = this.active;
    if (!a || a.L.phase !== 'idle') return false;
    if (a.inCab) {
      this._go(a.L, 1 - a.L.side, true);
      return true;
    }
    if (a.waiting) {
      this._go(a.L, 1 - a.L.side, false);
      return true;
    }
    return false;
  }

  /** Står man ved den lukkede døra utenfra (kom fra den andre siden, eller gikk ut og snudde)? */
  _waiting(L, at) {
    if (Math.abs(at.v - 1.5) > 0.95) return false;
    return L.side === 0 ? at.u > DOOR_U[1] + 0.2 && at.u < DOOR_U[1] + 1.8 : at.u < DOOR_U[0] - 0.2 && at.u > DOOR_U[0] - 1.8;
  }

  _go(L, to, ride) {
    Object.assign(L, { to, ride, phase: 'close', time: 0 });
    this._sound('slide', 0.34);
  }

  _step(L, dt, inCab) {
    if (L.phase === 'idle') return;
    L.time += dt;
    const p = Math.min(1, L.time / TIME[L.phase]);
    if (L.phase === 'close') L.open[L.side] = 1 - ease(p);
    if (L.phase === 'open') L.open[L.to] = ease(p);
    if (L.phase === 'ride' && inCab) this._rideFeel(L.time, p);
    if (p < 1) return;
    L.time = 0;
    if (L.phase === 'close' && L.ride) {
      L.phase = 'ride';
      this._sound('ride', 0.52);
    } else if (L.phase === 'close' || L.phase === 'ride') {
      if (L.phase === 'ride') this._setDip(1);
      L.phase = 'open';
      this._sound('ding', 0.35);
      this._sound('slide', 0.3);
    } else {
      L.phase = 'idle';
      L.side = L.to;
    }
  }

  /** Merkbar risting, start-/stopp-rykk og kort lysblaff i kabinen mens heisen går. */
  _rideFeel(t, p) {
    const cam = this.pieces.v.camera;
    if (cam) {
      const startStop = p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : p > 0.88 ? Math.sin(((1 - p) / 0.12) * Math.PI) : 0;
      const vibY = (Math.sin(t * 42) * 0.6 + Math.sin(t * 67 + 1.3) * 0.4) * (0.008 + startStop * 0.022);
      const vibXZ = Math.sin(t * 29 + 0.7) * (0.004 + startStop * 0.007);
      cam.position.y += vibY;
      cam.position.x += vibXZ;
      cam.position.z += Math.cos(t * 34) * 0.003;
    }
    const dip = (p > 0.34 && p < 0.41) || (p > 0.76 && p < 0.81) ? 0.72 : 1;
    this._setDip(dip);
  }

  _setDip(power) {
    if (this._dip === power) return;
    this._dip = power;
    const v = this.pieces.v;
    v.world?.setPower((v.walk.power ?? 1) * power);
  }

  /** En lukket dør stenger: man holdes på den siden man var (prev). */
  _hold(L, at, prev) {
    if (prev === null || Math.abs(at.v - 1.5) > 0.75) return;
    let u = at.u;
    DOOR_U.forEach((d, k) => {
      if (L.open[k] > 0.85) return;
      if (prev <= d && u > d - BODY) u = d - BODY;
      else if (prev >= d && u < d + BODY) u = d + BODY;
    });
    if (u === at.u) return;
    const w = this.pieces.v.walk.walker;
    w.x += u - at.u;
    w.vx = 0;
    at.u = u;
  }

  /** Dørbladene glir helt inn i sideveggene (0,55 m), og tallet over døra ut tikker fra t via strek til t + 1. */
  _show(L, items) {
    const end = (side) => (side === 0 ? 0 : 2);
    const p = L.time / TIME.ride;
    const step = L.phase === 'ride' ? (p < 0.35 ? end(L.side) : p < 0.7 ? 1 : end(L.to)) : L.phase === 'open' ? end(L.to) : end(L.side);
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base;
      if (o.anim === 'door') it.position.z = base.p.z + o.dir * 0.55 * L.open[o.side];
      if (o.anim === 'num') it.visible = o.step === step;
    }
  }

  _sound(name, gain) {
    const v = this.pieces.v;
    if (v.walk.sound) seamSound(v.audio, name, gain);
  }
}
