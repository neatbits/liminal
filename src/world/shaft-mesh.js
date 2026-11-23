// Lysstrålene fra vinduene i 3D (world/light-shafts.js): additive, myke sider uten dybdeskriving, med litt støv som
// driver. Sterkest ved vinduet og borte mot gulvet og kantene, svakere jo nærmere man står (man går gjennom dem), og
// borte i tåka. Én delt uniform for alle verdenene (grafikkinnstillingen Light shafts, view3d/look.js). Solen er
// dagslys, så strømbrudd demper dem ikke.
import * as THREE from 'three';
import { shaftQuads } from './light-shafts.js';
import { skyOf } from '../core/windows.js';
import { getTheme } from '../core/themes.js';

export const SHAFTS = { uShafts: { value: 1 } };
const GAIN = 0.09; // hvor sterkt lyset i lufta er i forhold til solflekken

const VERT = /* glsl */ `
attribute vec2 aShaft;
varying vec2 vShaft;
varying vec3 vWorld;
void main() {
  vShaft = aShaft;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); // klippes til sitt område i Noclip (world/clip.js)
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uShafts;
uniform float uTime;
uniform float fogDensity;
varying vec2 vShaft;
varying vec3 vWorld;
float shaftHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  float t = vShaft.x, u = vShaft.y;
  float a = uShafts * (1.0 - 0.6 * t) * smoothstep(0.0, 0.3, u) * smoothstep(1.0, 0.7, u) * smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.8, t);
  float d = distance(cameraPosition, vWorld);
  a *= smoothstep(0.4, 2.0, d); // man går gjennom dem: ingen vegg av lys rett foran øynene
  a *= exp(-fogDensity * fogDensity * d * d); // borte i tåka (additivt: tåkefargen skal ikke legges på)
  vec3 cell = floor(vWorld * 9.0 + vec3(0.0, -uTime * 0.15, uTime * 0.05));
  a *= 0.85 + 0.6 * step(0.985, shaftHash(cell)); // støv som driver i lyset
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

/** @returns {{ mesh, update(time), dispose() }}; mesh er null uten sol eller vinduer med solflekk. */
export function createLightShafts(level) {
  const quads = shaftQuads(level);
  const sun = skyOf(level).sun;
  if (!quads.length || !sun) return { mesh: null, update() {}, dispose() {} };
  const theme = getTheme(level.theme);
  const pos = [], shaft = [], index = [];
  for (const q of quads) {
    const base = pos.length / 3;
    q.pts.forEach((p, k) => (pos.push(...p), shaft.push(q.t[k], q.u[k])));
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('aShaft', new THREE.Float32BufferAttribute(shaft, 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  const strength = (sun.strength ?? 1) * (theme.window?.daylight ?? 1) * GAIN / theme.exposure;
  const material = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), SHAFTS, {
      uColor: { value: new THREE.Color(sun.color ?? '#fff4dc').multiplyScalar(strength) },
      uTime: { value: 0 },
    }),
    vertexShader: VERT, fragmentShader: FRAG, fog: true,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'lightShafts';
  mesh.renderOrder = 2; // etter flatene og glasset
  return {
    mesh,
    update(time) { material.uniforms.uTime.value = time; },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
