// Shaderen for gjenstander: modellens farge (faktor × tekstur) × bakt lys, hjørneskygge fra
// ARM-teksturen, gjennomsiktige piksler (alphaTest), sne-støy på skjermer (uScreen) og deler som
// lyser av seg selv (uUnlit: skilt, lyskasser). Lommelykten legges på til slutt (world/flashlight.js).
import { FLASH_PARS } from './flashlight.js';
import { FILL_PARS } from './fill.js';
import { FLICK_PARS, flickLight } from './fire-tint.js';
import { ZONE_ENV_PARS } from '../view3d/zone-probe.js';
import { WET_PARS, HEIGHT_FOG_FRAG } from './wet-fog.js';
import * as THREE from 'three';

/** Gulv-/tak-sprettfarge for 3D-gjenstander (settes etter tema i view3d/look.js). */
export const PROP_BOUNCE = {
  uBounceFloor: { value: new THREE.Vector3(0.55, 0.52, 0.45) },
  uBounceCeil: { value: new THREE.Vector3(0.85, 0.85, 0.88) },
};

export const VERT = /* glsl */ `
attribute vec3 aLight;
attribute vec4 aFlick;
attribute float aGround; // foten av gjenstanden når flere er slått sammen (world/object-batches.js); ellers 0
${FLICK_PARS}
uniform vec3 uTint;
varying vec2 vUv;
varying vec3 vLight;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLocalY;
#ifdef SOFT_VINYL
varying vec3 vSoftNormal;
varying vec3 vSoftView;
#endif
#ifdef DOUBLE_SIDED
attribute vec3 aBackLight;
attribute vec4 aBackFlick;
varying vec3 vBackLight;
#endif
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vLocalY = vWorld.y - modelMatrix[3].y - aGround; // m over foten, likt alene og samlet
  vLight = (aLight + ${flickLight('aFlick')}) * uTint; // lysfargen (core/tints.js)
  #ifdef DOUBLE_SIDED
  vBackLight = (aBackLight + ${flickLight('aBackFlick')}) * uTint;
  #endif
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  #ifdef SOFT_VINYL
  vSoftNormal = normalMatrix * normal;
  vSoftView = -mvPosition.xyz;
  #endif
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

// Fargen fra modellen (faktor × tekstur) × bakt lys; R-kanalen i ARM-teksturen (Poly Haven)
// er hjørneskygge. Med uAlphaTest > 0 kastes gjennomsiktige piksler (gitter, høyttalerduk).
// Innenfor uScreen (et område i teksturen, f.eks. glasset på et TV) vises lysende sne-støy.
export const FRAG = /* glsl */ `
uniform sampler2D map;
uniform sampler2D arm;
uniform vec3 uColor;
uniform float uHasMap;
uniform float uHasArm;
uniform float uAlphaTest;
uniform float uBoost;
uniform float uTime;
uniform vec4 uScreen;
uniform sampler2D uFeed; // et kamerabilde i stedet for sne-støyen (uFeedOn: Night Shift, view3d/shift-run.js)
uniform float uFeedOn;
uniform float uUnlit;
uniform float uDetail;
uniform float uTexAlpha;
#ifdef PHOTO
uniform sampler2D uPhoto; // bildet i en ramme (Noclip, view3d/noclip-photos.js): grunnfargen, lyst av rommet som papir
uniform float uPhotoOn;
#endif
varying vec2 vUv;
varying vec3 vLight;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vLocalY;
uniform vec3 uBounceFloor, uBounceCeil;
${FLASH_PARS}
${FILL_PARS}
${ZONE_ENV_PARS}
${WET_PARS}
#ifdef SOFT_VINYL
varying vec3 vSoftNormal;
varying vec3 vSoftView;
#endif
#ifdef DOUBLE_SIDED
varying vec3 vBackLight;
#endif
#include <fog_pars_fragment>
void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(map, vUv) : vec4(1.0);
  if (uAlphaTest > 0.0 && tex.a < uAlphaTest) discard;
  vec3 albedo = uColor * tex.rgb;
  #ifdef PHOTO
  // Uten bilde: et blekt, nesten hvitt fotografi med en svak flekk av noe.
  vec3 blank = vec3(0.93, 0.91, 0.86) - 0.05 * smoothstep(0.45, 0.0, length(vUv - vec2(0.42, 0.55)));
  albedo = uPhotoOn > 0.5 ? texture2D(uPhoto, vUv).rgb : blank;
  #endif
  vec3 armSample = uHasArm > 0.5 ? texture2D(arm, vUv).rgb : vec3(1.0, 0.72, 0.0);
  float ao = uHasArm > 0.5 ? mix(1.0, armSample.r, 0.8) : 1.0;
  vec3 light = vLight;
  #ifdef DOUBLE_SIDED
  light = gl_FrontFacing ? vLight : vBackLight;
  #endif
  light = withFill(light);
  vec3 N = normalize(vNormal);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  // Retningslys fra tak/gulv (hemisfærisk fargesprett fra rommet) + myk bakkekontakt nær gulvet (vLocalY = 0).
  float up = N.y * 0.5 + 0.5;
  vec3 bounce = mix(uBounceFloor, uBounceCeil, up);
  float groundAo = mix(1.0, mix(0.76, 1.0, smoothstep(0.0, 0.28, vLocalY)), uDetail);
  float hemi = mix(1.0, 0.88 + 0.16 * N.y + 0.05 * max(dot(N, V), 0.0), uDetail);
  vec3 litObj = light * mix(vec3(1.0), bounce * 1.15, 0.24 * uDetail) * groundAo;
  vec3 col = mix(albedo * ao * litObj * hemi, albedo, uUnlit) * uBoost;
  if (uDetail > 0.5 && uUnlit < 0.5) {
    float rough = clamp(armSample.g, 0.18, 0.96);
    float metal = clamp(armSample.b, 0.0, 1.0);
    vec3 H = normalize(normalize(vec3(0.2, 1.0, 0.25)) + V);
    float spec = pow(max(dot(N, H), 0.0), mix(48.0, 6.0, rough)) * (1.0 - rough * 0.85) * mix(0.18, 0.48, metal);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0) * (1.0 - rough * 0.65) * 0.14;
    vec3 specTint = mix(light, light * albedo * 1.4, metal);
    col += specTint * (spec + fres) * ao * uBoost;
    if (uEnvOn > 0.5 && rough < 0.72) {
      vec3 envR = sampleZoneEnv(vWorld, reflect(-V, N));
      float envW = (1.0 - rough) * mix(0.16, 0.52, metal) * (0.25 + 0.75 * pow(1.0 - max(dot(N, V), 0.0), 3.0));
      col += envR * mix(vec3(1.0), albedo * 1.35, metal) * envW * ao * uBoost;
    }
  }
  col += albedo * ao * flashlight(vWorld) * (0.55 + 0.45 * max(dot(N, V), 0.0)) * (1.0 - uUnlit);
  #ifdef SOFT_VINYL
  // Broad, restrained vinyl sheen. Baked light supplies its energy, so dark rooms stay dark.
  vec3 n = normalize(vSoftNormal), eye = normalize(vSoftView);
  vec3 lamp = normalize((viewMatrix * vec4(-0.4, 1.0, 0.5, 0.0)).xyz);
  float sheen = pow(max(dot(n, normalize(lamp + eye)), 0.0), 26.0);
  float grazing = pow(1.0 - max(dot(n, eye), 0.0), 4.0);
  float energy = clamp(dot(light, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);
  col += mix(vec3(0.8), albedo, 0.3) * (sheen * 0.16 + grazing * 0.025) * energy * uBoost;
  #endif
  vec2 s = (vUv - uScreen.xy) / max(uScreen.zw - uScreen.xy, vec2(1e-5));
  if (uScreen.z > 0.0 && s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) {
    // Sne-støy: grove korn som skifter 24 ganger i sekundet, linjer og et sakte rullende bånd.
    vec2 cell = floor(s * vec2(150.0, 110.0));
    float t = floor(uTime * 24.0);
    float n = fract(sin(dot(cell + t * vec2(17.0, 31.0), vec2(12.9898, 78.233))) * 43758.5453);
    float scan = 0.8 + 0.2 * sin(s.y * 520.0);
    float band = 0.85 + 0.15 * sin((s.y * 1.5 - uTime * 0.35) * 6.2832);
    float edge = smoothstep(0.0, 0.06, s.x) * smoothstep(1.0, 0.94, s.x) * smoothstep(0.0, 0.08, s.y) * smoothstep(1.0, 0.92, s.y);
    vec3 noise = vec3(0.35 + 0.65 * n) * vec3(0.82, 0.88, 1.0) * scan * band * 1.15;
    if (uFeedOn > 0.0) {
      // Kamerabildet, med linjene og litt korn. uFeedOn under 1: forstyrrelse (Night Shift, gen/shift-gaze.js) – linjer som forskyves
      // sidelengs og hele striper med sne, mer jo lavere den er; 0 er bare sne.
      float g = 1.0 - uFeedOn;
      float r = fract(sin(floor(s.y * 90.0) * 91.7 + t * 13.1) * 43758.5453);
      vec2 f = vec2(s.x + (r - 0.5) * g * g * 0.14, s.y);
      vec3 img = texture2D(uFeed, vec2(f.x, 1.0 - f.y)).rgb * scan * (0.92 + 0.08 * n);
      noise = mix(img, noise, clamp(g * 0.25 + step(1.0 - g * g * 0.6, r), 0.0, 1.0));
    }
    col = mix(col, noise, edge);
  }
  gl_FragColor = vec4(col, uTexAlpha > 0.5 ? tex.a : 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${HEIGHT_FOG_FRAG}
}`;
