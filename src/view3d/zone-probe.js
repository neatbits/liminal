// Sone-refleksjonsprobe med boksprojeksjon (grafikkplanens fase 6, Lagarde 2012):
// fanger én 128 px kubetekstur med mipmaps per rom/sone (0 kostnad per bilde etter fangst) og gir
// parallaksekorrigerte speilinger på blanke fliser (world/gloss.js) og metall/rekkverk (world/shine.js).
import * as THREE from 'three';

/** 1×1 svart dummy-kubetekstur så WebGL2 aldri klager på ubundet samplerCube før første fangst. */
function dummyCube() {
  const c = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  c.needsUpdate = true;
  // Sidene som DataTexture (ikke c.image): da leser three.js pikslene derfra – et rått bildeobjekt ga TypeError ved opplastingen.
  const cube = new THREE.CubeTexture([c, c, c, c, c, c]);
  cube.needsUpdate = true;
  return cube;
}

/** Delte uniformer for boksprojisert sone-refleksjon (spres i world/materials.js createSharedUniforms). */
export const ZONE_ENV = {
  uEnvCube: { value: dummyCube() },
  uEnvOn: { value: 0 },
  uEnvPos: { value: new THREE.Vector3() },
  uEnvMin: { value: new THREE.Vector3(-20, 0, -20) },
  uEnvMax: { value: new THREE.Vector3(20, 8, 20) },
};

/** GLSL-hjelper (Lagarde 2012): krysser speilstrålen mot sonens boks og slår opp i sone-kuben. */
export const ZONE_ENV_PARS = /* glsl */ `
uniform samplerCube uEnvCube;
uniform float uEnvOn;
uniform vec3 uEnvPos, uEnvMin, uEnvMax;
vec3 sampleZoneEnv(vec3 wp, vec3 R) {
  vec3 safeR = R + vec3(lessThan(abs(R), vec3(1e-5))) * 1e-5;
  vec3 invR = 1.0 / safeR;
  vec3 tMax = (uEnvMax - wp) * invR;
  vec3 tMin = (uEnvMin - wp) * invR;
  vec3 tFar = max(tMax, tMin);
  float dist = min(min(tFar.x, tFar.y), tFar.z);
  vec3 dir = normalize(wp + R * max(dist, 0.05) - uEnvPos);
  return textureCube(uEnvCube, dir).rgb;
}`;

const TMP_POS = new THREE.Vector3();

/** Er noen synlige materialer i scenen midt i asynkron shader-kompilering? Da utsettes proben så den ikke tvinger synkron venting. */
function shadersPending(renderer, scene, hidden) {
  const props = renderer.properties;
  if (!props) return false;
  const skip = new Set(hidden.filter(Boolean));
  let pending = false;
  const walk = (o) => {
    if (pending || !o.visible || skip.has(o)) return;
    if (o.material) {
      for (const m of [o.material].flat()) {
        const p = props.get(m)?.currentProgram;
        if (p?.isReady && !p.isReady()) { pending = true; return; }
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(scene);
  return pending;
}

export class ZoneProbe {
  constructor() {
    this.target = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.HalfFloatType,
    });
    this.camera = new THREE.CubeCamera(0.2, 120, this.target);
    this.enabled = false;
    this.dirty = true;
    this._face = -1; // 0..5 under pågående tidsdelt fangst (1 side per ramme)
    this._wait = 0; // hopp over selve overgangsrammen før fangst starter
    this._pending = null;
    this._lastCenter = new THREE.Vector3(Infinity, Infinity, Infinity);
  }

  setEnabled(on) {
    const next = !!on;
    if (next === this.enabled) return;
    this.enabled = next;
    if (!this.enabled) {
      this._face = -1;
      ZONE_ENV.uEnvOn.value = 0;
    } else this.dirty = true;
  }

  invalidate() {
    this.dirty = true;
    this._face = -1;
    this._wait = 2;
  }

  /**
   * Fanger sone-kuben fordelt over 6 rammer (1 kube-side per ramme) så nivåoverganger i Noclip
   * aldri hakker av 6 fulle scene-tegninger på én gang.
   * @param bounds { x0, z0, x1, z1, y0?, y1? } i verdenskoordinater
   * @param hide valgfrie objekter som skjules under fangsten (f.eks. spillerkroppen)
   */
  capture(renderer, scene, bounds, hide = []) {
    if (!this.enabled || !bounds) {
      ZONE_ENV.uEnvOn.value = 0;
      return;
    }
    const cx = (bounds.x0 + bounds.x1) * 0.5;
    const cz = (bounds.z0 + bounds.z1) * 0.5;
    const y0 = bounds.y0 ?? 0;
    const y1 = bounds.y1 ?? y0 + 6;
    const cy = Math.min(y0 + 1.65, (y0 + y1) * 0.5);
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) return;

    if (this._face < 0) {
      if (!this.dirty && this._lastCenter.distanceToSquared(TMP_POS.set(cx, cy, cz)) < 144) return;
      if (this._wait > 0) { this._wait--; return; }
      if (shadersPending(renderer, scene, hide)) return;
      this._lastCenter.set(cx, cy, cz);
      this.dirty = false;
      this._face = 0;
      this._pending = { cx, cy, cz, x0: bounds.x0, y0, z0: bounds.z0, x1: bounds.x1, y1, z1: bounds.z1 };
      this.camera.position.set(cx, cy, cz);
      if (this.camera.coordinateSystem !== renderer.coordinateSystem) {
        this.camera.coordinateSystem = renderer.coordinateSystem;
        this.camera.updateCoordinateSystem();
      }
      this.camera.updateMatrixWorld();
    }

    const face = this._face;
    const prevVis = hide.map((o) => (o ? o.visible : false));
    for (const o of hide) if (o) o.visible = false;
    const prevEnv = ZONE_ENV.uEnvOn.value;
    ZONE_ENV.uEnvOn.value = 0;
    const prevRT = renderer.getRenderTarget();
    const prevFace = renderer.getActiveCubeFace();
    const prevMip = renderer.getActiveMipmapLevel();
    const prevXr = renderer.xr.enabled;
    renderer.xr.enabled = false;
    this.target.texture.generateMipmaps = face === 5;
    try {
      renderer.setRenderTarget(this.target, face, 0);
      renderer.render(scene, this.camera.children[face]);
    } finally {
      renderer.setRenderTarget(prevRT, prevFace, prevMip);
      renderer.xr.enabled = prevXr;
      for (let i = 0; i < hide.length; i++) if (hide[i]) hide[i].visible = prevVis[i];
    }

    this._face = face + 1;
    if (this._face < 6) {
      ZONE_ENV.uEnvOn.value = prevEnv;
      return;
    }
    this._face = -1;
    const b = this._pending;
    ZONE_ENV.uEnvCube.value = this.target.texture;
    ZONE_ENV.uEnvPos.value.set(b.cx, b.cy, b.cz);
    ZONE_ENV.uEnvMin.value.set(b.x0, b.y0, b.z0);
    ZONE_ENV.uEnvMax.value.set(b.x1, b.y1, b.z1);
    ZONE_ENV.uEnvOn.value = 1;
  }

  dispose() {
    ZONE_ENV.uEnvOn.value = 0;
    this.target.dispose();
  }
}
