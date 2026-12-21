// Sone-refleksjonsprobe med boksprojeksjon (grafikkplanens fase 6, Lagarde 2012):
// fanger én 128 px kubetekstur med mipmaps per rom/sone (0 kostnad per bilde etter fangst) og gir
// parallaksekorrigerte speilinger på blanke fliser (world/gloss.js) og metall/rekkverk (world/shine.js).
import * as THREE from 'three';

/** 1×1 svart dummy-kubetekstur så WebGL2 aldri klager på ubundet samplerCube før første fangst. */
function dummyCube() {
  const c = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  c.needsUpdate = true;
  const cube = new THREE.CubeTexture([c.image, c.image, c.image, c.image, c.image, c.image]);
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
    this._lastCenter = new THREE.Vector3(Infinity, Infinity, Infinity);
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) ZONE_ENV.uEnvOn.value = 0;
    else this.dirty = true;
  }

  invalidate() {
    this.dirty = true;
  }

  /**
   * Fanger sone-kuben én gang når sonen er ny eller spilleren har beveget seg langt (f.eks. ny Noclip-sone).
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
    if (!this.dirty && this._lastCenter.distanceToSquared(new THREE.Vector3(cx, cy, cz)) < 144) return;

    this._lastCenter.set(cx, cy, cz);
    this.dirty = false;
    const prevVis = hide.map((o) => (o ? o.visible : false));
    for (const o of hide) if (o) o.visible = false;
    ZONE_ENV.uEnvOn.value = 0; // ingen tilbakekobling mens vi fanger selve kuben
    this.camera.position.set(cx, cy, cz);
    this.camera.update(renderer, scene);
    for (let i = 0; i < hide.length; i++) if (hide[i]) hide[i].visible = prevVis[i];

    ZONE_ENV.uEnvCube.value = this.target.texture;
    ZONE_ENV.uEnvPos.value.set(cx, cy, cz);
    ZONE_ENV.uEnvMin.value.set(bounds.x0, y0, bounds.z0);
    ZONE_ENV.uEnvMax.value.set(bounds.x1, y1, bounds.z1);
    ZONE_ENV.uEnvOn.value = 1;
  }

  dispose() {
    ZONE_ENV.uEnvOn.value = 0;
    this.target.dispose();
  }
}
