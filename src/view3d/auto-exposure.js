// Kamera-/øye-tilpasning (Auto-Exposure): måler lyset langs blikkretningen i lysfeltet (world.field,
// uten GPU-readback eller stans) og tilpasser eksponeringen mykt over ~0,6–0,9 sekunder – raskere
// ned når man trer ut i skarpt dagslys, saktere opp når øynene venner seg til en mørk gang.
import * as THREE from 'three';

const MIN_GAIN = 0.74;
const MAX_GAIN = 1.36;
const TARGET_LUM = 0.42; // referanselysstyrke i lineært rom (gir gain ≈ 1.0 i et normalt opplyst rom)
const TAU_DARK = 0.9;    // s: øyet venner seg til mørke (sakte)
const TAU_BRIGHT = 0.5;  // s: blenderen trekker seg sammen i sterkt lys (raskere)

const fwd = new THREE.Vector3();

/** Ren regning: fra målt lineær lysstyrke til ønsket eksponeringsfaktor [MIN_GAIN, MAX_GAIN]. */
export function exposureScaleForLuminance(lum) {
  const safe = Math.max(0.06, Math.min(3.5, Number.isFinite(lum) ? lum : TARGET_LUM));
  const raw = Math.pow(TARGET_LUM / safe, 0.32);
  return Math.max(MIN_GAIN, Math.min(MAX_GAIN, raw));
}

export class AutoExposure {
  constructor() {
    this.enabled = false;
    this.gain = 1;
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) this.gain = 1;
  }

  reset() {
    this.gain = 1;
  }

  /**
   * Oppdaterer eksponeringsfaktoren fra lysfeltet langs blikket.
   * @returns {number} gjeldende multiplikator (1 når av)
   */
  update(dt, camera, world, walking) {
    if (!this.enabled || !walking || !world?.field || dt <= 0) {
      if (!this.enabled || !walking) this.gain = 1;
      return this.gain;
    }
    const field = world.field;
    const off = world.group?.position;
    const ox = off?.x ?? 0, oy = off?.y ?? 0, oz = off?.z ?? 0;
    camera.getWorldDirection(fwd);
    const px = camera.position.x - ox;
    const py = camera.position.y - oy;
    const pz = camera.position.z - oz;
    const sky = world.skyLight;
    const skyScale = sky ? 0.2126 * sky[0] + 0.7152 * sky[1] + 0.0722 * sky[2] : 1;

    // 3 prøver langs blikket (her, 3 m fram, 7 m fram) for stabil respons uten hopping ved vegger.
    let lumSum = 0;
    const dists = [0, 3.0, 7.0];
    const weights = [0.45, 0.35, 0.2];
    for (let i = 0; i < 3; i++) {
      const d = dists[i];
      const s = field.sample(px + fwd.x * d, py + fwd.y * d, pz + fwd.z * d, -fwd.x, -fwd.y, -fwd.z);
      const flick = (s[3] + s[4] + s[5] + s[6]) * 0.5;
      const r = (s[0] + flick * field.color[0]) * skyScale;
      const g = (s[1] + flick * field.color[1]) * skyScale;
      const b = (s[2] + flick * field.color[2]) * skyScale;
      lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b) * weights[i];
    }
    const target = exposureScaleForLuminance(lumSum);
    const tau = target < this.gain ? TAU_BRIGHT : TAU_DARK;
    this.gain += (target - this.gain) * (1 - Math.exp(-dt / tau));
    return this.gain;
  }
}
