// Ekte arkitekturglass for alle vinduer (gjennomsiktige og utsiktsvinduer):
// svakt bølget herdet glass-normal, organisk film-/smussmønster, ekte speiling av rommets
// taklamper (uLamps) som kruser seg over ruten, romspeiling fra sone-proben (ZONE_ENV) og Fresnel.
import * as THREE from 'three';
import { LAMP_STEP } from './lamp-map.js';
import { ZONE_ENV, ZONE_ENV_PARS } from '../view3d/zone-probe.js';

const NO_LAMPS = new THREE.DataTexture(new Uint8Array(4), 1, 1);
NO_LAMPS.needsUpdate = true;

export function glassSharedUniforms(shared) {
  return {
    uLamps: shared?.uLamps ?? { value: NO_LAMPS },
    uLampGrid: shared?.uLampGrid ?? { value: new THREE.Vector2(1, 1) },
    uLampHalf: shared?.uLampHalf ?? { value: new THREE.Vector2(0.3, 0.3) },
    uLampRound: shared?.uLampRound ?? { value: 0 },
    uLampColor: shared?.uLampColor ?? { value: new THREE.Color('#fff4df') },
    uTint: shared?.uTint ?? { value: new THREE.Color(1, 1, 1) },
    uFlick: shared?.uFlick ?? { value: new THREE.Vector4(1, 1, 1, 1) },
    uBoost: shared?.uBoost ?? { value: 1 },
    ...ZONE_ENV,
  };
}

