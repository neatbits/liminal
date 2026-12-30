// Direkte 3D-musestyring av atmosfærekonsollen på nivå 12 (uten popup):
// Trykk E ved konsollen → kameraet glir på plass rett foran kontrollpanelet med utsikt over enga og byen,
// musepekeren vises, og du drar de 3 fysiske 3D-sliderne (eller klikker RESET) direkte på bordet!
import * as THREE from 'three';
import { switchClick } from '../audio/handling.js';
import { t } from '../core/i18n.js';

const ENV_DEFAULT = Object.freeze({ time: 0, fog: 35, warmth: 0 });
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const localPt = new THREE.Vector3();
const worldPos = new THREE.Vector3();
const fwd = new THREE.Vector3();
const dragPlane = new THREE.Plane();
const planeNormal = new THREE.Vector3();
const planeOrigin = new THREE.Vector3();
const planeHit = new THREE.Vector3();

/** Oversetter 0–100 tidsslider til himmel-/lysinnstilling i world.setTime og kort digital etikett. */
export function applyEnvTime(world, val) {
  const v = Math.max(0, Math.min(100, Number(val) || 0));
  if (!world?.setTime) return 'DAY';
  if (v <= 5) { world.setTime('day', 0); return 'DAY'; }
  if (v <= 33) { world.setTime('golden', (v - 5) / 28); return v < 15 ? 'LATE DAY' : 'GOLDEN'; }
  if (v <= 62) { world.setTime('dusk', (v - 33) / 29); return 'DUSK'; }
  if (v <= 84) { world.setTime('night', (v - 62) / 22); return 'NIGHT'; }
  world.setTime('overcast', (v - 84) / 16);
  return 'OVERCAST';
}

function labelsFor(st, timeLbl) {
  return [timeLbl, `${Math.round(st.fog)}%`, `${st.warmth > 0 ? '+' : ''}${Math.round(st.warmth)}%`];
}

export class EnvConsolePlay {
  constructor(viewer) {
    this.v = viewer;
    this.state = { ...ENV_DEFAULT };
    this.session = null; // { item, world, rig, drag, lastNotch, prevCam }
    this._onMove = (e) => this._handleMove(e);
    this._onDown = (e) => this._handleDown(e);
    this._onUp = () => this._handleUp();
    this._onKey = (e) => this._handleKey(e);
  }

  get active() {
    return this.session !== null;
  }

  /** Åpner direkte 3D-styring foran konsollen (ingen popup). */
  enter(item, world) {
    const rig = item?.userData?.envRig;
    if (!rig || this.session) return false;
    const v = this.v;
    const dom = v.renderer.domElement;
    // Plasser kameraet rett foran konsollen så både panelet nederst og enga/byen over synes klart.
    item.updateWorldMatrix(true, false);
    item.getWorldPosition(worldPos);
    fwd.set(0, 0, 1).applyQuaternion(item.quaternion).normalize();
    const camPos = worldPos.clone().addScaledVector(fwd, 0.96).add(new THREE.Vector3(0, 1.56, 0));
    const lookTarget = worldPos.clone().addScaledVector(fwd, -1.6).add(new THREE.Vector3(0, 1.02, 0));
    const wk = v.walk.walker;
    wk.x = camPos.x;
    wk.z = camPos.z;
    const dx = lookTarget.x - camPos.x, dz = lookTarget.z - camPos.z, dy = lookTarget.y - camPos.y;
    wk.yaw = Math.atan2(-dx, -dz);
    wk.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    wk.applyToCamera(v.camera);

    this.session = { item, world, rig, drag: -1, lastNotch: -1 };
    if (v.walk.sound && v.audio?.ctx) switchClick(v.audio, true);
    v.walk.session?.beginModal?.();
    v.hud.setPrompt(t('Drag sliders on the console · R – reset · E / Esc – step back'));
    dom.addEventListener('pointermove', this._onMove);
    dom.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('keydown', this._onKey, true);
    return true;
  }

  /** Avslutter 3D-styringen og gir gåkontrollen tilbake (beholder nivåets justerte atmosfære). */
  exit() {
    if (!this.session) return;
    const dom = this.v.renderer.domElement;
    this.session.rig.setHover(-1);
    this.session = null;
    dom.style.cursor = '';
    dom.removeEventListener('pointermove', this._onMove);
    dom.removeEventListener('pointerdown', this._onDown);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('keydown', this._onKey, true);
    this.v.hud.setPrompt(null);
    this.v.walk.session?.endModal?.();
  }

