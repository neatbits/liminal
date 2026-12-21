// Våte flater (kapillær vannlinje rett over vannoverflaten + vanndammer på våte gulv) og høydetåke med
// varm solspredning i tåken (world/surface-shader.js). Kobles i view3d/look.js etter tema, vann og innstillinger.
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';

/** Delte uniformer for fuktighet og høydetåke (spres i world/materials.js createSharedUniforms). */
export const WET_FOG = {
  uWetLevel: { value: 0 },   // 0 = tørt, 0..1 = vanndammer på gulv + ekstra fukt (garage:wet, underpass, pool, sea)
  uHasWater: { value: 0 },   // 1 når nivået har vann (gir 25–35 cm kapillær vannlinje på vegger/søyler)
  uHeightFog: { value: 0 },  // 0 = jevn tåke, 1 = høydetåke (tykkere lavt, klarere høyt oppe)
  uFogBaseY: { value: 0 },   // grunnhøyde for høydetåken
  uFogSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uFogSunStr: { value: 0 },  // styrke på varm solspredning i tåken når man ser mot solen
  uFogSunCol: { value: new THREE.Vector3(1.0, 0.85, 0.65) },
};

/** GLSL-hjelpere for fuktighet (kapillær vannlinje + dammer) og våt Fresnel-speiling. */
export const WET_PARS = /* glsl */ `
uniform float uWetLevel, uHasWater, uHeightFog, uFogBaseY, uFogSunStr;
uniform vec3 uFogSunDir, uFogSunCol;

float wetHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float wetNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wetHash(i), wetHash(i + vec2(1, 0)), f.x), mix(wetHash(i + vec2(0, 1)), wetHash(i + vec2(1, 1)), f.x), f.y);
}

// Returnerer fuktighetsgrad 0..1: kapillær fuktkant 0..32 cm over vannlinjen + prosedyral vanndam på våte gulv.
float surfaceWetness(vec3 p, vec3 n) {
  float w = 0.0;
  if (uHasWater > 0.5 && abs(n.y) < 0.85) {
    float wobble = (wetNoise(p.xz * 1.8) - 0.5) * 0.11;
    float h = p.y - (${WATER_SURFACE.toFixed(3)});
    float cap = smoothstep(0.32 + wobble, -0.02, h) * smoothstep(-0.45, -0.02, h);
    w = max(w, cap * 0.9);
  }
  if (uWetLevel > 0.01 && n.y > 0.85) {
    float n1 = wetNoise(p.xz * 0.36);
    float n2 = wetNoise(p.xz * 1.15 + vec2(13.7, 7.3));
    float pField = n1 * 0.68 + n2 * 0.32;
    float puddle = smoothstep(0.57, 0.71, pField) * uWetLevel;
    w = max(w, puddle);
  }
  return w;
}

// Mørkere og mer mettet albedo i porøse våte flater.
vec3 wetAlbedo(vec3 albedo, float wet) {
  if (wet <= 0.001) return albedo;
  vec3 dark = pow(max(albedo, vec3(0.001)), vec3(1.22)) * 0.52;
  return mix(albedo, dark, wet * 0.85);
}

// Skarpere speilglans på våte flater og dammer (uten ekstra tegnepass).
vec3 wetSpecular(vec3 wp, vec3 n, vec3 lit, float wet) {
  if (wet <= 0.01) return vec3(0.0);
  vec3 V = normalize(cameraPosition - wp);
  vec3 N = dot(n, V) < 0.0 ? -n : n;
  float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  vec3 R = reflect(-V, N);
  vec3 env = lit * mix(0.25, 1.35, smoothstep(-0.1, 0.75, R.y));
  if (uFogSunStr > 0.01) {
    float s = pow(max(dot(R, uFogSunDir), 0.0), 48.0);
    env += uFogSunCol * s * uFogSunStr * 1.4;
  }
  return env * fres * wet * 0.72;
}`;

/** Erstatter #include <fog_fragment>: støtter høydetåke og varm solspredning i tåken når uHeightFog > 0. */
export const HEIGHT_FOG_FRAG = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float hMid = max(0.0, 0.5 * (vWorld.y + cameraPosition.y) - uFogBaseY);
    float hScale = mix(1.32, 0.44, 1.0 - exp(-hMid * 0.05));
    float effDensity = fogDensity * mix(1.0, hScale, uHeightFog);
    float fogFactor = 1.0 - exp(-effDensity * effDensity * vFogDepth * vFogDepth);
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  vec3 fCol = fogColor;
  if (uFogSunStr > 0.005) {
    vec3 vDir = normalize(vWorld - cameraPosition);
    float sDot = max(dot(vDir, uFogSunDir), 0.0);
    fCol += uFogSunCol * (pow(sDot, 6.0) * 0.42 + pow(sDot, 2.0) * 0.1) * uFogSunStr;
  }
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fCol, clamp(fogFactor, 0.0, 1.0));
#endif`;
