// Overvåkningskameraet i Noclip (gen/cctv.js): på noen nivåer – og etter tingen ved sperren på to andre (gen/gate-items.js event feed,
// view3d/noclip-gate.js feeds) – viser TV-ene i rommet deg selv, filmet fra et kamera høyt oppe ved en vegg som sakte dreier etter deg.
// Bildet tegnes i et lite mål med lav bildefrekvens, bare når en TV er nær og i synsfeltet, og settes på skjermene i stedet for sne-støyen
// (world.objects.setFeed, som Night Shift: view3d/shift-monitor.js). Kroppen man går i, synes i bildet (view3d/player-body.js).
import * as THREE from 'three';
import { objectPose } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';
import { CCTV, cctvLevel, cctvMount } from '../gen/cctv.js';

// turn: hvor fort kameraet dreier etter deg (per sekund). fog, exposure: ganget med det man ser selv – et overvåkningskamera ser
// lenger og er lysere stilt (som Night Shift, view3d/shift-monitor.js SHIFT_VIEW); exposure ganges inn i lyset (setBoost).
// gain: kameraet stiller seg selv etter lyset der du står (som et ekte overvåkningskamera) – mot `ref`, mellom 1 og `max` ganger.
export const FEED = { size: [320, 240], fps: 8, turn: 1.6, fov: 70, fog: 0.4, exposure: 1.25, gain: { ref: 0.7, max: 4 } };

const lum = (s) => s[0] * 0.2126 + s[1] * 0.7152 + s[2] * 0.0722 + (s[3] + s[4] + s[5] + s[6]) * 0.5;

const box = new THREE.Box3();
const frustum = new THREE.Frustum();
const m = new THREE.Matrix4();

/** Hopper over CCTV-tegning mens synlige materialer fortsatt kompileres asynkront (hindrer synkron D3D-stans). */
function compiling(renderer, roots) {
  const props = renderer?.properties;
  if (!props) return false;
  let busy = false;
  const walk = (o) => {
    if (busy || !o?.visible) return;
    if (o.material) {
      for (const mat of [o.material].flat()) {
        const p = props.get(mat)?.currentProgram;
        if (p?.isReady && !p.isReady()) { busy = true; return; }
      }
    }
    for (const c of o.children) walk(c);
  };
  for (const r of roots) if (r) walk(r);
  return busy;
}

