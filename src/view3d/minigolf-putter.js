// Spillbar minigolf i førsteperson (nivå 94, gen/scene-minigolf.js):
// E ved køllestativet (golfrack) eller ved en golfball tar frem 3D-putteren. Tydelig 3D-siktepil med prikker på filten
// + kraftmåler i HUD mens du holder inne venstre museknapp; slipp for å slå langs bakken. R legger ballen tilbake på tee.
import * as THREE from 'three';
import { poser } from '../core/objects.js';
import { golfLaneShapes, golfBallInCup, parLabel } from '../core/minigolf.js';
import { playPutt, playCup } from '../audio/minigolf.js';
import { AIM_DOTS, buildPutterMesh, buildAimGuide, buildPowerMeter } from './minigolf-visuals.js';

const _off = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

const PUTT = Object.freeze({
  REACH: 2.6,
  RACK_REACH: 2.8,
  MIN: 2.4,
  MAX: 14.5,
  CHARGE: 1.0,
});

export class MinigolfPutter {
  constructor(walk, soft) {
    this.walk = walk;
    this.soft = soft;
    this.active = false;
    this.charge = null;
    this.swing = 0;
    this.level = null;
    this.lanes = [];
    this.racks = [];
    this.strokes = new Map();
    this.cool = new Map();
    this.respawn = new Map(); // ballIndex -> { left, lane } for trygg tee-retur uten setTimeout
    this.done = new Set();
    this.teed = false;
    this.time = 0;

    this.mesh = buildPutterMesh();
    this.guide = buildAimGuide();
    this.meter = buildPowerMeter(walk.hud?.root ?? document.body);

    this._down = (e) => { if (e.button === 0 && this._live() && this._nearBall() != null) this.charge = 0; };
    this._up = (e) => { if (e.button === 0 && this.charge != null) this._stroke(); };
    globalThis.window?.addEventListener('mousedown', this._down);
    globalThis.window?.addEventListener('mouseup', this._up);
  }

  reset(level, objects = null) {
    this.active = false;
    this.charge = null;
    this.swing = 0;
    this.level = level;
    this.strokes.clear();
    this.cool.clear();
    this.respawn.clear();
    this.done.clear();
    this.teed = false;
    this.mesh.visible = false;
    this.guide.group.visible = false;
    if (this.meter) this.meter.wrap.style.display = 'none';
    this.mesh.parent?.remove(this.mesh);
    this.guide.group.parent?.remove(this.guide.group);
    const poseOf = level ? poser(level) : null;
    this.lanes = [];
    this.racks = [];
    if (!level || !poseOf) return;
    for (const o of level.objects ?? []) {
      if (o.id === 'golflane' || o.id === 'golfmill') this.lanes.push(golfLaneShapes(poseOf(o), o.v, o.id === 'golfmill'));
      else if (o.id === 'golfrack') this.racks.push(poseOf(o));
    }
    const host = objects?.group;
    if (this.lanes.length && host) {
      host.add(this.guide.group);
      host.add(this.mesh);
    }
  }

  _live() {
    return this.active && this.lanes.length > 0 && this.walk.active && !this.walk.paused && !this.walk.session?.touch;
  }

  _golfBalls() {
    return (this.level?.objects ?? []).flatMap((o, i) => (o.id === 'golfball' && !o.fixed ? [i] : []));
  }

  _nearRack() {
    const w = this.walk.walker;
    return this.racks.some((r) => Math.hypot(r.x - w.x, r.z - w.z) < PUTT.RACK_REACH && Math.abs(r.y - w.floorY) < 1.5);
  }

  _nearBall() {
    const w = this.walk.walker;
    let best = null;
    for (const i of this._golfBalls()) {
      const p = this.soft.bodyPose(i);
      if (!p || Math.abs(p.y - (w.floorY + 0.12)) > 1.2) continue;
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (d < PUTT.REACH && (!best || d < best.d)) best = { i, p, d };
    }
    return best;
  }

  _laneFor(p) {
    let best = null;
    for (const l of this.lanes) {
      const d = Math.hypot(p.x - l.center[0], p.z - l.center[2]);
      if (d < 4.5 && (!best || d < best.d)) best = { l, d };
    }
    return best?.l ?? null;
  }

  prompt() {
    if (!this.lanes.length) return null;
    const touch = this.walk.session?.touch;
    if (this.active) {
      if (this._nearRack()) return `${touch ? 'Tap Use to' : 'E –'} return the putter`;
      if (this._nearBall()) return touch ? 'Tap Use to putt' : 'Hold left click to putt · R – reset ball · E – stow putter';
      return `${touch ? 'Tap Use to' : 'E –'} stow the putter`;
    }
    if (this._nearRack()) return `${touch ? 'Tap Use to' : 'E –'} take a putter`;
    if (this._nearBall()) return `${touch ? 'Tap Use to' : 'E –'} take a putter and play`;
    return null;
  }

