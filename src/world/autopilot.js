// Drømmegange: en autopilot som glir sakte og mykt gjennom rommet. Den unngår både vegger, vann
// og solide møbler/gjenstander, ser flere ruter fram langs fri sikt for jevne buer uten rutenett-vrikking,
// og går etter noen etapper mot en dør til ingensteds videre til neste nivå. Ren logikk.
import { TILE, getTile } from '../core/level.js';
import { DOOR, doorInfo } from '../core/doors.js';
import { floorAt } from '../core/heights.js';
import { OBJECTS } from '../core/objects.js';
import { poser, objectBox } from '../core/object-pose.js';
import { NEIGHBOURS, distanceMap, canStep, passable } from './paths.js';

export const DRIFT = {
  SPEED: 0.6, // andel av gangfarten (≈ 0,9 m/s)
  ARRIVE: 0.75, // så nær målet regnes som framme
  LEG: [10, 42], // ønsket etappelengde (veilengde)
  STUCK: 1.8, // sekunder uten å komme noen vei før den styrer unna og velger nytt mål
  LOOKAHEAD: 3, // ruter fram for myke buer over åpne gulv
};

/** Bygger en maske over ruter opptatt av solide møbler i kroppshøyde, så drømmegangen glir rundt dem. */
function solidObjectMask(level) {
  const { w, h } = level;
  const mask = new Uint8Array(w * h);
  const objs = level.objects;
  if (!objs?.length) return mask;
  const pose = poser(level);
  for (const o of objs) {
    const def = OBJECTS[o.id];
    if (!def || def.floats || def.walk || def.shell || def.flat || def.mount === 'wall' || def.mount === 'ceiling') continue;
    const p = pose(o);
    const fy = floorAt(level, o.x, o.z);
    if (p.y > fy + 1.45 || p.y + p.h < fy + 0.35) continue;
    const [x0, z0, x1, z1] = objectBox(p);
    const c0 = Math.max(0, Math.floor(x0 + 0.12));
    const c1 = Math.min(w - 1, Math.floor(x1 - 0.12));
    const r0 = Math.max(0, Math.floor(z0 + 0.12));
    const r1 = Math.min(h - 1, Math.floor(z1 - 0.12));
    for (let z = r0; z <= r1; z++) for (let x = c0; x <= c1; x++) mask[z * w + x] = 1;
  }
  return mask;
}

/** Sjekker om en rett linje fra (x0, z0) til (x1, z1) holder god margin unna vegger, vann og møbler. */
function lineClear(level, x0, z0, x1, z1, blocked) {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 3));
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const x = x0 + (x1 - x0) * u;
    const z = z0 + (z1 - z0) * u;
    for (const [ox, oz] of [[0, 0], [0.24, 0], [-0.24, 0], [0, 0.24], [0, -0.24]]) {
      if (!passable(level, Math.floor(x + ox), Math.floor(z + oz), true, true, blocked)) return false;
    }
  }
  return true;
}

/** Dører til ingensteds man kan gå gjennom: { x, z, fx, fz, yaw } (fx, fz = ruten foran). */
export function exitSpots(level) {
  const out = [];
  for (let z = 0; z < level.h; z++) {
    for (let x = 0; x < level.w; x++) {
      const d = doorInfo(level, x, z);
      if (!d?.oneSided || d.state === DOOR.NONE) continue;
      const [fx, fz] = d.pz ? [x, z + d.side] : [x + d.side, z];
      if (getTile(level, fx, fz) !== TILE.FLOOR) continue;
      out.push({ x, z, fx, fz, yaw: Math.atan2(-(x - fx), -(z - fz)) });
    }
  }
  return out;
}

export class Autopilot {
  /** exits: false – går aldri mot en dør til ingensteds (et eget rom, view3d/explore.js homeWalk). */
  constructor(level, rand = Math.random, { exits = true } = {}) {
    this.level = level;
    this.rand = rand;
    this.exits = exits;
    this.blocked = solidObjectMask(level);
    this.activeBlocked = this.blocked;
    this.visits = new Uint8Array(level.w * level.h);
    this.target = null;
    this.map = null;
    this.legs = 0;
    this.exitAfter = 3 + Math.floor(rand() * 4);
    this.stuck = 0;
    this.last = null;
  }

