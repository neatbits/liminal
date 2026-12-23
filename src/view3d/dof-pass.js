// Dybdeskarphet (Depth of Field) i lineær HDR – bare aktiv i Fotomodus og Kikkert (0 kostnad under vanlig gange).
// Bruker 12-punkts Vogel-skive (gyllen vinkel) med autofokus på midtpunktet i bildet (eller manuell avstand).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tBloom; // gløden legges til her, før uskarpheten (view3d/postfx.js)
  uniform float uBloomOn;
  uniform highp sampler2D tDepth;
  uniform vec2 uRes;
  uniform float uNear, uFar, uAperture, uFocus;
  varying vec2 vUv;
  const int TAPS = 12;
  const float GOLDEN = 2.3999632;

  vec4 lit(vec2 uv) { return texture2D(tDiffuse, uv) + vec4(texture2D(tBloom, uv).rgb * uBloomOn, 0.0); }
  float linDist(float d) { return uNear * uFar / (uFar - d * (uFar - uNear)); }

  void main() {
    float dist = linDist(texture2D(tDepth, vUv).x);
    // Autofokus på midtpunktet når uFocus <= 0 (snitt av 5 punkter rundt sentrum for rolig fokus).
    float focus = uFocus;
    if (focus <= 0.0) {
      float c0 = linDist(texture2D(tDepth, vec2(0.5, 0.5)).x);
      float c1 = linDist(texture2D(tDepth, vec2(0.49, 0.5)).x);
      float c2 = linDist(texture2D(tDepth, vec2(0.51, 0.5)).x);
      focus = min(c0, min(c1, c2));
    }
    focus = clamp(focus, 0.6, 180.0);
    float coc = clamp(abs(dist - focus) / max(focus * 0.85, 1.2), 0.0, 1.0) * uAperture;
    if (coc < 0.0004) {
      gl_FragColor = lit(vUv);
      return;
    }
    vec2 aspect = vec2(uRes.y / max(uRes.x, 1.0), 1.0);
    vec3 acc = lit(vUv).rgb;
    float wSum = 1.0;
    for (int i = 0; i < TAPS; i++) {
      float r = sqrt((float(i) + 0.5) / float(TAPS));
      float a = float(i) * GOLDEN;
      vec2 suv = clamp(vUv + vec2(cos(a), sin(a)) * aspect * coc * r, vec2(0.001), vec2(0.999));
      float sd = linDist(texture2D(tDepth, suv).x);
      float sCoc = clamp(abs(sd - focus) / max(focus * 0.85, 1.2), 0.0, 1.0) * uAperture;
      // Skarp forgrunn lekker ikke inn i uskarp bakgrunn.
      float w = sd >= dist - 0.15 ? 1.0 : clamp(sCoc / max(coc, 1e-4), 0.15, 1.0);
      acc += lit(suv).rgb * w;
      wSum += w;
    }
    gl_FragColor = vec4(acc / wSum, 1.0);
  }`;

export class DofPass extends Pass {
  constructor(camera) {
    super();
    this.camera = camera;
    this.enabled = false;
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tDiffuse: { value: null },
        tBloom: { value: null },
        uBloomOn: { value: 0 },
        tDepth: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uNear: { value: 0.05 },
        uFar: { value: 500 },
        uAperture: { value: 0 },
        uFocus: { value: 0 },
      },
    });
    this.quad = new FullScreenQuad(this.material);
  }

  setDof(aperture = 0, focus = 0) {
    const a = Math.max(0, Math.min(0.024, aperture));
    this.material.uniforms.uAperture.value = a;
    this.material.uniforms.uFocus.value = focus;
    this.enabled = a > 0.0005;
  }

  setSize(w, h) {
    this.material.uniforms.uRes.value.set(w, h);
  }

  render(renderer, writeBuffer, readBuffer) {
    const u = this.material.uniforms;
    u.tDiffuse.value = readBuffer.texture;
    u.uNear.value = this.camera.near;
    u.uFar.value = this.camera.far;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.material.dispose();
    this.quad.dispose();
  }
}
