// Vannshader: speiling (Reflector), lysbrytning (Refractor), dybdeavhengig farge og
// rolige bølger som sum av sinusbølger, pluss ringer der spilleren vasser og plasker
// (world/ripples.js). USE_DETAIL legger til flere små bølger (glitring); realistisk vann (uRealWater) er i
// world/water/realism.js. Uten USE_RT faller den
// tilbake til en enkel, gjennomsiktig flate (for svake maskiner).
import { RIPPLES, RIPPLE_SPEED } from '../ripples.js';
import { FLASH_PARS } from '../flashlight.js';
import { FILL_PARS } from '../fill.js';
import { REAL_WATER_PARS, REAL_WATER_RT } from './realism.js';
import { SWELL_GLSL } from '../swell.js';
import { HULL_BINS, HULL_SHAPE } from '../sea-boat.js';
import { FLICK_PARS, flickLight } from '../fire-tint.js';

export const WATER_VERT = /* glsl */ `
attribute vec3 aLight;
attribute vec4 aFlick;
attribute float aEdge;
${FLICK_PARS}
uniform vec3 uTint;
uniform mat4 uReflectMatrix;
uniform mat4 uRefractMatrix;
uniform float uSwell; // dønningene (world/swell.js): amplitude i meter, 0 = flatt
uniform float uSwellScale; // hvor mange ganger lengre bølgene er (havet: SWELL.SEA.SCALE)
uniform float uWild; // kryssbølger (Wildness, 0..1)
uniform float uTime;
varying vec4 vRefl;
varying vec4 vRefr;
varying vec3 vWorld;
varying vec3 vLight;
varying float vEdge;
#include <fog_pars_vertex>
${SWELL_GLSL}
void main() {
  // Lokalt XY-plan med normal +Z (= opp i verden): dønningene løfter flaten langs z, dempet ved kanten (aEdge).
  vec3 p = position;
  if (uSwell > 0.0) p.z += uSwell * aEdge * swellHeight((modelMatrix * vec4(position, 1.0)).xz / uSwellScale, uTime / sqrt(uSwellScale), uWild);
  vec4 world = modelMatrix * vec4(p, 1.0);
  vWorld = world.xyz;
  vRefl = uReflectMatrix * vec4(p, 1.0);
  vRefr = uRefractMatrix * vec4(p, 1.0);
  vLight = (aLight + ${flickLight('aFlick')}) * uTint; // lysfargen (core/tints.js)
  vEdge = aEdge;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export const WATER_FRAG = /* glsl */ `
${FLASH_PARS}
${FILL_PARS}
uniform sampler2D tReflection;
uniform sampler2D tRefraction;
uniform sampler2D tRefractionDepth;
uniform mat4 uRefractWorld;
uniform float uSimpleDepth;
uniform float uTime;
uniform float uBoost;
uniform float uMirror;
uniform float uWave;
uniform float uWaveStrength;
uniform vec3 uTint;
uniform vec3 uAbsorb;
uniform vec4 uRipples[${RIPPLES}];
uniform float uSwell;
uniform float uSwellScale;
uniform float uWild;
uniform vec3 uGlow; // lys under vann (Pool Day: kontrollbordet), 0 = av
uniform vec4 uHull; // båten på havet (world/sea-world.js): midten (x, z) og fram (sin, cos yaw) – vannet inne i skroget tegnes ikke
uniform float uHullLen; // halve lengden (0 = ingen båt)
uniform vec4 uHullY; // kjølen (y i verden), den laveste høyden formen er målt i (over kjølen), avstanden mellom høydene, antall høyder
uniform vec2 uHullTilt; // sin stamping, sin rulling: hvor høyt på skroget vannet står, endres langs og på tvers
uniform float uHullW[${HULL_SHAPE.LEVELS * (HULL_BINS + 1)}]; // halve bredden per høyde, fra akterenden til baugen (world/sea-boat.js hullShape)
float hullWidth(int level, int bin) { return uHullW[level * ${HULL_BINS + 1} + bin]; }
varying vec4 vRefl;
varying vec4 vRefr;
varying vec3 vWorld;
varying vec3 vLight;
varying float vEdge;
#include <fog_pars_fragment>
${REAL_WATER_PARS}
${SWELL_GLSL}
#ifdef USE_RT
${REAL_WATER_RT}
#endif

