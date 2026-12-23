// Butikkvinduer og glassrekkverk i kjøpesenteret: ekte arkitekturglass med bølget overflate,
// smussmønster, romspeiling (ZONE_ENV) og speiling av taklampene i korridoren (uLamps).
import * as THREE from 'three';
import { WINDOW_REFL_PARS, glassSharedUniforms } from './window-glass.js';

const VERT = /* glsl */ `
varying vec3 vLocal, vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vLocal = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world; // klippes til sitt område i Noclip (world/clip.js)
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAG = /* glsl */ `
varying vec3 vLocal, vWorld;
varying vec2 vUv;
${WINDOW_REFL_PARS}
void main() {
  // Flateshaderne (world/geometry.js) har bare normal-attributt på glatte rør: regn normalen fra dFdx/dFdy som i landscape-shader.js.
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(N, cameraPosition - vWorld) < 0.0) N = -N;
  vec4 g = wgGlass(vLocal, vWorld, N, vUv, vec3(0.46, 0.49, 0.52), 0.72);
  gl_FragColor = vec4(g.rgb, clamp(g.a * 0.95, 0.14, 0.82));
}`;

export function shopGlassMaterial(shared) {
  const m = new THREE.ShaderMaterial({
    uniforms: glassSharedUniforms(shared),
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.name = 'shopGlass';
  return m;
}
