// Sluttpasset (view3d/postfx.js, grafikkplanens fase 1): fra lineært HDR-lys til det skjermen viser, i ett pass –
// eksponering og tonekurve (core/tone-curve.js, samme regning der), sRGB, fargebehandlingen per tema og stemning
// (core/grades.js applyGrade), kromatisk aberrasjon, VHS, vignett, filmkorn og til slutt triangulær dithering, så
// mørke gradienter og tåke ikke får bånd i 8 biter. Med SMAA deles passet i to (FILM før SMAA, FINISH etter), siden
// SMAA vil ha det tonemappede bildet og ellers glatter ut kornet.
// Tilfeldighetene er en heltallshash (PCG, Jarzynski og Olano 2020), ikke fract(sin(…)), som gir et synlig
// gittermønster ved store pikselkoordinater på noen skjermkort.
import * as THREE from 'three';
import { DEPTH_PARS, AO_PARS } from './ao-shader.js';
import { SUNBEAMS_PARS } from './sunbeams-shader.js';

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const fragmentShader = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform sampler2D tBloom; // gløden (view3d/bloom-edge.js), i halv oppløsning
  uniform float uBloomOn;
  uniform float uTime, uGrain, uVignette, uAberration, uVhs, uSat, uContrast, uExposure, uCurve, uFilmGain, uFilmS;
  uniform vec3 uLift, uGain;
  uniform vec2 uRes;
  varying vec2 vUv;

  uint pcg(uint v) {
    uint s = v * 747796405u + 2891336453u;
    uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
    return (w >> 22u) ^ w;
  }
  float hash(uint a, uint b, uint c) { return float(pcg(a ^ pcg(b ^ pcg(c)))) * (1.0 / 4294967295.0); }

  #ifdef FILM
  vec3 encodeSrgb(vec3 x) {
    return mix(pow(x, vec3(1.0 / 2.4)) * 1.055 - 0.055, x * 12.92, vec3(lessThanEqual(x, vec3(0.0031308))));
  }
  float encode1(float x) { return x <= 0.0031308 ? x * 12.92 : 1.055 * pow(x, 1.0 / 2.4) - 0.055; }
  float decode1(float y) { return y <= 0.04045 ? y / 12.92 : pow((y + 0.055) / 1.055, 2.4); }

  vec3 neutralCurve(vec3 c) { // Khronos PBR Neutral, som three.js NeutralToneMapping
    float x = min(c.r, min(c.g, c.b));
    c -= x < 0.08 ? x - 6.25 * x * x : 0.04;
    float peak = max(c.r, max(c.g, c.b));
    const float start = 0.76;
    if (peak < start) return c;
    const float d = 1.0 - start;
    float newPeak = 1.0 - d * d / (peak + d - start);
    c *= newPeak / peak;
    float g = 1.0 - 1.0 / (0.15 * (peak - newPeak) + 1.0);
    return mix(c, vec3(newPeak), g);
  }

  vec3 filmCurve(vec3 c) { // fargebevarende: kurven på luminansen (core/tone-curve.js film)
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    if (lum <= 1e-6) return vec3(0.0);
    float x = lum * uFilmGain;
    float y = encode1(clamp(x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0));
    float out1 = decode1(mix(y, y * y * (3.0 - 2.0 * y), uFilmS));
    vec3 o = c * (out1 / lum);
    float peak = max(o.r, max(o.g, o.b));
    if (peak > 1.0) o = mix(o, vec3(out1), (peak - 1.0) / max(1e-6, peak - out1));
    return o;
  }

  #if defined(AO) || defined(BEAMS)
  ${DEPTH_PARS}
  #endif
  #ifdef AO
  ${AO_PARS}
  #endif
  #ifdef BEAMS
  ${SUNBEAMS_PARS}
  #endif

  // Lineært HDR inn, ferdig fargebehandlet sRGB ut (0–1). Kontaktskyggen (view3d/ao-pass.js) og solstråler før tonekurven.
  vec3 graded(vec2 uv) {
    vec3 c = max(texture2D(tDiffuse, uv).rgb + texture2D(tBloom, uv).rgb * uBloomOn, 0.0) * uExposure;
    #ifdef AO
    c *= multiBounceAO(aoAt(uv), c);
    #endif
    #ifdef BEAMS
    c += sunbeamsAt(uv);
    #endif
    c = encodeSrgb(clamp(uCurve > 0.5 ? filmCurve(c) : neutralCurve(c), 0.0, 1.0));
    c = c * uGain + uLift * (1.0 - c); // core/grades.js applyGrade
    float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
    return clamp((mix(vec3(luma), c, uSat) - 0.5) * uContrast + 0.5, 0.0, 1.0);
  }
  #else
  vec3 graded(vec2 uv) { return texture2D(tDiffuse, uv).rgb; }
  #endif

  void main() {
    #ifndef FINISH
    gl_FragColor = vec4(graded(vUv), 1.0);
    #else
    uvec2 px = uvec2(gl_FragCoord.xy);
    vec2 uv = vUv;
    uint tick = uint(floor(uTime * 24.0));
    if (uVhs > 0.5) {
      // Svak vidvinkel-tønneforvrengning (90-talls håndkamera) + horisontal båndjitter.
      vec2 p = uv - 0.5;
      float r2 = dot(p, p);
      uv = 0.5 + p * (1.0 + 0.068 * r2);
      uint line = uint(floor(uv.y * 240.0));
      uv.x += sin(uv.y * 180.0 + uTime * 6.0) * 0.0007 + (hash(line, tick, 1u) - 0.5) * 0.0016;
    }
    vec2 dir = uv - 0.5;
    float ab = uAberration * (1.0 + uVhs * 2.5);
    bool outOfBounds = uVhs > 0.5 && (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0))));
    vec3 col = outOfBounds ? vec3(0.0) : graded(uv);
    if (!outOfBounds && ab > 0.0) {
      col.r = graded(uv + dir * ab).r;
      col.b = graded(uv - dir * ab).b;
    }
    if (uVhs > 0.5) {
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, 0.78) * vec3(1.03, 1.0, 0.94);
      col *= 0.93 + 0.07 * sin(uv.y * uRes.y * 1.6);
      col += (hash(px.y, tick, 2u) - 0.5) * 0.03;
    }
    float vig = smoothstep(0.85, 0.25, length(dir * vec2(1.0, 0.9)));
    col *= mix(1.0, vig, uVignette);
    col += (hash(px.x, px.y, uint(floor(uTime * 60.0))) - 0.5) * uGrain; // følger simuleringstiden: står stille på pause
    // Triangulær dithering over ett 8-bitstrinn: to jevne tall trukket fra hverandre. Fast per piksel (ikke per bilde),
    // så et bilde som står stille (pause, uendret simuleringstid) er helt likt fra bilde til bilde og ikke flimrer.
    col += (hash(px.x, px.y, 7919u) - hash(px.y, px.x, 104729u)) / 255.0;
    gl_FragColor = vec4(col, 1.0);
    #endif
  }`;

/** Uniformene, delt mellom passene (setLook setter dem én gang for begge). */
export function filmUniforms() {
  return {
    tDiffuse: { value: null },
    tBloom: { value: null },
    uBloomOn: { value: 0 },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uExposure: { value: 1 },
    uCurve: { value: 0 }, // 0 = neutral, 1 = film (core/tone-curve.js)
    uFilmGain: { value: 1 },
    uFilmS: { value: 0 },
    uGrain: { value: 0.06 },
    uVignette: { value: 0.6 },
    uAberration: { value: 0.0025 },
    uVhs: { value: 0 },
    // Fargebehandlingen (core/grades.js): løft i skyggene, forsterkning i høylysene, metning og kontrast.
    uLift: { value: new THREE.Vector3(0, 0, 0) },
    uGain: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1 },
    uContrast: { value: 1 },
    // Kontaktskyggen (AO) og volumetriske solstråler (BEAMS): dybden i scenebufferet, AO i halv og stråler i kvart.
    tDepth: { value: null },
    tAO: { value: null },
    tBeams: { value: null },
    uHalf: { value: new THREE.Vector2(1, 1) },
    uQuarter: { value: new THREE.Vector2(1, 1) },
    uBeamColor: { value: new THREE.Vector3(1.0, 0.92, 0.78) },
    uNear: { value: 0.05 },
    uFar: { value: 500 },
  };
}

/** Definisjonene: FILM (tonekurve og fargebehandling), FINISH (resten), AO og BEAMS (bare med FILM). */
export function filmDefines({ film = true, finish = true, ao = false, beams = false } = {}) {
  const defines = {};
  if (film) defines.FILM = 1;
  if (finish) defines.FINISH = 1;
  if (film && ao) defines.AO = 1;
  if (film && beams) defines.BEAMS = 1;
  return defines;
}

/** Materialet for ett pass: film (tonekurve og fargebehandling), finish (resten) eller begge. */
export function filmMaterial(uniforms, opts = {}) {
  const defines = filmDefines(opts);
  return new THREE.ShaderMaterial({ uniforms, defines, vertexShader, fragmentShader, depthTest: false, depthWrite: false });
}