  use() {
    if (!this.lanes.length) return false;
    if (this.active) {
      if (this.walk.session?.touch && this._nearBall()) { this._stroke(0.45); return true; }
      this.active = false;
      this.charge = null;
      this.mesh.visible = false;
      this.guide.group.visible = false;
      if (this.meter) this.meter.wrap.style.display = 'none';
      return true;
    }
    if (this._nearRack() || this._nearBall()) {
      this.active = true;
      this.mesh.visible = true;
      return true;
    }
    return false;
  }

  resetNearBall() {
    if (!this.active) return false;
    const near = this._nearBall();
    if (!near) return false;
    const lane = this._laneFor(near.p);
    if (!lane) return false;
    this.soft.hold(near.i, lane.tee[0], lane.tee[1], lane.tee[2]);
    this.soft.release(near.i, 0, 0, 0);
    this.strokes.set(near.i, 0);
    this.walk.hud.flash(`Hole ${lane.hole.num} — ball reset to tee.`, 1200);
    return true;
  }

  _stroke(hold = this.charge ?? 0) {
    this.charge = null;
    const near = this._nearBall();
    if (!near) return;
    const k = Math.min(1, Math.max(0, hold / PUTT.CHARGE));
    const speed = PUTT.MIN + (PUTT.MAX - PUTT.MIN) * (k ** 1.15);
    const yaw = this.walk.walker.yaw;
    const [vx, vz] = [-Math.sin(yaw) * speed, -Math.cos(yaw) * speed];
    this.soft.hold(near.i, near.p.x, Math.max(near.p.y, 0.105), near.p.z);
    this.soft.release(near.i, vx, 0, vz);
    this.strokes.set(near.i, (this.strokes.get(near.i) ?? 0) + 1);
    this.swing = 0.24;
    if (this.walk.sound) playPutt(this.walk.audio, k);
  }

  _updateAim(near) {
    const { group, mat, dots, tip } = this.guide;
    if (!near) {
      group.visible = false;
      if (this.meter) this.meter.wrap.style.display = 'none';
      return;
    }
    const charging = this.charge != null;
    const k = charging ? Math.min(1, this.charge / PUTT.CHARGE) : 0;
    const len = 0.9 + k * 2.2;
    group.position.set(near.p.x, near.p.y + 0.03, near.p.z);
    group.rotation.y = this.walk.walker.yaw;
    for (let j = 0; j < AIM_DOTS; j++) {
      const f = (j + 1) / (AIM_DOTS + 1);
      dots[j].position.set(0, 0, -len * f);
      const s = 1 - f * 0.25;
      dots[j].scale.set(s, 1, s);
    }
    tip.position.set(0, 0, -len);
    mat.color.set(k > 0.72 ? '#ff6b4a' : k > 0.35 ? '#ffd154' : '#fff6d6');
    group.visible = true;
    if (this.meter) {
      this.meter.wrap.style.display = charging ? 'block' : 'none';
      if (charging) this.meter.fill.style.width = `${Math.round(k * 100)}%`;
    }
  }

