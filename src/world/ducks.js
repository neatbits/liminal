// Badeendene i Pool Day (world/duck-loop.js): én instansgruppe av modellen (rubber_duck, Poly Haven, CC0), hver i sin sort (core/pool-ducks.js:
// farge, en andre farge og et mønster). Den gule kroppen i teksturen byttes mot andas farge og mønster (nebbet og øynene blir som de er);
// mønsteret regnes i modellens egne mål (striper, prikker, todelt, belte, flekker, ruter, toning). Lyset kan ikke bakes når de flyter
// rundt, så hver and får lyset fra et rutenett over hallen (lightAt), som de levende gjenstandene (world/animated-objects.js), og
// lommelykten lyser dem opp.
import * as THREE from 'three';
import { loadModel } from './objects.js';
import { FLASH_PARS } from './flashlight.js';
import { waveTilt } from './swell.js';
import { PLAIN } from '../core/pool-ducks.js';

export const DUCK_SCALE = 0.9;

const VERT = /* glsl */ `
attribute vec3 aLight, aSecond;
attribute float aPattern;
uniform vec3 uMin, uSize;
varying vec2 vUv;
varying vec3 vColor, vSecond, vLight, vWorld, vLocal;
varying float vShade, vPattern;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vColor = instanceColor;
  vSecond = aSecond;
  vPattern = aPattern;
  vLocal = (position - uMin) / uSize; // 0–1 i modellen (y opp)
  vLight = aLight;
  vec3 n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vShade = 0.62 + 0.38 * max(n.y, 0.0) + 0.08 * n.x;
  vec4 world = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform vec3 uTint;
uniform float uBoost;
varying vec2 vUv;
varying vec3 vColor, vSecond, vLight, vWorld, vLocal;
varying float vShade, vPattern;
${FLASH_PARS}
#include <fog_pars_fragment>
// Mønsteret (core/pool-ducks.js PATTERNS): 0 der kroppen har andas farge, 1 der den har den andre.
float pattern(float k, vec3 q) {
  if (k < 0.5) return 0.0;
  if (k < 1.5) return step(0.5, fract(q.y * 7.0)); // striper
  if (k < 2.5) return step(length(fract(q * 9.0) - 0.5), 0.2); // prikker
  if (k < 3.5) return smoothstep(0.5, 0.54, q.y); // todelt: toppen
  if (k < 4.5) return step(abs(q.y - 0.4), 0.07); // belte
  if (k < 5.5) { // flekker
    vec3 c = floor(q * 4.0);
    float h = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    return step(0.5, h) * step(length(fract(q * 4.0) - 0.5), 0.36);
  }
  if (k < 6.5) return mod(floor(q.x * 6.0) + floor(q.y * 6.0) + floor(q.z * 6.0), 2.0); // ruter
  return smoothstep(0.2, 0.85, q.y); // toning
}
void main() {
  vec3 t = texture2D(map, vUv).rgb;
  // Kroppen (oransjegul, mettet) får andas farge med teksturens lysstyrke; nebbet er rødere og blir som det er.
  float hi = max(t.r, max(t.g, t.b)), lo = min(t.r, min(t.g, t.b));
  float span = max(hi - lo, 1e-3);
  float hue = t.r >= hi ? (t.g - t.b) / span : t.g >= hi ? 2.0 + (t.b - t.r) / span : 4.0 + (t.r - t.g) / span; // 0 rød, 1 gul, 2 grønn
  // Lineære farger: kroppen (sRGB 224, 128, 0) har fargetone ~0,28, nebbet (255, 32–64, 0) under 0,06.
  float yellow = smoothstep(0.09, 0.17, hue) * (1.0 - smoothstep(1.35, 1.6, hue)) * smoothstep(0.25, 0.45, span / max(hi, 1e-3));
  vec3 body = mix(vColor, vSecond, pattern(vPattern, vLocal));
  vec3 albedo = mix(t, body * (0.4 + 0.8 * hi), yellow); // kroppens lysstyrke (hi ~0,75 midt på: 1) beholdes
  gl_FragColor = vec4(albedo * (vLight * vShade * uBoost * uTint + flashBeam(vWorld)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/**
 * Endene: { group, ready, update(ducks, time), setKind(i, sort) }. lightAt(x, y, z) → [r, g, b] er lyset der anda er
 * (view3d/pool-day.js lager det fra lysfeltet). kindOf(i) er sorten til and nr. i ({ color, second, pattern }; Pool Day: samlingen,
 * core/pool-ducks.js). ready løses når modellen er lastet.
 */
export function createDucks(count, shared, lightAt, kindOf = () => PLAIN) {
  const group = new THREE.Group();
  group.name = 'ducks';
  const state = { mesh: null, light: null, second: null, pattern: null };
  const c = new THREE.Color();
  const apply = (i, kind) => {
    const { mesh, second, pattern } = state;
    mesh.setColorAt(i, c.set(kind.color));
    second.setXYZ(i, ...c.set(kind.second ?? kind.color).toArray());
    pattern.setX(i, kind.pattern ?? 0);
  };
  const flush = () => {
    state.mesh.instanceColor.needsUpdate = true;
    state.second.needsUpdate = true;
    state.pattern.needsUpdate = true;
  };
  const ready = loadModel('rubber_duck').then(([part]) => {
    const geometry = part.geometry.clone();
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const uniforms = Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), {
      map: { value: part.map }, uBoost: shared.uBoost, uTint: shared.uTint, uFlashPos: shared.uFlashPos, uFlashDir: shared.uFlashDir,
      uMin: { value: min.clone() }, uSize: { value: max.clone().sub(min).max(new THREE.Vector3(1e-4, 1e-4, 1e-4)) },
    });
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, fog: true });
    state.light = new THREE.InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
    state.second = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    state.pattern = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    geometry.setAttribute('aLight', state.light);
    geometry.setAttribute('aSecond', state.second);
    geometry.setAttribute('aPattern', state.pattern);
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false; // de flytter seg over hele hallen
    state.mesh = mesh;
    for (let i = 0; i < count; i++) apply(i, kindOf(i));
    mesh.count = 0; // så mange som finnes (update)
    group.add(mesh);
  });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3().setScalar(DUCK_SCALE);
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    group,
    ready,
    /** ducks: DuckLoop.ducks. De som flyter, gynger litt og vipper på bølgene (slopeAt(x, z) → [gx, gz]); lyset regnes for noen om gangen. */
    update(ducks, time, slopeAt = null) {
      const mesh = state.mesh;
      if (!mesh) return;
      mesh.count = Math.min(ducks.length, count);
      for (let i = 0; i < mesh.count; i++) {
        const d = ducks[i];
        const floating = d.state === 'upper' || d.state === 'lower';
        const bob = floating ? Math.sin(time * 1.7 + d.phase * 3) * 0.012 : 0;
        const [pitch, roll] = floating && d.state === 'lower' && slopeAt ? waveTilt(slopeAt(d.x, d.z), d.yaw) : [0, 0];
        const yaw = d.yaw + (d.spin ? time * 5 : 0); // spin: den man gjetter på i andeløpet (view3d/pool-race.js)
        q.setFromEuler(e.set(pitch + (floating ? Math.sin(time * 1.3 + d.phase) * 0.07 : 0), yaw, roll, 'YXZ'));
        p.set(d.x, d.away ? -50 : d.y - 0.05 * DUCK_SCALE + bob, d.z); // away: borte (den som bare kommer fram om natten)
        mesh.setMatrixAt(i, m.compose(p, q, s));
        if ((i + Math.floor(time * 20)) % 12 === 0) state.light.setXYZ(i, ...lightAt(d.x, d.y, d.z));
      }
      mesh.instanceMatrix.needsUpdate = true;
      state.light.needsUpdate = true;
    },
    /** Sorten til and nr. i (en ny i samlingen). Før modellen er lastet, gir kindOf den. */
    setKind(i, kind) {
      if (!state.mesh) return;
      apply(i, kind);
      flush();
    },
    dispose() {
      state.mesh?.geometry.dispose();
      state.mesh?.material.dispose();
      group.removeFromParent();
    },
  };
}
