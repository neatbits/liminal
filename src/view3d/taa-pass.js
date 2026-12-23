// Tidsbasert kantutjevning (Smoothing: TAA, grafikkplanens fase 5) som et pass i view3d/postfx.js, rett etter scenen og
// kontaktskyggen og før bloom og tonekurve, så historikken holdes i lineær HDR. postfx forskyver kameraets projeksjon
// (begin) før scenen tegnes og setter den tilbake etterpå (end), så alt i bildet – scenen, speilingen i vannet, dybden –
// har samme forskyvning. Skyggeleggeren: view3d/taa-shader.js; rytmen og når historikken kastes: core/taa.js.
// Resultatet skrives i historikken og kopieres tilbake i scenebufferet, så passene etter ser det som før.
// Står alt stille lenge nok (pause, samme simuleringstid), fryses bildet: historikken vises som den er, uten forskyvning,
// så et bilde på pause er helt likt fra bilde til bilde.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { TAA, jitterAt, needsReset } from '../core/taa.js';
import { TAA_VERT, TAA_FRAG, COPY_FRAG } from './taa-shader.js';

const historyTarget = () => new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
});

export class TemporalPass extends Pass {
  constructor() {
    super();
    this.needsSwap = false;
    this.history = [historyTarget(), historyTarget()];
    this.cur = 0;
    this.frame = 0;
    this.settled = 0;
    this.frozen = false;
    this.reset = true;
    this.last = null;
    this.lastTime = null;
    this.lastWorld = new THREE.Matrix4();
    this.proj = new THREE.Matrix4();
    this.projInv = new THREE.Matrix4();
    this.prevVP = new THREE.Matrix4();
    this.camera = null;
    this.size = new THREE.Vector2(1, 1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: TAA_VERT, fragmentShader: TAA_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tCurrent: { value: null }, tHistory: { value: null }, tDepth: { value: null },
        uCurInv: { value: new THREE.Matrix4() }, uPrevVP: { value: this.prevVP },
        uRes: { value: this.size }, uAlpha: { value: TAA.ALPHA }, uReset: { value: 1 },
      },
    });
    this.copy = new THREE.ShaderMaterial({
      vertexShader: TAA_VERT, fragmentShader: COPY_FRAG, depthTest: false, depthWrite: false,
      uniforms: { tSource: { value: null }, uRes: { value: this.size } },
    });
    this.quad = new FullScreenQuad(null);
  }

  /** Kast historikken (nytt nivå, grafikkvalg): neste bilde begynner på nytt. */
  invalidate() { this.last = null; }

  setSize(width, height) {
    this.size.set(width, height);
    for (const t of this.history) t.setSize(width, height);
  }

  /** Før scenen: forskyv projeksjonen (eller frys bildet om alt har stått stille lenge). */
  begin(camera, time) {
    this.camera = camera;
    camera.updateMatrixWorld();
    const e = camera.matrixWorld.elements;
    const state = { x: e[12], y: e[13], z: e[14], w: this.size.x, h: this.size.y };
    this.reset = needsReset(this.last, state);
    const still = !this.reset && time === this.lastTime && camera.matrixWorld.equals(this.lastWorld)
      && camera.projectionMatrix.equals(this.proj);
    this.settled = still ? this.settled + 1 : 0;
    this.frozen = this.settled >= TAA.SETTLE;
    this.last = state;
    this.lastTime = time;
    this.lastWorld.copy(camera.matrixWorld);
    this.proj.copy(camera.projectionMatrix);
    this.projInv.copy(camera.projectionMatrixInverse);
    if (this.frozen) return;
    const [jx, jy] = jitterAt(this.frame++);
    camera.projectionMatrix.elements[8] += (2 * jx) / this.size.x;
    camera.projectionMatrix.elements[9] += (2 * jy) / this.size.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  /** Etter bildet: projeksjonen tilbake, og dette bildets kamera blir «forrige» til neste gang. */
  end(camera) {
    camera.projectionMatrix.copy(this.proj);
    camera.projectionMatrixInverse.copy(this.projInv);
    if (!this.frozen) this.prevVP.multiplyMatrices(this.proj, camera.matrixWorldInverse);
  }

  render(renderer, writeBuffer, readBuffer) {
    if (!this.frozen) {
      const u = this.material.uniforms;
      const next = 1 - this.cur;
      u.tCurrent.value = readBuffer.texture;
      u.tDepth.value = readBuffer.depthTexture;
      u.tHistory.value = this.history[this.cur].texture;
      u.uCurInv.value.multiplyMatrices(this.proj, this.camera.matrixWorldInverse).invert();
      u.uReset.value = this.reset ? 1 : 0;
      this.quad.material = this.material;
      renderer.setRenderTarget(this.history[next]);
      this.quad.render(renderer);
      this.cur = next;
    }
    this.copy.uniforms.tSource.value = this.history[this.cur].texture;
    this.quad.material = this.copy;
    renderer.setRenderTarget(readBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    for (const t of this.history) t.dispose();
    this.material.dispose();
    this.copy.dispose();
    this.quad.dispose();
  }
}