export const WINDOW_REFL_PARS = /* glsl */ `
uniform sampler2D uLamps;
uniform vec2 uLampGrid, uLampHalf;
uniform float uLampRound, uBoost;
uniform vec3 uLampColor, uTint;
uniform vec4 uFlick;
${ZONE_ENV_PARS}

float wgHash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}
float wgNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(wgHash(i), wgHash(i + vec2(1.0, 0.0)), f.x),
    mix(wgHash(i + vec2(0.0, 1.0)), wgHash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec4 wgLampAt(vec2 xz) { return texture2D(uLamps, (floor(xz) + 0.5) / uLampGrid); }

vec3 wgLampRefl(vec3 p, vec3 N, vec3 R, float rough) {
  if (R.y < 0.02) return vec3(0.0);
  // Steg ut langs glassnormalen (0,6 m) så utgangspunktet alltid havner i rommet og ikke inne i vegg-/butikkfrontruten.
  vec2 from = p.xz + N.xz * 0.6;
  float h0 = wgLampAt(from).b * ${(255 * LAMP_STEP).toFixed(2)};
  if (h0 < 0.1) return vec3(0.0);
  float t = (h0 - p.y) / R.y;
  if (t <= 0.0 || t > 28.0) return vec3(0.0);
  vec2 hit = p.xz + R.xz * t;
  if (any(lessThan(hit, vec2(0.0))) || any(greaterThanEqual(hit, uLampGrid))) return vec3(0.0);
  vec4 lamp = wgLampAt(hit);
  if (lamp.r < 0.5) return vec3(0.0);
  for (int k = 1; k < 4; k++) if (wgLampAt(mix(from, hit, float(k) * 0.25)).a < 0.5) return vec3(0.0);
  vec2 cell = floor(hit);
  t = (lamp.b * ${(255 * LAMP_STEP).toFixed(2)} - p.y) / R.y;
  vec2 d = abs(p.xz + R.xz * t - cell - 0.5) / max(uLampHalf, vec2(0.05));
  float dist = uLampRound > 0.5 ? length(d) : max(d.x, d.y);
  float blur = (0.04 + t * (0.018 + rough)) / max(min(uLampHalf.x, uLampHalf.y), 0.05);
  float s = (1.0 - smoothstep(1.0 - blur, 1.0 + blur, dist)) / (1.0 + rough * 5.0);
  float g = floor(lamp.g * 255.0 + 0.5) - 1.0;
  if (g >= 0.0) s *= 0.04 + 0.96 * dot(uFlick, vec4(equal(vec4(g), vec4(0.0, 1.0, 2.0, 3.0))));
  return uLampColor * uTint * s * uBoost;
}

// Returnerer refleksjonsfarge (.rgb) og dekningsgrad (.a) over bakgrunnen/utsikten.
// fx (0..1): 1 for vanlig lett ujevnt vindusglass, ~0.18 for rent, flatt utstillingsvindu.
vec4 wgGlass(vec3 localPos, vec3 worldPos, vec3 N, vec2 uv, vec3 skyCol, float night, float fx) {
  vec3 V = normalize(cameraPosition - worldPos);
  float ndv = abs(dot(N, V));
  vec2 gp = vec2(localPos.x + localPos.z, localPos.y);

  // Svak bølging i herdet glass (roller-wave) + finere overflatekrusning.
  float w1 = wgNoise(gp * 1.45);
  float w2 = wgNoise(gp * 1.45 + vec2(0.18, 0.0));
  float w3 = wgNoise(gp * 1.45 + vec2(0.0, 0.18));
  float r1 = wgNoise(gp * 4.6 + 7.3) - 0.5;
  float r2 = wgNoise(gp * 4.6 + 19.1) - 0.5;
  vec3 T = normalize(vec3(-N.z, 0.0, N.x) + vec3(0.0001));
  vec3 Nw = normalize(N + (T * ((w2 - w1) * 0.16 + r1 * 0.045) + vec3(0.0, 1.0, 0.0) * ((w3 - w1) * 0.16 + r2 * 0.045)) * fx);
  vec3 R = reflect(-V, Nw);

  // Organisk film-/smussmønster og svake pussemerker på glasset.
  float smudge = wgNoise(gp * 2.2 + 3.1) * 0.52 + wgNoise(gp * 6.5 + 11.4) * 0.30 + wgNoise(vec2(gp.x * 13.0, gp.y * 1.8)) * 0.18;
  float blotch = smoothstep(0.38, 0.78, smudge) * fx;

  // Speiling av rommets egne taklamper: skarp kjerne + myk, ujevn glorie (som ekte glass).
  vec3 lampCore = wgLampRefl(localPos, N, R, 0.015 + blotch * 0.045);
  vec3 lampHalo = wgLampRefl(localPos, N, R, 0.085 + blotch * 0.13) * (0.42 + blotch * 0.55);
  vec3 lampHit = min(lampCore * 1.15 + lampHalo * 0.75, vec3(1.15)) * mix(0.28, 1.0, fx);

  // Romspeiling fra sone-proben (ZONE_ENV) eller myk interiørgradient.
  vec3 env = mix(skyCol * 0.45, skyCol * 0.95, clamp(R.y * 0.65 + 0.4, 0.0, 1.0));
  if (uEnvOn > 0.5) {
    vec3 probe = sampleZoneEnv(worldPos, R);
    env = mix(env, probe * 1.25, 0.72 + night * 0.22);
  }

  // Skrå lysglans + diskret støvkant helt mot karmen.
  float fres = 0.08 + 0.64 * pow(1.0 - ndv, 3.0);
  float streak = pow(max(0.0, sin(gp.x * 0.95 + gp.y * 1.7 + smudge * 1.2)), 18.0) * (0.09 + blotch * 0.07) * fx;
  vec2 dEdge = min(uv, 1.0 - uv);
  float edge = 1.0 - smoothstep(0.0, 0.06, min(dEdge.x, dEdge.y));
  float dust = edge * (0.45 + 0.55 * smudge) * mix(0.35, 1.0, fx);

  vec3 refl = env * (0.85 + blotch * 0.3) + vec3(0.92, 0.95, 1.0) * streak + lampHit;
  refl = mix(refl, skyCol * 0.65 + vec3(0.1), dust * 0.35);
  float lampAmt = clamp(max(lampHit.r, max(lampHit.g, lampHit.b)) * 0.85, 0.0, 0.85);
  float alpha = clamp(mix(0.09, 0.18, night) * mix(0.65, 1.0, fx) + fres * mix(0.36, 0.54, night) * mix(0.75, 1.0, fx) + blotch * 0.065 + dust * 0.14 + lampAmt, 0.05, 0.88);
  return vec4(min(refl, vec3(1.15)), alpha);
}
vec4 wgGlass(vec3 localPos, vec3 worldPos, vec3 N, vec2 uv, vec3 skyCol, float night) {
  return wgGlass(localPos, worldPos, N, uv, skyCol, night, 1.0);
}`;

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
uniform vec3 uSkyBot;
uniform float uNight, uFx;
varying vec3 vLocal, vWorld;
varying vec2 vUv;
${WINDOW_REFL_PARS}
void main() {
  // Flateshaderne (world/geometry.js) har bare normal-attributt på glatte rør: regn normalen fra dFdx/dFdy som i landscape-shader.js.
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(N, cameraPosition - vWorld) < 0.0) N = -N;
  gl_FragColor = wgGlass(vLocal, vWorld, N, vUv, uSkyBot, uNight, uFx);
}`;

const SKY_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uSkyBot;
uniform float uGain, uNight;
varying vec3 vLocal, vWorld;
varying vec2 vUv;
${WINDOW_REFL_PARS}
void main() {
  vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(N, cameraPosition - vWorld) < 0.0) N = -N;
  vec3 base = texture2D(uMap, vUv).rgb * uGain;
  vec4 glass = wgGlass(vLocal, vWorld, N, vUv, uSkyBot, uNight);
  gl_FragColor = vec4(mix(base, glass.rgb, glass.a), 1.0);
}`;

export function windowGlassMaterial(sky, shared, { clean = false } = {}) {
  const bot = new THREE.Color(sky.sky[1]);
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uSkyBot: { value: bot },
      uNight: { value: sky.sun ? 0 : 1 },
      uFx: { value: clean ? 0.16 : 1.0 },
      ...glassSharedUniforms(shared),
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  m.name = 'architecturalWindowGlass';
  return m;
}

/** Himmelsvinduer uten eget 3D-landskap (Level 0, supermarked, bibliotek m.fl.): samme glassrefleksjon som butikken. */
export function skyWindowMaterial(map, sky, theme, shared) {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uSkyBot: { value: new THREE.Color(sky.sky[1]) },
      uGain: { value: (sky.sun ? 1.05 : 0.55) / theme.exposure / (1 + theme.bloom * 0.5) },
      uNight: { value: sky.sun ? 0 : 1 },
      ...glassSharedUniforms(shared),
    },
    vertexShader: VERT,
    fragmentShader: SKY_FRAG,
  });
  m.name = 'skyWindowGlass';
  return m;
}