  _hitLocal(e, infinite = false) {
    const s = this.session;
    if (!s) return null;
    const dom = this.v.renderer.domElement;
    const r = dom.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, this.v.camera);
    if (infinite) {
      s.rig.planeMesh.updateWorldMatrix(true, false);
      planeOrigin.set(0, 0, 0).applyMatrix4(s.rig.planeMesh.matrixWorld);
      planeNormal.set(0, 0, 1).transformDirection(s.rig.planeMesh.matrixWorld);
      dragPlane.setFromNormalAndCoplanarPoint(planeNormal, planeOrigin);
      if (!raycaster.ray.intersectPlane(dragPlane, planeHit)) return null;
      localPt.copy(planeHit);
      s.rig.rig.worldToLocal(localPt);
      return localPt;
    }
    const hits = raycaster.intersectObject(s.rig.planeMesh, false);
    if (!hits.length) return null;
    localPt.copy(hits[0].point);
    s.rig.rig.worldToLocal(localPt);
    return localPt;
  }

  _targetAt(p) {
    if (!p) return -1;
    // RESET-knapp oppe til venstre på frontplaten
    if (p.x >= -0.41 && p.x <= -0.23 && p.z >= -0.2 && p.z <= -0.115) return 3;
    const [z0, z1] = this.session.rig.trackZ;
    if (p.z < z1 - 0.05 || p.z > z0 + 0.05) return -1;
    let best = -1, bestD = 0.11;
    this.session.rig.knobXs.forEach((kx, i) => {
      const d = Math.abs(p.x - kx);
      if (d < bestD) [best, bestD] = [i, d];
    });
    return best;
  }

  _applySlider(idx, norm) {
    const s = this.session;
    if (!s) return;
    const n = Math.max(0, Math.min(1, norm));
    if (idx === 0) this.state.time = Math.round(n * 100);
    else if (idx === 1) this.state.fog = Math.round(n * 100);
    else if (idx === 2) this.state.warmth = Math.round((n * 2 - 1) * 100);
    const notch = Math.round(n * 12);
    if (notch !== s.lastNotch) {
      s.lastNotch = notch;
      if (this.v.walk.sound && this.v.audio?.ctx) switchClick(this.v.audio, false);
    }
    const timeLbl = applyEnvTime(s.world, this.state.time);
    const fogMul = 0.15 + (this.state.fog / 100) * 2.55;
    const temp = (this.state.warmth / 100) * 0.22;
    this.v.lookEase.setSceneOverride({ fog: fogMul, temp });
    s.rig.setSliders(this.state.time / 100, this.state.fog / 100, (this.state.warmth + 100) / 200, labelsFor(this.state, timeLbl));
  }

  _reset() {
    const s = this.session;
    if (!s) return;
    this.state = { ...ENV_DEFAULT };
    const timeLbl = applyEnvTime(s.world, 0);
    this.v.lookEase.setSceneOverride(null);
    s.rig.setSliders(0, ENV_DEFAULT.fog / 100, 0.5, labelsFor(this.state, timeLbl));
    if (this.v.walk.sound && this.v.audio?.ctx) switchClick(this.v.audio, true);
  }

  _normFromZ(z) {
    const [z0, z1] = this.session.rig.trackZ;
    return Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
  }

  _handleDown(e) {
    if (!this.session || e.button !== 0) return;
    const p = this._hitLocal(e);
    const hit = this._targetAt(p);
    if (hit === 3) { e.stopPropagation(); this._reset(); return; }
    if (hit >= 0) {
      e.stopPropagation();
      this.session.drag = hit;
      this.session.lastNotch = -1;
      this.session.rig.setHover(hit);
      this.v.renderer.domElement.style.cursor = 'grabbing';
      this._applySlider(hit, this._normFromZ(p.z));
    }
  }

  _handleMove(e) {
    const s = this.session;
    if (!s) return;
    if (s.drag >= 0) {
      const p = this._hitLocal(e, true);
      if (p) this._applySlider(s.drag, this._normFromZ(p.z));
      return;
    }
    const p = this._hitLocal(e, false);
    const hit = this._targetAt(p);
    s.rig.setHover(hit);
    this.v.renderer.domElement.style.cursor = hit === 3 ? 'pointer' : hit >= 0 ? 'grab' : '';
  }

  _handleUp() {
    if (!this.session || this.session.drag < 0) return;
    this.session.drag = -1;
    this.v.renderer.domElement.style.cursor = 'grab';
  }

  _handleKey(e) {
    if (!this.session) return;
    if (e.code === 'Escape' || e.code === 'KeyE') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.exit();
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      e.stopImmediatePropagation();
      this._reset();
    }
  }
}
