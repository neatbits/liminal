// Shaderne til ballbingene (balls.js): glatte, runde LDPE-plastballer nær kameraet og
// sømløse impostorer på avstand. Avstandsdempet plastglans og Fresnel-kant forhindrer
// sub-piksel-flimmer og bloom-blinking på tvers av tusenvis av baller.
import { WAKE_POINTS, WAKE_RADIUS, WAKE_PUSH } from './ball-layout.js';
import { FLASH_PARS } from './flashlight.js';

// Kjølvann: brukes bare ved eksplisitte touch()-kall (tester/plask); vanlig vassing styres av BallPitSim.
const WAKE = /* glsl */ `
  vec3 centre = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  vec3 off = vec3(0.0);
  for (int k = 0; k < ${WAKE_POINTS}; k++) {
    vec4 w = uWake[k];
    if (w.z <= 0.0) continue;
    vec2 d = centre.xz - w.xy;
    float l = length(d);
    float f = w.z * (1.0 - smoothstep(0.0, ${WAKE_RADIUS.toFixed(2)}, l));
    off.xz += (l > 1e-4 ? d / l : vec2(0.0)) * f * ${WAKE_PUSH.XZ.toFixed(2)};
    off.y += f * (l < ${(WAKE_RADIUS * 0.45).toFixed(2)} ? -0.05 : 0.06);
  }`;

// Blanke LDPE-plastballer med dyp lomme-skygge (AO) og avstandsfiltrert plastglans (ingen sub-piksel-gnistring).
const PLASTIC_SHADE = /* glsl */ `
  vec3 plasticLight(vec3 col, vec3 n, vec3 worldPos) {
    vec3 toCam = cameraPosition - worldPos;
    float camDist = length(toCam);
    vec3 V = toCam / max(camDist, 1e-4);
    vec3 L = normalize(vec3(0.22, 0.94, 0.24));
    vec3 H = normalize(L + V);
    float cavity = 0.40 + 0.60 * smoothstep(-0.65, 0.72, n.y);
    float diff = 0.56 + 0.44 * max(dot(n, L), 0.0);
    float bounce = 0.11 * max(-n.y, 0.0);
    // Avstandsdempet, myk og matt sateng-plast (uten harde hvite prikker eller metallisk glins).
    float nearFade = 1.0 - smoothstep(2.2, 7.5, camDist);
    float fresnel = pow(1.0 - max(dot(n, V), 0.0), 4.0) * 0.035 * nearFade;
    float spec = (pow(max(dot(n, H), 0.0), 10.0) * 0.075 + pow(max(dot(n, H), 0.0), 3.5) * 0.035) * nearFade;
    vec3 lit = col * ((diff + bounce) * cavity * uBoost * uTint + flashBeam(worldPos));
    vec3 sheen = (spec + fresnel) * cavity * uBoost * uTint * mix(col, vec3(1.0, 0.98, 0.95), 0.65);
    // Hold plastglansen under bloom-terskelen (1.05) så den aldri blinker i bevegelse.
    return min(lit + sheen, max(lit, vec3(0.96)));
  }`;

const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>`;

export const VERT = /* glsl */ `
uniform vec4 uWake[${WAKE_POINTS}];
uniform float uRadius;
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vColor = instanceColor;
  vNormalW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
${WAKE}
  vec4 world = modelMatrix * (instanceMatrix * vec4(position, 1.0) + vec4(off, 0.0));
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export const FRAG = /* glsl */ `
uniform float uBoost;
uniform vec3 uTint;
varying vec3 vColor;
varying vec3 vNormalW;
varying vec3 vWorld;
${FLASH_PARS}
${PLASTIC_SHADE}
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(plasticLight(vColor, normalize(vNormalW), vWorld), 1.0);
${OUTPUT}
}`;

/** Firkanten (PlaneGeometry med sider 2 × radius) snus mot kameraet i visningsrommet. */
export const IMPOSTOR_VERT = /* glsl */ `
uniform vec4 uWake[${WAKE_POINTS}];
uniform float uRadius;
varying vec3 vColor;
varying vec2 vDisc;
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vColor = instanceColor;
  vDisc = position.xy / uRadius;
${WAKE}
  vec4 world = modelMatrix * (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(off, 0.0));
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  mvPosition.xy += position.xy;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export const IMPOSTOR_FRAG = /* glsl */ `
uniform float uBoost;
uniform vec3 uTint;
varying vec3 vColor;
varying vec2 vDisc;
varying vec3 vWorld;
${FLASH_PARS}
${PLASTIC_SHADE}
#include <fog_pars_fragment>
void main() {
  float r2 = dot(vDisc, vDisc);
  if (r2 > 1.0) discard;
  vec3 n = normalize((vec4(vDisc, sqrt(1.0 - r2), 0.0) * viewMatrix).xyz);
  gl_FragColor = vec4(plasticLight(vColor, n, vWorld), 1.0);
${OUTPUT}
}`;
