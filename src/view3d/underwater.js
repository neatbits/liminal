// Undervannsstemning i gåmodus: blågrønn undervannståke, gjennomsiktig vannflate nedenfra, HUD-slør og dempet lyd.
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';
import { inWater } from '../core/corners.js';

const UNDER_BASE = new THREE.Color('#0d4a54');
const GLOW_TMP = new THREE.Color();
const UNDER_FOG_DENSITY = 0.11;

export class UnderwaterFX {
  constructor(viewer) {
    this.v = viewer;
    this.amount = 0; // 0 = over vann, 1 = helt under vann
    this._lastSub = false;
    this._savedDensity = null;
  }

  update(dt) {
    const v = this.v;
    const w = v.walk.walker;
    const walking = v.mode === 'walk' && v.level;
    const sub = Boolean(walking && v.camera.position.y - (v.walk.base ?? 0) < WATER_SURFACE && inWater(v.level, w.x, w.z));
    if (sub && this._savedDensity === null) this._savedDensity = v.scene.fog.density;
    this.amount += ((sub ? 1 : 0) - this.amount) * Math.min(1, dt * 14);
    if (this.amount < 0.005) this.amount = 0;
    if (this.amount > 0.995) this.amount = 1;

    if (sub !== this._lastSub) {
      this._lastSub = sub;
      v.world?.water?.setUnderwater?.(sub);
      v.audio.setUnderwater?.(sub);
      v.hud.root.classList.toggle('underwater', sub);
    }
    if (!sub && this.amount === 0 && this._savedDensity !== null) {
      v.scene.fog.density = this._savedDensity;
      this._savedDensity = null;
    }
    return this.amount > 0;
  }

  /** Kalles etter FogLight.apply() for å blande inn undervannståken når kameraet er under vann. */
  applyFog() {
    if (this.v.mode !== 'walk' && (this._lastSub || this.amount > 0)) this.update(1);
    if (this.amount <= 0) {
      if (this._savedDensity !== null) {
        this.v.scene.fog.density = this._savedDensity;
        this._savedDensity = null;
      }
      return;
    }
    const { scene, level } = this.v;
    const col = UNDER_BASE.clone();
    if (level?.poolGlow) col.lerp(GLOW_TMP.set(level.poolGlow), 0.28);
    scene.fog.color.lerp(col, this.amount);
    scene.background.copy(scene.fog.color);
    const baseD = this._savedDensity ?? scene.fog.density;
    scene.fog.density = baseD + (UNDER_FOG_DENSITY - baseD) * this.amount;
  }
}