// Helning (gradient) av én sinusbølge med retning d, bølgelengde len og amplitude amp.
vec2 wave(vec2 p, vec2 d, float len, float speed, float amp, float t) {
  float k = 6.2831853 / len;
  return d * (amp * k * cos(k * (dot(d, p) - speed * t)));
}

vec2 waveSlope(vec2 p, float t) {
  vec2 g = wave(p, vec2(0.8, 0.6), 2.4, 0.30, 0.012, t);
  g += wave(p, vec2(-0.555, 0.832), 1.5, 0.24, 0.009, t);
  g += wave(p, vec2(0.148, -0.989), 0.85, 0.20, 0.006, t);
  g += wave(p, vec2(-0.906, -0.423), 0.45, 0.15, 0.0035, t);
  g += wave(p, vec2(0.968, -0.25), 0.27, 0.11, 0.002, t);
#ifdef USE_DETAIL
  g += wave(p, vec2(0.36, 0.933), 0.17, 0.08, 0.0014, t);
  g += wave(p, vec2(-0.707, 0.707), 0.11, 0.06, 0.0009, t);
  g += wave(p, vec2(0.6, -0.8), 0.07, 0.05, 0.0006, t);
#endif
  return g;
}

// Ringene: en bølgefront (noen få bølger tykk) som brer seg utover og dør ut. r = [x, z, alder, styrke].
vec2 rippleSlope(vec2 p) {
  vec2 g = vec2(0.0);
  for (int k = 0; k < ${RIPPLES}; k++) {
    vec4 r = uRipples[k];
    if (r.w <= 0.0) continue;
    vec2 d = p - r.xy;
    float dist = length(d) + 1e-4;
    float x = dist - r.z * ${RIPPLE_SPEED.toFixed(2)};
    float env = exp(-x * x * 5.0) * exp(-r.z * 1.2) * r.w / (1.0 + dist * 1.2);
    g += (d / dist) * cos(x * 17.0) * env * 0.6;
  }
  float l = length(g);
  return l > 0.35 ? g * (0.35 / l) : g; // et kraftig plask blir ikke voldsomt
}