export class NoclipCctv {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.rt = null;
    this.camera = new THREE.PerspectiveCamera(FEED.fov, FEED.size[0] / FEED.size[1], 0.05, 200);
    this.reset();
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this._off();
    this.mounts = new Map(); // TV (gjenstanden i nivået) → kameraet, regnet ut én gang
    this.aim = null; // der kameraet ser, dreid mykt etter deg
    this.tv = null; // TV-en bildet vises for
    this.t = 0;
  }

  /** Viser TV-ene i området man er i deg nå? */
  _active() {
    const { run, zones } = this.noclip;
    if (!run || !zones.active || !zones.zone?.level || this.v.walk.paused) return false;
    const depth = zones.c + 1;
    return cctvLevel(depth) || this.noclip.things?.gate.feeds.has(depth);
  }

  /** Den nærmeste TV-en innenfor CCTV.NEAR som er i synsfeltet: { o, pose, item }, eller null. */
  _tv(level, world) {
    const w = this.v.walk.walker;
    const cam = this.v.camera;
    frustum.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let best = null;
    for (const item of world.objects.items) {
      const o = item?.userData.object;
      if (o?.id !== 'tv') continue;
      const pose = objectPose(level, o);
      const d = Math.hypot(pose.x - w.x, pose.z - w.z);
      if (d > CCTV.NEAR || (best && d > best.d) || !frustum.intersectsBox(box.setFromObject(item))) continue;
      best = { o, pose, d };
    }
    return best;
  }

  /** Hver ramme: et nytt bilde når det er tid, mens en TV er nær og synes. */
  update(dt) {
    const zone = this.noclip.zones.zone;
    const world = zone?.world;
    if (!this._active() || !world?.objects?.setFeed) return this._off();
    const tv = this._tv(zone.level, world);
    if (!tv) return this._off();
    if (!this.mounts.has(tv.o)) this.mounts.set(tv.o, this._mount(zone.level, tv.pose));
    const mount = this.mounts.get(tv.o);
    const w = this.v.walk.walker;
    const head = new THREE.Vector3(w.x, w.floorY + 1.3, w.z);
    // En ny TV i synsfeltet: kameraet ser allerede på deg (ellers så det dit man sto da det sist var på); så dreier det sakte etter.
    this.aim = this.aim && this.tv === tv.o ? this.aim.lerp(head, Math.min(1, dt * FEED.turn)) : head.clone();
    this.tv = tv.o;
    if ((this.t -= dt) > 0 && this.world === world) return;
    this.t = 1 / FEED.fps;
    this._render(world, mount);
  }

  /** Kameraet: høyt oppe ved en vegg (gen/cctv.js), ellers i TV-en selv – da ser man seg selv rett forfra. */
  _mount(level, pose) {
    const at = cctvMount(level, pose);
    if (at) return new THREE.Vector3(at.x, at.y, at.z);
    const [fx, fz] = FACING[pose.rot & 3];
    return new THREE.Vector3(pose.x + fx * 0.3, pose.y + pose.h + 0.1, pose.z + fz * 0.3);
  }

  _render(world, mount) {
    const v = this.v;
    if (compiling(v.renderer, [world.group, v.body?.group])) return;
    this.rt ??= new THREE.WebGLRenderTarget(...FEED.size, { type: THREE.HalfFloatType });
    world.objects.setFeed(null); // TV-en kan ikke vise bildet den selv tegnes inn i
    this.camera.position.copy(mount);
    this.camera.lookAt(this.aim);
    this.camera.updateMatrixWorld();
    const density = v.scene.fog?.density;
    if (v.scene.fog) v.scene.fog.density = density * FEED.fog;
    // Lysstyrken: tonemappingen (og eksponeringen) gjelder bare bildet på skjermen, ikke et mål – så lyset forsterkes i verdenen
    // (setBoost, som oversikten; over 1 kommer fyll-lyset med, som nattsyn i et mørkt rom) og settes tilbake etterpå.
    const w = v.walk.walker;
    const here = world.field ? lum(world.field.sample(Math.round(w.x * 2) / 2, w.floorY + 1.2, Math.round(w.z * 2) / 2, 0, 1, 0)) : FEED.gain.ref;
    const gain = Math.min(FEED.gain.max, Math.max(1, FEED.gain.ref / Math.max(0.01, here))) * FEED.exposure;
    world.setBoost(gain);
    // Skjul nabosoner under CCTV-tegning: ellers tegnes et nabonivå midt i asynkron kompilering og tvinger D3D-stans!
    const z = this.noclip.zones;
    const hidden = [];
    if (z?.active) {
      for (const [i, zone] of z.list.entries()) {
        if (i !== z.c && zone?.world?.group?.visible) {
          zone.world.group.visible = false;
          hidden.push(zone.world.group);
        }
      }
    }
    try {
      v.renderer.setRenderTarget(this.rt);
      v.body.showFor(() => v.renderer.render(v.scene, this.camera)); // kameraet ser deg
      v.renderer.setRenderTarget(null);
    } finally {
      for (const g of hidden) g.visible = true;
      world.setBoost(1); // i gåmodus er den alltid 1 (view3d/look.js)
      if (v.scene.fog) v.scene.fog.density = density;
    }
    world.objects.setFeed(this.rt.texture);
    this.world = world;
  }

  /** Sne-støyen igjen på skjermene. */
  _off() {
    if (this.world) this.world.objects?.setFeed?.(null);
    this.world = null;
  }

  dispose() {
    this._off();
    this.rt?.dispose();
    this.rt = null;
  }
}
