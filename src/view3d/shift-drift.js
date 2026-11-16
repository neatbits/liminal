// Hvor skyggen i Night Shift står, og hvordan den svever ut (view3d/shift-run.js). Vanligvis står den på punktet sitt, vendt mot
// kameraet som ser det. Når blikket har holdt den for lenge (gen/shift-gaze.js), drar den mens man ser på: svever bortover mot neste
// punkt om det er i samme fløy, ellers bort fra kameraet og ut av bildet – så står den ved det neste.
export const DRIFT = {
  TIME: 2.6, // s
  AWAY: 4.5, // m bort fra kameraet når neste punkt er i en annen fløy (eller i hallen)
  RISE: 0.5, // m opp midt i svevet
};

const ease = (u) => u * u * (3 - 2 * u);

export class ShadowPath {
  /** @param shift view3d/shift-run.js (ShiftRun): facility, seat, _world, figure */
  constructor(shift) {
    this.s = shift;
    this.drift = null; // { id (punktet den drar fra), from, to, look, t }
  }

  reset() {
    this.drift = null;
  }

  /** Punktet id: plassen i verden og det den vender mot (kameraet som ser punktet, eller stolen ved døren). */
  _at(id) {
    const { facility, seat } = this.s;
    const n = facility.nodes.get(id);
    const [ox, oz] = n.zone < 0 ? [0, 0] : facility.wings[n.zone].offset;
    return { n, pos: this.s._world(n), look: n.cam ? [ox + n.cam.pos[0], oz + n.cam.pos[2]] : [seat.x, seat.z] };
  }

  /** Den drar fra punktet `from` til `to` mens man ser på. */
  leave(from, to) {
    const a = this._at(from);
    const b = this._at(to);
    let end = b.pos;
    if (a.n.zone !== b.n.zone) {
      const [dx, dz] = [a.pos[0] - a.look[0], a.pos[2] - a.look[1]];
      const d = Math.hypot(dx, dz) || 1;
      end = [a.pos[0] + (dx / d) * DRIFT.AWAY, a.pos[1], a.pos[2] + (dz / d) * DRIFT.AWAY];
    }
    this.drift = { id: from, from: a.pos, to: end, look: a.look, t: 0 };
  }

  /** Hver ramme: svevet, eller punktet den står på (node). */
  update(dt, node) {
    const d = this.drift;
    if (!d) {
      const { pos, look } = this._at(node);
      return this.s.figure.place(...pos, ...look);
    }
    d.t += dt;
    const u = Math.min(1, d.t / DRIFT.TIME);
    const e = ease(u);
    const at = [0, 1, 2].map((k) => d.from[k] + (d.to[k] - d.from[k]) * e);
    at[1] += Math.sin(u * Math.PI) * DRIFT.RISE;
    this.s.figure.place(...at, ...d.look);
    if (u >= 1) this.drift = null;
  }
}