  update(dt, camera = null) {
    if (!this.lanes.length || !this.soft.phys || !this.level) return;
    if (!this.teed) {
      const balls = this._golfBalls();
      const items = this.soft.objects?.items;
      // Vent til alle 3D-ballene faktisk er bygget, flytt dem til tee-matten og oppdater 3D-posisjonen med én gang.
      if (items && balls.every((i) => items[i])) {
        this.teed = true;
        for (const i of balls) {
          const p = this.soft.bodyPose(i);
          const lane = p ? this._laneFor(p) : null;
          if (lane) { this.soft.hold(i, lane.tee[0], lane.tee[1], lane.tee[2]); this.soft.release(i, 0, 0, 0); }
        }
        this.soft._apply(true);
      }
    }
    if (this.walk.paused || !this.walk.active) {
      this.charge = null;
      this.mesh.visible = false;
      this._updateAim(null);
      return;
    }
    this.time += dt;
    if (this.charge != null) this.charge = Math.min(PUTT.CHARGE, this.charge + dt);
    if (this.swing > 0) this.swing = Math.max(0, this.swing - dt);

    // Fullfør ventende tee-retur etter kopp-treff (knyttet til update(dt), så nivåbytte aldri lekker).
    for (const [idx, r] of this.respawn) {
      r.left -= dt;
      if (r.left <= 0) {
        this.respawn.delete(idx);
        this.soft.hold(idx, r.lane.tee[0], r.lane.tee[1], r.lane.tee[2]);
        this.soft.release(idx, 0, 0, 0);
      }
    }

    this.mesh.visible = this.active && this.walk.active && !this.walk.paused && !!camera;
    if (this.mesh.visible && camera) {
      const pull = this.charge != null ? Math.min(1, this.charge / PUTT.CHARGE) : 0;
      const follow = this.swing > 0 ? Math.sin((this.swing / 0.24) * Math.PI) : 0;
      _off.set(0.28, -0.32 - pull * 0.04, -0.46 + pull * 0.14 - follow * 0.16).applyQuaternion(camera.quaternion);
      this.mesh.position.copy(camera.position).add(_off);
      this.mesh.parent?.worldToLocal(this.mesh.position);
      _e.set(0.22 - pull * 0.42 + follow * 0.48, -0.18, 0.14);
      _q.setFromEuler(_e);
      this.mesh.quaternion.copy(camera.quaternion).multiply(_q);
    }
    this._updateAim(this.active && this.walk.active && !this.walk.paused ? this._nearBall() : null);

    for (const i of this._golfBalls()) {
      const c = this.cool.get(i) ?? 0;
      if (c > 0) this.cool.set(i, Math.max(0, c - dt));
      const p = this.soft.bodyPose(i);
      if (!p) continue;
      // Naturlig rullemotstand på minigolffilt: bærer farten godt gjennom bankeskudd, men stopper rent under 0,24 m/s.
      if (c === 0 && p.y < 0.35 && !this.respawn.has(i)) this.soft.dampen(i, Math.exp(-0.92 * dt), 0.24);
      // Out of bounds: falt ballen av banen og ned på gulvet utenfor, legges den pent tilbake på tee.
      const own = this._laneFor(p);
      if (c === 0 && !this.respawn.has(i) && own && p.y < 0.085 && (Math.abs(p.x - own.center[0]) > 1.35 || Math.abs(p.z - own.center[2]) > 3.45)) {
        this.cool.set(i, 1.0);
        this.soft.hold(i, own.tee[0], own.tee[1], own.tee[2]);
        this.soft.release(i, 0, 0, 0);
        this.walk.hud.flash(`Hole ${own.hole.num} — out of bounds, back to tee.`, 1500);
        continue;
      }
      for (const lane of this.lanes) {
        if (lane.millGate && c === 0 && Math.hypot(p.x - lane.millGate[0], p.z - lane.millGate[2]) < 0.26) {
          if (Math.abs(Math.sin(this.time * 0.55 * 2)) < 0.24) {
            this.cool.set(i, 0.45);
            const dx = lane.tee[0] - lane.cup[0], dz = lane.tee[2] - lane.cup[2], d = Math.hypot(dx, dz) || 1;
            this.soft.release(i, (dx / d) * 2.2 + (Math.random() - 0.5) * 0.8, 0.12, (dz / d) * 2.2 + (Math.random() - 0.5) * 0.8);
          }
        }
        if (c === 0 && !this.respawn.has(i) && golfBallInCup(p, lane.cup)) {
          this.cool.set(i, 2.4);
          // Senk ballen umiddelbart ned i koppen så den forsvinner med en gang den faller i hullet.
          this.soft.hold(i, lane.cup[0], -0.06, lane.cup[2]);
          const strokes = Math.max(1, this.strokes.get(i) ?? 1);
          const label = parLabel(strokes, lane.hole.par);
          this.done.add(lane.hole.num);
          if (this.walk.sound) playCup(this.walk.audio, strokes <= lane.hole.par - 1 || strokes === 1);
          const progress = this.done.size === this.lanes.length ? ' · Course complete!' : ` (${this.done.size}/${this.lanes.length})`;
          this.walk.hud.flash(`Hole ${lane.hole.num} (${lane.hole.name}) — ${label}${progress}`, 2600);
          this.strokes.set(i, 0);
          this.respawn.set(i, { left: 1.2, lane });
        }
      }
    }
  }

  dispose() {
    globalThis.window?.removeEventListener('mousedown', this._down);
    globalThis.window?.removeEventListener('mouseup', this._up);
    this.mesh.parent?.remove(this.mesh);
    this.guide.group.parent?.remove(this.guide.group);
    this.guide.geos.forEach((g) => g.dispose());
    this.guide.mat.dispose();
    this.meter?.wrap.remove();
  }
}
