// Skyggeleggerne for flatene med bakt lys (aLight + blinkekanaler aFlick), brukt av world/materials.js surfaceMaterial.
// Variasjonen i flatene (støyfelt, brutt gjentakelse, glans i streifvinkel): world/surface-vary.js. Vannet ligger i world/water/.
import { WATER_DEPTH, WATER_SURFACE } from '../core/level.js';
import { GLOSS_PARS } from './gloss.js';
import { METAL_PARS } from './metal.js';
import { SHINE_PARS, SHINE_APPLY, SMOOTH_VERT_PARS, SMOOTH_VERT, SMOOTH_FRAG } from './shine.js';
import { FLASH_PARS } from './flashlight.js';
import { FILL_PARS } from './fill.js';
import { RELIEF_PARS, TRIM_GLSL } from './relief.js';
import { GRIME_PARS } from './grime.js';
import { CAUSTIC } from './caustics.js';
import { LIGHTMAP } from './lightmap.js';
import { FLICK_PARS, flickLight } from './fire-tint.js';
import { MEADOW_GROUND } from './meadow-patches.js';
import { VARY_PARS } from './surface-vary.js';
import { WET_PARS, HEIGHT_FOG_FRAG } from './wet-fog.js';

export const VERT = /* glsl */ `
attribute vec3 aLight;
attribute vec4 aFlick;
${FLICK_PARS}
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
${SMOOTH_VERT_PARS}
void main() {
  vUv = uv;
  ${SMOOTH_VERT}
  vPos = position;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  #ifdef USE_LIGHTMAP
  vLmUv = aLmUv; // lyset hentes per punkt i lyskartet (world/lightmap.js)
  vAo = aAo;
  #endif
  // Også med lyskart: det glir inn over lyset i hjørnene (uLmMix, world/lightmapper.js), som da må være der.
  vLight = (aLight + ${flickLight('aFlick')}) * uTint; // lysfargen (core/tints.js)
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export const SURFACE_FRAG = /* glsl */ `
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
${FLICK_PARS}
#if !defined(USE_GLOSS) && !defined(USE_SHINE)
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
${VARY_PARS}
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
#if defined(USE_GLOSS) || defined(USE_SHINE)
#ifdef USE_GLOSS
uniform vec3 uGloss; // blankhet, fliser per teksturflate, hvor skjevt hver flis ligger (world/gloss.js)
#ifdef USE_MAP2
uniform vec3 uGloss2;
#endif
#endif
${GLOSS_PARS}
#endif
${SHINE_PARS}
#ifdef USE_METAL
${METAL_PARS}
#endif
#include <fog_pars_fragment>
${WET_PARS}
${CAUSTIC}
#ifdef USE_MEADOW
${MEADOW_GROUND}
#endif
#ifdef USE_POM
uniform float uPom;
// Ekte 3D-skjøt (Parallax Occlusion Mapping) mellom kvadratiske skumfliser: man ser ned i den smale sprekken.
float pomTileH(vec2 uv) {
  vec2 p = fract(uv * 4.0);
  vec2 d = min(p, 1.0 - p);
  const float bevel = 0.022;
  float edge = bevel - length(max(vec2(0.0), vec2(bevel) - d));
  return smoothstep(0.005, bevel, edge);
}
vec3 pomTrace(vec2 uv, vec2 size, vec3 n, vec3 pos, vec3 world) {
  vec2 dt1 = dFdx(uv), dt2 = dFdy(uv);
  vec3 dp1 = dFdx(pos), dp2 = dFdy(pos);
  vec3 p2 = cross(dp2, n), p1 = cross(n, dp1);
  vec3 T = p2 * dt1.x + p1 * dt2.x, B = p2 * dt1.y + p1 * dt2.y;
  if (dot(T, T) < 1e-20 || dot(B, B) < 1e-20) return vec3(uv, 1.0);
  vec3 V = normalize(cameraPosition - world);
  float vz = max(abs(dot(V, n)), 0.22);
  vec2 dir = vec2(dot(V, normalize(T)), dot(V, normalize(B))) / (vz * size) * uPom;
  vec2 cur = uv;
  float layer = 1.0, stepH = 1.0 / 12.0;
  vec2 dUv = dir * stepH;
  for (int i = 0; i < 12; i++) {
    if (pomTileH(cur) >= layer) break;
    cur -= dUv;
    layer -= stepH;
  }
  vec2 lo = cur, hi = cur + dUv;
  float hLo = layer, hHi = layer + stepH;
  for (int j = 0; j < 3; j++) {
    vec2 mid = (lo + hi) * 0.5;
    float hm = (hLo + hHi) * 0.5;
    if (pomTileH(mid) >= hm) { lo = mid; hLo = hm; } else { hi = mid; hHi = hm; }
  }
  return vec3(lo, clamp(hLo, 0.0, 1.0));
}
#endif
void main() {
  vec3 n = faceNormal(vPos, vWorld);
  #ifdef USE_COLOR
  vec3 albedo = uColor;
  #ifdef USE_WOOD_GRAIN
  // Malt treverk for stakittgjerder: loddrette årringer og svak nyanseforskjell per bord.
  vec2 wUv = abs(n.y) > 0.5 ? vPos.xz : abs(n.x) > 0.5 ? vPos.zy : vPos.xy;
  float plank = floor(wUv.x * 8.0);
  float grain = sin(wUv.x * 75.0 + sin(wUv.y * 5.0 + plank * 2.1) * 2.2) * 0.5 + 0.5;
  float streak = sin(wUv.x * 190.0 + wUv.y * 3.0 + plank * 5.7) * 0.5 + 0.5;
  albedo *= 0.91 + 0.06 * grain + 0.03 * streak + (fract(sin(plank * 91.7) * 43758.5) - 0.5) * 0.045;
  #endif
  #else
  #ifdef USE_TRIPLANAR
  vec2 uvMain = (abs(n.y) > 0.5 ? vPos.xz : abs(n.x) > 0.5 ? vPos.zy : vPos.xy) / uTexSize;
  vec3 albedo = texture2D(map, uvMain).rgb;
  #else
  vec2 uvMain = vUv / uTexSize;
  float pomShade = 1.0;
  #ifdef USE_POM
  if (uDetail > 0.5) {
    vec3 pom = pomTrace(uvMain, uTexSize, n, vPos, vWorld);
    uvMain = pom.xy;
    pomShade = mix(0.2, 1.0, smoothstep(0.0, 0.85, pom.z));
  }
  #endif
  #ifdef USE_HEX
  vec3 albedo = hexTap(map, uvMain).rgb; // gjentakelsen brutt opp (world/surface-vary.js)
  #elif defined(GRID_CELLS)
  vec3 albedo = gridTap(map, uvMain).rgb; // moiré-demping i rutenettet (world/surface-vary.js)
  #else
  vec3 albedo = texture2D(map, uvMain).rgb;
  #endif
  #endif
  #ifdef USE_MEADOW
  albedo = meadowGround(map, uvMain, albedo, vPos.xz, length(vWorld - cameraPosition)); // engen (world/meadow-patches.js)
  #endif
  #endif
  ${TRIM_GLSL}
  // Struktur (world/relief.js) og slitasje (world/grime.js) på både hovedflate og nedre veggfelt, men ikke på selve listene.
  vec3 nb = n;
  ${SMOOTH_FRAG}
  float shade = trimShade;
  #ifdef USE_POM
  shade *= pomShade;
  #endif
  #ifndef USE_COLOR
  bool onMain = !onTrim;
  bool onLower = false;
  #ifdef USE_MAP2
  onLower = !onTrim && vUv.y < uSplit;
  onMain = onMain && vUv.y >= uSplit;
  #endif
  #ifdef USE_RELIEF
  if (uDetail > 0.5) { // bare ensartede valg rundt prøvene (dFdx og teksturer); hvor den gjelder, velges etterpå
    vec3 bumped = reliefNormal(relief, uvMain, uTexSize, n, vPos, uRelief, true);
    float cavity = reliefCavity(relief, uvMain, uRelief, true);
    if (onMain) {
      nb = bumped;
      shade *= reliefShade(nb, n, vWorld) * cavity;
    }
  }
  #endif
  #ifdef USE_RELIEF2
  if (uDetail > 0.5) {
    vec3 bumped2 = reliefNormal(relief2, vUv / uTex2Size, uTex2Size, n, vPos, uRelief2, false);
    float cavity2 = reliefCavity(relief2, vUv / uTex2Size, uRelief2, false);
    if (onLower) {
      nb = bumped2;
      shade *= reliefShade(nb, n, vWorld) * cavity2;
    }
  }
  #endif
  #endif
  if (uDetail > 0.5 && !onTrim) {
    albedo *= macroTone(vPos, n) * microDetail(vPos, n, length(vWorld - cameraPosition));
    albedo = dustAndEdgeWear(albedo, vPos, n, nb);
  }
  albedo = grime(albedo, vPos, n, vUv);
  float wet = uDetail > 0.5 ? surfaceWetness(vPos, n) : 0.0;
  albedo = wetAlbedo(albedo, wet);
  vec3 lit = vLight;
  #ifdef USE_LIGHTMAP
  vec4 la = texture2D(lmA, vLmUv), lb = texture2D(lmB, vLmUv);
  la = la * la * ${LIGHTMAP.RANGE.toFixed(1)};
  lb = lb * lb * ${LIGHTMAP.RANGE.toFixed(1)};
  lit = mix(vLight, (la.rgb + ${flickLight('vec4(la.a, lb.rgb)')}) * vAo * uTint, uLmMix);
  #endif
  vec3 col = albedo * withFill(lit) * uBoost * shade;
  #ifdef USE_GLOSS
  vec2 glossUv = vUv / uTexSize * uGloss.y;
  float uneven = uDetail > 0.5 ? macroGloss(vPos, n) : 1.0; // glansen litt ujevn (world/surface-vary.js)
  float glossy = uGloss.x * uneven;
  float tilt = uGloss.z;
  #ifdef USE_MAP2
  if (vUv.y < uSplit) {
    glossUv = vUv / uTex2Size * uGloss2.y;
    glossy = uGloss2.x * uneven;
    tilt = uGloss2.z;
  }
  #endif
  col += gloss(glossUv, glossy, lit, tilt) * uBoost;
  #endif
  #ifdef USE_METAL
  col = col * (1.0 - 0.4 * uMetal) + metalSheen(albedo, nb, lit) * uBoost;
  #endif
  #ifdef USE_SHEEN
  if (uDetail > 0.5 && !onTrim) col += sheen(albedo, withFill(lit), nb, vWorld) * uBoost; // tepper i streifvinkel
  #endif
  ${SHINE_APPLY}
  #ifdef USE_CAUSTICS
  // Svakere kaustikker jo dypere bunnen ligger enn standarddybden.
  float fade = exp(min(vPos.y + ${WATER_DEPTH.toFixed(2)}, 0.0) * 0.8);
  col += lit * causticLight(vPos, n, uTime, vPos.y < ${WATER_SURFACE.toFixed(2)}) * 0.24 * fade;
  #endif
  col += albedo * flashlightN(vWorld, nb);
  col += wetSpecular(vWorld, mix(nb, n, wet * 0.75), lit, wet) * uBoost;
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  ${HEIGHT_FOG_FRAG}
}`;
