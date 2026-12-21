// Heisen i overgangen (gen/seam-pieces.js lift): kabinen står over skjøten med en dør inn (front, side 0) og en ut (bak, side 1).
// Går man inn, lukkes døra bak en, heisen surrer mens tallet over døra tikker videre, det plinger, og døra ut går opp. Kommer man fra
// den andre siden, eller går tilbake, åpnes døra man står ved (uten tur). Dørene er ingen vegg i rutenettet: så lenge en dør er
// lukket, holdes man på sin side av den (clamp). Styres fra view3d/seam-pieces.js.
import { seamSound } from '../audio/seam-sounds.js';

const DOOR_U = [3.97, 6.03]; // dørene langs gangen (u), front og bak
const CAB = [4.25, 5.75]; // inne i kabinen
const TIME = { close: 1.0, ride: 4.2, open: 1.0 };
const BODY = 0.3; // så nær en lukket dør man kommer

export class SeamLift {
  constructor(pieces) {
    this.pieces = pieces;
  }

  /** st: overgangens tilstand; items: dørene og tallene (alle områdene); at: { u, v } der man står, eller null; prev: forrige u. */
  update(st, items, at, prev, dt) {
    const L = (st.lift ??= { side: 0, to: 0, phase: 'idle', time: 0, open: [1, 0], ride: false, ready: true });
    const inCab = !!at && at.u > CAB[0] && at.u < CAB[1] && Math.abs(at.v - 1.5) < 1.45;
    if (!inCab) L.ready = true;
    if (L.phase === 'idle' && at) {
      if (inCab && L.ready) this._go(L, 1 - L.side, true);
      else if (!inCab && L.ready && this._waiting(L, at)) this._go(L, 1 - L.side, false);
    }
    this._step(L, dt);
    if (at) this._hold(L, at, prev);
    this._show(L, items);
  }

  /** Står man ved den lukkede døra utenfra (kom fra den andre siden, eller gikk ut og snudde)? */
  _waiting(L, at) {
    if (Math.abs(at.v - 1.5) > 0.9) return false;
    return L.side === 0 ? at.u > DOOR_U[1] + 0.25 && at.u < DOOR_U[1] + 1.6 : at.u < DOOR_U[0] - 0.25 && at.u > DOOR_U[0] - 1.6;
  }

  _go(L, to, ride) {
    Object.assign(L, { to, ride, phase: 'close', time: 0, ready: false });
    this._sound('slide', 0.32);
  }

  _step(L, dt) {
    if (L.phase === 'idle') return;
    L.time += dt;
    const p = Math.min(1, L.time / TIME[L.phase]);
    if (L.phase === 'close') L.open[L.side] = 1 - p;
    if (L.phase === 'open') L.open[L.to] = p;
    if (p < 1) return;
    L.time = 0;
    if (L.phase === 'close' && L.ride) {
      L.phase = 'ride';
      this._sound('ride', 0.5);
    } else if (L.phase === 'close' || L.phase === 'ride') {
      L.phase = 'open';
      this._sound('ding', 0.32);
      this._sound('slide', 0.28);
    } else {
      L.phase = 'idle';
      L.side = L.to;
    }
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

  /** Dørbladene glir inn i veggen (dir), og tallet over døra ut: fra t, en strek mens den går, så t + 1 (steg 0, 1, 2). */
  _show(L, items) {
    const end = (side) => (side === 0 ? 0 : 2);
    const p = L.time / TIME.ride;
    const step = L.phase === 'ride' ? (p < 0.35 ? end(L.side) : p < 0.7 ? 1 : end(L.to)) : L.phase === 'open' ? end(L.to) : end(L.side);
    for (const it of items) {
      const o = it.userData.object, base = it.userData.base;
      if (o.anim === 'door') it.position.z = base.p.z + o.dir * 0.5 * L.open[o.side];
      if (o.anim === 'num') it.visible = o.step === step;
    }
  }

  _sound(name, gain) {
    const v = this.pieces.v;
    if (v.walk.sound) seamSound(v.audio, name, gain);
  }
}