void main() {
  if (uHullLen > 0.0) {
    vec2 d = vWorld.xz - uHull.xy;
    float ahead = dot(d, uHull.zw);
    float side = d.x * uHull.w - d.y * uHull.z; // til babord
    float t = (ahead / uHullLen * 0.5 + 0.5) * ${HULL_BINS}.0; // fra akterenden (0) til baugen
    if (t > 0.0 && t < ${HULL_BINS}.0) {
      // Hvor høyt over kjølen vannet står her: i en bølgedal lavere, der skroget er smalere.
      float h = vWorld.y - uHullY.x + ahead * uHullTilt.x - side * uHullTilt.y;
      float l = clamp((h - uHullY.y) / uHullY.z, 0.0, uHullY.w - 1.001);
      int li = int(floor(l));
      int i = int(floor(t));
      float lo = mix(hullWidth(li, i), hullWidth(li, i + 1), fract(t));
      float hi = mix(hullWidth(li + 1, i), hullWidth(li + 1, i + 1), fract(t));
      if (abs(side) < mix(lo, hi, fract(l)) - 0.03) discard; // litt innenfor skroget
    }
  }
  // Plask og bevegelse lager alltid ringer, også når bakgrunnsbølgene er satt til 0 %.
  vec2 ripple = rippleSlope(vWorld.xz);
  vec2 slope = ripple + (uSwell > 0.0 ? swellGrad(vWorld.xz / uSwellScale, uTime / sqrt(uSwellScale), uWild) * uSwell * vEdge / uSwellScale : vec2(0.0)); // dønningene (world/swell.js)
  if (uWaveStrength > 0.0) {
    float chop = 1.0 + uWild * 0.75;
    vec2 sines = waveSlope(vWorld.xz, uTime) * uWave * uWaveStrength * chop;
    // Realistisk: mest støy (world/water/realism.js), litt av sinusbølgene igjen for de rolige dønningene.
    slope += uRealWater > 0.5 ? sines * 0.35 + realSlope(vWorld.xz, uTime) * uWave * uWaveStrength * 4.0 * chop : sines;
  }
  vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 V = normalize(cameraPosition - vWorld);
  // Sett nedenfra (under vann): Snells vindu rett over med lys fra hallen, og blågrønn totalrefleksjon i skrå vinkler.
  if (!gl_FrontFacing) {
    vec3 Nu = -N;
    float up = clamp(dot(Nu, V), 0.0, 1.0);
    float snell = smoothstep(0.30, 0.72, up);
    vec3 bright = (vLight * 1.15 + uGlow * 0.85 + vec3(0.10, 0.22, 0.24)) * uBoost;
    vec3 tir = uTint * withFill(vLight) * 0.6 * uBoost + uGlow * 0.4;
    float rim = pow(1.0 - up, 2.4) * 0.32;
    vec3 under = mix(tir, bright, snell) + vec3(0.18, 0.56, 0.62) * rim;
    gl_FragColor = vec4(under, mix(0.86, 0.36, snell));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    return;
  }
  // Schlick-Fresnel, litt forsterket (eksponent 4) for den speilblanke bassengfølelsen.
  float fresnel = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
  vec2 offset = (N.xz + ripple * 4.0) * vEdge;
  // Enkel modus: jevn vannhinne. Høy kvalitet: avstanden til flaten man faktisk ser,
  // ikke dybden rett under vannvertexen (som ga et mørkt rektangel i vannspeilet).
  float path = uSimpleDepth / max(V.y, 0.12);
#ifdef USE_RT
  vec2 refractUv = clamp(vRefr.xy / vRefr.w - offset * 0.05, vec2(0.0), vec2(1.0));
  float depth = texture2D(tRefractionDepth, refractUv).r;
  vec4 hit = uRefractWorld * vec4(refractUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  path = 50.0; // ingen synlig bunn / bakgrunn: ugjennomsiktig vann, uten ugyldig divisjon
  float below = 0.0; // hvor dypt under flaten det man ser ligger (m)
  if (depth < 1.0 && abs(hit.w) > 0.000001) {
    vec3 bottom = hit.xyz / hit.w;
    vec3 ray = bottom - cameraPosition;
    float submerged = clamp((vWorld.y - bottom.y) / max(cameraPosition.y - bottom.y, 0.001), 0.0, 1.0);
    path = min(length(ray) * submerged, 50.0);
    below = max(vWorld.y - bottom.y, 0.0);
  }
#endif
  vec3 trans = exp(-uAbsorb * path);
  vec3 scatter = uTint * withFill(vLight) * uBoost + flashBeam(vWorld) * 0.3 + uGlow; // lommelykten og lyset under vann

#ifdef USE_RT
  #ifdef FOG_EXP2
  // Speil- og brytningsbildet har allerede tåke; bare vannets egen farge tåkelegges her.
  scatter = mix(scatter, fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
  #endif
  vec4 fc = vRefl;
  fc.xy += offset * 0.05 * fc.w;
  vec3 seen = texture2D(tRefraction, refractUv).rgb;
  vec3 mirrored = texture2DProj(tReflection, fc).rgb;
  vec3 glint = vec3(0.0);
  if (uRealWater > 0.5) {
    vec2 bend = (N.xz + ripple * 2.0) * vEdge;
    seen = realRefraction(bend, below);
    mirrored = realReflection(bend);
    glint = flashGlint(N, V);
  }
  vec3 body = seen * trans + scatter * (1.0 - trans) + uGlow * trans * 0.7; // lyset under vann lyser opp bunnen også
  vec3 above = mix(scatter * 0.6, mirrored, uMirror);
  gl_FragColor = vec4(mix(body, above, fresnel) + glint, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
#else
  float opacity = 1.0 - dot(trans, vec3(0.3333));
  vec3 col = mix(scatter, scatter * 0.6 + vLight * 0.25, fresnel);
  gl_FragColor = vec4(col, clamp(opacity + fresnel * 0.5, 0.25, 0.95));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
#endif
}`;
