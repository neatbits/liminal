// Kontaktskyggen (grafikkplanens fase 4, view3d/ao-shader.js) som et pass i view3d/postfx.js: regner skyggen fra
// dybdebufferet til scenen i halv oppløsning, roterer prøvemønsteret per bilde (IGN + R2) og akkumulerer temporalt
// med dybdereprojeksjon. Sluttpasset (film-shader.js) ganger den inn med multi-bounce farget AO (Jimenez 2016).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { AO_VERT, AO_FRAG, BLUR_FRAG } from './ao-shader.js';

/** Radius (m), styrke og hvor langt unna skyggen er borte (m). Svak med vilje: krokene har bakt skygge fra før. */
export const AO = Object.freeze({ RADIUS: 0.5, STRENGTH: 1.8, FADE: 30 });

const halfTarget = () => new THREE.WebGLRenderTarget(1, 1, {
  type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false,
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
});

export class ContactShadowPass extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.needsSwap = false;
    this.raw = halfTarget();
    this.hist = [halfTarget(), halfTarget()];
    this.idx = 0;
    this.frame = 0;
    this.reset = true;
    this.prevVP = new THREE.Matrix4();
    this.curVP = new THREE.Matrix4();
    this.curInv = new THREE.Matrix4();
    this.aoMaterial = new THREE.ShaderMaterial({
      vertexShader: AO_VERT, fragmentShader: AO_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tDepth: { value: null }, uNear: { value: 0.05 }, uFar: { value: 500 },
        uProjInv: { value: new THREE.Matrix4() }, uProjScale: { value: new THREE.Vector2(1, 1) },
        uFull: { value: new THREE.Vector2(1, 1) },
        uRadius: { value: AO.RADIUS }, uStrength: { value: AO.STRENGTH }, uFade: { value: AO.FADE },
        uFrame: { value: 0 },
      },
    });
    this.blurMaterial = new THREE.ShaderMaterial({
      vertexShader: AO_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false,
      uniforms: {
        tAO: { value: this.raw.texture }, tPrevAO: { value: this.hist[1].texture },
        tDepth: { value: null }, uNear: { value: 0.05 }, uFar: { value: 500 },
        uCurInv: { value: this.curInv }, uPrevVP: { value: this.prevVP },
        uHalf: { value: new THREE.Vector2(1, 1) }, uReset: { value: 1 },
      },
    });
    this.quad = new FullScreenQuad(null);
    this.output = null; // uniformen som skal peke på den ferdige skyggen (sluttpassets tAO)
  }

  /** Skyggen ferdig, i halv oppløsning (r = åpent, g = avstand). */
  get texture() { return this.hist[this.idx].texture; }

  invalidate() { this.reset = true; }

  setSize(width, height) {
    const w = Math.max(1, Math.ceil(width / 2)), h = Math.max(1, Math.ceil(height / 2));
    this.raw.setSize(w, h);
    this.hist[0].setSize(w, h);
    this.hist[1].setSize(w, h);
    this.aoMaterial.uniforms.uFull.value.set(width, height);
    this.blurMaterial.uniforms.uHalf.value.set(w, h);
    this.reset = true;
  }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.aoMaterial.uniforms;
    const bu = this.blurMaterial.uniforms;
    const cam = this.camera;
    this.curVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.curInv.copy(this.curVP).invert();
    u.tDepth.value = bu.tDepth.value = readBuffer.depthTexture;
    u.uNear.value = bu.uNear.value = cam.near;
    u.uFar.value = bu.uFar.value = cam.far;
    u.uProjInv.value.copy(cam.projectionMatrixInverse);
    u.uProjScale.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    u.uFrame.value = this.frame = (this.frame + 1) % 64;

    const prevIdx = this.idx;
    this.idx = 1 - this.idx;
    bu.tPrevAO.value = this.hist[prevIdx].texture;
    bu.uReset.value = this.reset ? 1 : 0;

    const before = renderer.getRenderTarget();
    this.quad.material = this.aoMaterial;
    renderer.setRenderTarget(this.raw);
    this.quad.render(renderer);
    this.quad.material = this.blurMaterial;
    renderer.setRenderTarget(this.hist[this.idx]);
    this.quad.render(renderer);
    renderer.setRenderTarget(before);

    // De to bufrene bytter på: leste sluttpasset alltid den samme, var skyggen ett bilde for gammel annenhver gang, og det første
    // bildet etter at den ble slått på eller vinduet endret størrelse, ble helt svart.
    if (this.output) this.output.value = this.texture;
    this.prevVP.copy(this.curVP);
    this.reset = false;
  }

  dispose() {
    this.raw.dispose();
    this.hist[0].dispose();
    this.hist[1].dispose();
    this.aoMaterial.dispose();
    this.blurMaterial.dispose();
    this.quad.dispose();
  }
}
