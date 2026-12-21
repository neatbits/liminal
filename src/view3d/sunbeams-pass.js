// Volumetriske solstråler (grafikkplanens fase 4) i kvart oppløsning som et valgfritt pass i view3d/postfx.js.
// Prosjiserer solretningen til skjermrom, beregner foroverspredning (cos^6) og leverer tBeams til film-shader.js.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SUNBEAMS_VERT, SUNBEAMS_FRAG } from './sunbeams-shader.js';

const sunWorld = new THREE.Vector3();
const sunProj = new THREE.Vector3();
const camFwd = new THREE.Vector3();

export class SunbeamsPass extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.needsSwap = false;
    this.sunDir = null; // THREE.Vector3 enhetsvektor mot solen, eller null (innendørs / natt)
    this.strength = 0;
    this.frame = 0;
    this.target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false,
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    });
    this.material = new THREE.ShaderMaterial({
      vertexShader: SUNBEAMS_VERT, fragmentShader: SUNBEAMS_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tDepth: { value: null },
        uSunUv: { value: new THREE.Vector2(0.5, 0.5) },
        uQuarter: { value: new THREE.Vector2(1, 1) },
        uNear: { value: 0.05 }, uFar: { value: 500 },
        uSunStr: { value: 0 }, uFrame: { value: 0 },
      },
    });
    this.quad = new FullScreenQuad(this.material);
  }

  get texture() { return this.target.texture; }

  /** Setter solretning (enhetsvektor mot solen) og styrke (0 = av/innendørs). */
  setSun(dir, strength = 0) {
    this.sunDir = dir;
    this.strength = strength;
  }

  setSize(width, height) {
    const w = Math.max(1, Math.ceil(width / 4)), h = Math.max(1, Math.ceil(height / 4));
    this.target.setSize(w, h);
    this.material.uniforms.uQuarter.value.set(w, h);
  }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    const cam = this.camera;
    u.tDepth.value = readBuffer.depthTexture;
    u.uNear.value = cam.near;
    u.uFar.value = cam.far;
    u.uFrame.value = this.frame = (this.frame + 1) % 64;

    let str = 0;
    if (this.sunDir && this.strength > 0.001) {
      cam.getWorldDirection(camFwd);
      const facing = camFwd.dot(this.sunDir);
      if (facing > 0.08) {
        sunWorld.copy(cam.position).addScaledVector(this.sunDir, 200);
        sunProj.copy(sunWorld).project(cam);
        u.uSunUv.value.set(sunProj.x * 0.5 + 0.5, sunProj.y * 0.5 + 0.5);
        // Foroverspredning mot solen (grunnverdi + cos^6), mykt tonet ut når man ser bort.
        const fwd = 0.12 + 0.88 * Math.pow(Math.max(0, facing), 6);
        str = this.strength * fwd * Math.min(1, (facing - 0.08) * 3.5);
      }
    }
    u.uSunStr.value = str;

    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(this.target);
    this.quad.render(renderer);
    renderer.setRenderTarget(before);
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
    this.quad.dispose();
  }
}
