// Romlig 3D-lyd (HRTF) med bakhode-demping og lydbank med unike varianter (takes).
// HRTF alene gjør det ofte vanskelig å skille lyder rett foran fra rett bak; en jevn
// lavpass-demping bak hodet (~16.5 kHz foran ned til ~2.8 kHz rett bak) gir tydelig retning.

const FRONT_HZ = 16500;
const REAR_HZ = 2800;

/**
 * Beregner lavpass-frekvens (Hz) for bakhode-demping basert på vinkelen til lydkilden.
 * @param dx,dy,dz vektor fra lytteren til lydkilden
 * @param yaw lytterens blikkretning i radianer (frem = -sin(yaw), -cos(yaw))
 */
export function rearCutoff(dx, dy, dz, yaw) {
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-4) return FRONT_HZ;
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const c = Math.max(-1, Math.min(1, (dx * fx + dz * fz) / len));
  return REAR_HZ * (FRONT_HZ / REAR_HZ) ** ((1 + c) * 0.5);
}

/** Oppdaterer WebAudio AudioListener fra gåmodus-lytteren ({ x, y, z, yaw }). */
export function syncListener(ctx, l) {
  const lst = ctx?.listener;
  if (!lst || !l) return;
  const fx = -Math.sin(l.yaw || 0);
  const fz = -Math.cos(l.yaw || 0);
  const y = l.y ?? 1.6;
  const now = ctx.currentTime;
  if (lst.positionX) {
    lst.positionX.setValueAtTime(l.x, now);
    lst.positionY.setValueAtTime(y, now);
    lst.positionZ.setValueAtTime(l.z, now);
    lst.forwardX?.setValueAtTime(fx, now);
    lst.forwardY?.setValueAtTime(0, now);
    lst.forwardZ?.setValueAtTime(fz, now);
    lst.upX?.setValueAtTime(0, now);
    lst.upY?.setValueAtTime(1, now);
    lst.upZ?.setValueAtTime(0, now);
  } else {
    lst.setPosition?.(l.x, y, l.z);
    lst.setOrientation?.(fx, 0, fz, 0, 1, 0);
  }
}

/** Oppretter en HRTF PannerNode ved (x, y, z), eller null i miljøer uten createPanner. */
export function createSpatialPanner(ctx, x, y, z, { refDistance = 1.6, rolloff = 1, maxDistance = 65 } = {}) {
  if (!ctx?.createPanner) return null;
  const p = ctx.createPanner();
  p.panningModel = 'HRTF';
  p.distanceModel = 'inverse';
  p.refDistance = refDistance;
  p.rolloffFactor = rolloff;
  p.maxDistance = maxDistance;
  if (p.positionX) {
    p.positionX.value = x;
    p.positionY.value = y;
    p.positionZ.value = z;
  } else {
    p.setPosition?.(x, y, z);
  }
  return p;
}

/**
 * Lydbank som bygger inntil `max` unike varianter (takes) ved behov, og velger tilfeldig
 * uten å gjenta noen av de to siste variantene på rad.
 */
export class TakeBank {
  constructor(make, max = 6, rand = Math.random) {
    this.make = make;
    this.max = Math.max(1, max);
    this.rand = rand;
    this.takes = [];
    this.last = [-1, -1];
  }

  next() {
    if (this.takes.length < this.max) {
      const idx = this.takes.length;
      this.takes.push(this.make(idx));
      this.last = [idx, this.last[0]];
      return this.takes[idx];
    }
    let idx;
    let tries = 0;
    do {
      idx = Math.floor(this.rand() * this.takes.length);
      tries++;
    } while (this.takes.length > 2 && this.last.includes(idx) && tries < 12);
    this.last = [idx, this.last[0]];
    return this.takes[idx];
  }
}