  _plan(x, z) {
    const { w } = this.level;
    const sx = Math.floor(x);
    const sz = Math.floor(z);
    // Hvis gåeren står inne i et møbelfotavtrykk, fall tilbake til uhindret kart for dette strekket.
    const useBlocked = this.blocked[sz * w + sx] ? null : this.blocked;
    this.activeBlocked = useBlocked;
    const from = distanceMap(this.level, sx, sz, true, true, useBlocked);
    const exits = this.exits ? exitSpots(this.level).filter((e) => from[e.fz * w + e.fx] < Infinity) : [];
    this.legs++;
    if (this.legs > this.exitAfter && exits.length) {
      const e = exits[Math.floor(this.rand() * exits.length)];
      this.target = { x: e.fx + 0.5, z: e.fz + 0.5, exit: e };
    } else {
      // Blant tilfeldige ruter et passe stykke unna: helst langt borte, fritt for møbler og uutforsket.
      let best = null;
      let bestScore = -1;
      for (let k = 0; k < 90; k++) {
        const i = Math.floor(this.rand() * from.length);
        const d = from[i];
        if (d === Infinity || getTile(this.level, i % w, (i / w) | 0) !== TILE.FLOOR) continue;
        const inRange = d >= DRIFT.LEG[0] && d <= DRIFT.LEG[1];
        const score = (inRange ? 2 : 0.5) * d * (0.6 + this.rand() * 0.8) / (1 + this.visits[i] * 3);
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      if (best === null) {
        this.target = null;
        return;
      }
      this.target = { x: (best % w) + 0.5, z: ((best / w) | 0) + 0.5, exit: null };
    }
    this.map = distanceMap(this.level, Math.floor(this.target.x), Math.floor(this.target.z), true, true, useBlocked);
  }

  /**
   * Punktet å styre mot: følger avstandskartet 1–3 ruter fram så lenge siktlinjen er helt fri
   * (unngår rutenett-vrikking i åpne haller uten å skjære hjørner inn i vann eller møbler).
   */
  _aim(x, z) {
    const { w } = this.level;
    let cx = Math.floor(x);
    let cz = Math.floor(z);
    if (this.map[cz * w + cx] === Infinity) return null;
    const path = [];
    for (let step = 0; step < DRIFT.LOOKAHEAD; step++) {
      let best = this.map[cz * w + cx];
      let next = null;
      for (const [dx, dz] of NEIGHBOURS) {
        const j = (cz + dz) * w + cx + dx;
        if (this.map[j] < best - 1e-6 && canStep(this.level, cx, cz, dx, dz, true, true, this.activeBlocked)) {
          best = this.map[j];
          next = [cx + dx, cz + dz];
        }
      }
      if (!next) break;
      [cx, cz] = next;
      const isGoal = cx === Math.floor(this.target.x) && cz === Math.floor(this.target.z);
      path.push([isGoal ? this.target.x : cx + 0.5, isGoal ? this.target.z : cz + 0.5]);
      if (isGoal) break;
    }
    if (!path.length) return [this.target.x, this.target.z];
    let pick = path[0];
    for (let i = path.length - 1; i >= 1; i--) {
      if (lineClear(this.level, x, z, path[i][0], path[i][1], this.activeBlocked)) {
        pick = path[i];
        break;
      }
    }
    return pick;
  }

  /**
   * @param walker { x, z } der man står nå
   * @returns {{ forward, yaw } | { exit } | null} fart og retning, en utgang å gå gjennom,
   *          eller null når det ikke finnes noe sted å gå
   */
  update(dt, walker) {
    const { w, h } = this.level;
    const cx = Math.floor(walker.x);
    const cz = Math.floor(walker.z);
    for (let z = cz - 2; z <= cz + 2; z++) {
      for (let x = cx - 2; x <= cx + 2; x++) if (x >= 0 && z >= 0 && x < w && z < h) this.visits[z * w + x] = Math.min(255, this.visits[z * w + x] + 1);
    }
    // Står den fast (hevet gulv, en trang krok), merkes stedet og nytt mål velges raskt.
    if (this.last) {
      const moved = Math.hypot(walker.x - this.last.x, walker.z - this.last.z);
      this.stuck = moved < 0.2 * dt ? this.stuck + dt : 0;
    }
    this.last = { x: walker.x, z: walker.z };
    if (!this.target || this.stuck > DRIFT.STUCK) {
      if (this.stuck > DRIFT.STUCK) {
        for (let z = cz - 1; z <= cz + 1; z++) {
          for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && z >= 0 && x < w && z < h) this.visits[z * w + x] = Math.min(255, this.visits[z * w + x] + 25);
        }
      }
      this.stuck = 0;
      this._plan(walker.x, walker.z);
      if (!this.target) return null;
    }
    if (Math.hypot(this.target.x - walker.x, this.target.z - walker.z) < DRIFT.ARRIVE) {
      if (this.target.exit) return { exit: this.target.exit };
      this._plan(walker.x, walker.z);
      if (!this.target) return null;
    }
    const aim = this._aim(walker.x, walker.z);
    if (!aim) {
      this._plan(walker.x, walker.z);
      return this.target ? { forward: 0, yaw: null } : null;
    }
    return { forward: DRIFT.SPEED, yaw: Math.atan2(-(aim[0] - walker.x), -(aim[1] - walker.z)) };
  }
}
