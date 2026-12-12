// Shadere for flater med bakt lys (aLight + blinkekanaler aFlick). Vannet ligger i world/water/.
import * as THREE from 'three';
import { getTexture, getRelief } from '../textures/index.js';
import { reliefStrength } from '../textures/relief.js';
import { WATER_DEPTH, WATER_SURFACE } from '../core/level.js';
import { TILT, GLOSS_PARS } from './gloss.js';
import { METAL_PARS } from './metal.js';
import { FLASH, FLASH_PARS } from './flashlight.js';
import { FILL_PARS } from './fill.js';
import { DETAIL, RELIEF_PARS, TRIM_GLSL, reliefUniforms } from './relief.js';
import { GRIME, GRIME_PARS } from './grime.js';
import { CAUSTIC } from './caustics.js';
import { REAL_WATER } from './water/realism.js';
import { LIGHTMAP } from './lightmap.js';
import { MEADOW_GROUND } from './meadow-patches.js';
import { meadowPatchTexture } from './meadow-instances.js';

const VERT = /* glsl */ `
attribute vec3 aLight;
attribute vec4 aFlick;
uniform vec4 uFlick;
uniform vec3 uFlickColor;
uniform vec3 uTint;
varying vec2 vUv;
varying vec3 vLight;
varying vec3 vPos;
varying vec3 vWorld;
#ifdef USE_LIGHTMAP
attribute vec2 aLmUv;
attribute float aAo;
varying vec2 vLmUv;
varying float vAo;
#endif
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vPos = position;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  #ifdef USE_LIGHTMAP
  vLmUv = aLmUv; // lyset hentes per punkt i lyskartet (world/lightmap.js)
  vAo = aAo;
  #endif
  // Også med lyskart: det glir inn over lyset i hjørnene (uLmMix, world/lightmapper.js), som da må være der.
  vLight = (aLight + uFlickColor * dot(aFlick, uFlick)) * uTint; // lysfargen (core/tints.js)
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const SURFACE_FRAG = /* glsl */ `
#ifdef USE_COLOR
uniform vec3 uColor;
#else
uniform sampler2D map;
uniform vec2 uTexSize;
#endif
uniform float uTime;
uniform float uBoost;
#ifdef USE_MAP2
uniform sampler2D map2;
uniform vec2 uTex2Size;
uniform float uSplit;
#endif
#ifdef USE_TRIM
uniform float uTrimH;
uniform vec3 uTrimColor;
#endif
#ifdef USE_BASE
uniform float uBaseH;
uniform vec3 uBaseColor;
#endif
varying vec2 vUv;
varying vec3 vLight;
varying vec3 vPos;
varying vec3 vWorld;
uniform vec4 uFlick;
uniform vec3 uFlickColor;
#ifndef USE_GLOSS
uniform vec3 uTint; // glansen (world/gloss.js) deklarerer den selv
#endif
#ifdef USE_LIGHTMAP
uniform sampler2D lmA; // rgb + blinkegruppe 0
uniform sampler2D lmB; // blinkegruppe 1–3
uniform float uLmMix; // 0 = lyset i hjørnene, 1 = lyskartet: glir inn når det er ferdig (world/lightmapper.js FADE)
varying vec2 vLmUv;
varying float vAo;
#endif
${FLASH_PARS}
${FILL_PARS}
${RELIEF_PARS}
${GRIME_PARS}
#ifdef USE_RELIEF
uniform sampler2D relief;
uniform float uRelief;
#endif
#ifdef USE_RELIEF2
uniform sampler2D relief2;
uniform float uRelief2;
#endif
#ifdef USE_GLOSS
uniform vec3 uGloss; // blankhet, fliser per teksturflate, hvor skjevt hver flis ligger (world/gloss.js)
#ifdef USE_MAP2
uniform vec3 uGloss2;
#endif
${GLOSS_PARS}
#endif
#ifdef USE_METAL
${METAL_PARS}
#endif
#include <fog_pars_fragment>
${CAUSTIC}
#ifdef USE_MEADOW
${MEADOW_GROUND}
#endif
void main() {
  #ifdef USE_COLOR
  vec3 albedo = uColor;
  #else
  vec3 albedo = texture2D(map, vUv / uTexSize).rgb;
  #ifdef USE_MEADOW
  albedo = meadowGround(map, vUv / uTexSize, albedo, vPos.xz, length(vWorld - cameraPosition)); // engen (world/meadow-patches.js)
  #endif
  #endif
  ${TRIM_GLSL}
  // Struktur (world/relief.js) og slitasje (world/grime.js) på både hovedflate og nedre veggfelt, men ikke på selve listene.
  vec3 n = faceNormal(vPos, vWorld);
  vec3 nb = n;
  float shade = trimShade;
  #ifndef USE_COLOR
  bool onMain = !onTrim;
  bool onLower = false;
  #ifdef USE_MAP2
  onLower = !onTrim && vUv.y < uSplit;
  onMain = onMain && vUv.y >= uSplit;
  #endif
  #ifdef USE_RELIEF
  if (uDetail > 0.5) { // bare ensartede valg rundt prøvene (dFdx og teksturer); hvor den gjelder, velges etterpå
    vec3 bumped = reliefNormal(relief, vUv / uTexSize, uTexSize, n, vPos, uRelief);
    float cavity = reliefCavity(relief, vUv / uTexSize, uRelief);
    if (onMain) {
      nb = bumped;
      shade *= reliefShade(nb, n, vWorld) * cavity;
    }
  }
  #endif
  #ifdef USE_RELIEF2
  if (uDetail > 0.5) {
    vec3 bumped2 = reliefNormal(relief2, vUv / uTex2Size, uTex2Size, n, vPos, uRelief2);
    float cavity2 = reliefCavity(relief2, vUv / uTex2Size, uRelief2);
    if (onLower) {
      nb = bumped2;
      shade *= reliefShade(nb, n, vWorld) * cavity2;
    }
  }
  #endif
  if (uDetail > 0.5 && !onTrim) albedo *= macroTone(vPos, n);
  albedo = grime(albedo, vPos, n, vUv);
  #endif
  vec3 lit = vLight;
  #ifdef USE_LIGHTMAP
  vec4 la = texture2D(lmA, vLmUv), lb = texture2D(lmB, vLmUv);
  la = la * la * ${LIGHTMAP.RANGE.toFixed(1)};
  lb = lb * lb * ${LIGHTMAP.RANGE.toFixed(1)};
  lit = mix(vLight, (la.rgb + uFlickColor * dot(vec4(la.a, lb.rgb), uFlick)) * vAo * uTint, uLmMix);
  #endif
  vec3 col = albedo * withFill(lit) * uBoost * shade;
  #ifdef USE_GLOSS
  vec2 glossUv = vUv / uTexSize * uGloss.y;
  float glossy = uGloss.x;
  float tilt = uGloss.z;
  #ifdef USE_MAP2
  if (vUv.y < uSplit) {
    glossUv = vUv / uTex2Size * uGloss2.y;
    glossy = uGloss2.x;
    tilt = uGloss2.z;
  }
  #endif
  col += gloss(glossUv, glossy, lit, tilt) * uBoost;
  #endif
  #ifdef USE_METAL
  col = col * (1.0 - 0.4 * uMetal) + metalSheen(albedo, nb, lit) * uBoost;
  #endif
  #ifdef USE_CAUSTICS
  // Svakere kaustikker jo dypere bunnen ligger enn standarddybden.
  float fade = exp(min(vPos.y + ${WATER_DEPTH.toFixed(2)}, 0.0) * 0.8);
  col += lit * causticLight(vPos, n, uTime, vPos.y < ${WATER_SURFACE.toFixed(2)}) * 0.24 * fade;
  #endif
  col += albedo * flashlightN(vWorld, nb);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Uniforms som deles av alle materialer i verdenen (oppdateres én gang per ramme). */
export function createSharedUniforms(flickColor, ambient = [0, 0, 0]) {
  return {
    uAmbient: { value: new THREE.Vector3(...ambient) }, // oversiktslyset (world/fill.js)
    uFill: { value: 0 },
    uFlick: { value: new THREE.Vector4(1, 1, 1, 1) },
    uFlickColor: { value: new THREE.Color().setRGB(...flickColor) },
    uTime: { value: 0 },
    uBoost: { value: 1 },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, // lysfargen (core/tints.js, world.setTint)
    ...FLASH, // lommelykten, felles for alle etasjene (world/flashlight.js)
    ...DETAIL, // strukturen av/på (world/relief.js)
    ...GRIME, // slitasjen etter stemningen (world/grime.js)
    ...REAL_WATER, // realistisk vann og kaustikk (world/water/realism.js)
    uGrimeZone: { value: 0 }, // og verdenens egen (Noclip-områdene, world.setGrime)
  };
}

function baseUniforms(shared) {
  const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  return Object.assign(u, shared);
}

/**
 * @param def { tex, size } fra temaet – eller { color } for en ensfarget flate – pluss
 *            valgfritt map2 ({ tex, size, split, trim }), base ({ h, color }), caustics (bool) og
 *            gloss ({ amount, grid } – blanke fliser, også i map2; krever glansuniformene i shared) og metal ({ amount, lamps }:
 *            blankt metall som speiler heisenes taklys, world/metal.js) og meadow (engen, world/meadow-patches.js)
 */
export function surfaceMaterial(def, shared, anisotropy) {
  const uniforms = baseUniforms(shared);
  const defines = {};
  if (def.color) {
    defines.USE_COLOR = '';
    uniforms.uColor = { value: new THREE.Color(def.color) };
  } else {
    uniforms.map = { value: getTexture(def.tex, anisotropy) };
    uniforms.uTexSize = { value: new THREE.Vector2(...def.size) };
    const relief = reliefUniforms(getRelief(def.tex, anisotropy), reliefStrength(def.tex));
    if (relief) {
      defines.USE_RELIEF = '';
      Object.assign(uniforms, relief);
    }
  }
  if (def.map2) {
    defines.USE_MAP2 = '';
    uniforms.map2 = { value: getTexture(def.map2.tex, anisotropy) };
    uniforms.uTex2Size = { value: new THREE.Vector2(...def.map2.size) };
    uniforms.uSplit = { value: def.map2.split };
    const r2 = reliefUniforms(getRelief(def.map2.tex, anisotropy), reliefStrength(def.map2.tex));
    if (r2) { defines.USE_RELIEF2 = ''; uniforms.relief2 = r2.relief; uniforms.uRelief2 = r2.uRelief; }
    if (def.map2.trim) {
      defines.USE_TRIM = '';
      uniforms.uTrimH = { value: def.map2.trim.h };
      uniforms.uTrimColor = { value: new THREE.Color(def.map2.trim.color) };
    }
  }
  if (def.base) {
    defines.USE_BASE = '';
    uniforms.uBaseH = { value: def.base.h };
    uniforms.uBaseColor = { value: new THREE.Color(def.base.color) };
  }
  if (def.caustics) defines.USE_CAUSTICS = '';
  if (def.meadow && !def.color) { // engen i landskapet: variasjon og blomsterflekker (world/meadow-patches.js)
    defines.USE_MEADOW = '';
    uniforms.uMeadowPatch = { value: meadowPatchTexture() };
  }
  if (def.metal) { // blankt metall i heisene (world/metal.js): uMetalLamps deles av heisens materialer
    defines.USE_METAL = '';
    uniforms.uMetal = { value: def.metal.amount };
    uniforms.uMetalLamps = def.metal.lamps;
  }
  const g1 = !def.color && def.gloss;
  const g2 = def.map2?.gloss;
  if ((g1 || g2) && shared.uLamps) {
    defines.USE_GLOSS = '';
    if (def.mirror && shared.uFloorMirror) defines.USE_FLOOR_MIRROR = '';
    // tilt: hvor skjevt hver flis ligger (world/gloss.js TILT); polerte gulv (kjøpesenteret) nesten ikke, ellers hopper speilbildet av
    // lampene fra flis til flis når man går.
    uniforms.uGloss = { value: new THREE.Vector3(g1?.amount ?? 0, g1?.grid ?? 1, g1?.tilt ?? TILT) };
    if (def.map2) uniforms.uGloss2 = { value: new THREE.Vector3(g2?.amount ?? 0, g2?.grid ?? 1, g2?.tilt ?? TILT) };
  }
  return new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader: SURFACE_FRAG, fog: true });
}

/** Gjør MeshData om til en BufferGeometry med lysattributter. */
export function toGeometry(data) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  g.setAttribute('aLight', new THREE.Float32BufferAttribute(data.light, 3));
  g.setAttribute('aFlick', new THREE.Float32BufferAttribute(data.flick, 4));
  if (data.ao?.length) g.setAttribute('aAo', new THREE.Float32BufferAttribute(data.ao, 1)); // lyskartene (world/lightmapper.js)
  g.setIndex(data.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(data.index, 1) : new THREE.Uint16BufferAttribute(data.index, 1));
  g.computeBoundingSphere();
  return g;
}
