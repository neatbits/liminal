// Lavt drivende skydekke / tåkeslør mellom tårnene i betongbyen (world/flight-city-extras.js):
// ~32 myke, gjennomsiktige skyflak i flere høydebånd som glir sakte med vinden gjennom bykløften
// (merkbar fra balkonger, terrasser, L43, L88, L98 og når man ser opp fra gateplan).
import * as THREE from 'three';
import { CITY_HAZE, cityDaylight, cityFog } from './flight-city.js';

const COUNT = 32;
const SPAN = 260; // m: bredden flakene driver over før de ruller rundt
const SPEED = 1.6; // m/s: rolig høydevind

function hash(a, b) {
  let h = Math.imul(a | 0, 2654435761) ^ Math.imul(b | 0, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

const VERT = /* glsl */ `
attribute vec3 aAnchor;
attribute vec2 aCorner;
attribute float aSeed;
uniform float uTime, uSpan, uSpeed;
uniform vec2 uCentre;
varying vec2 vUv;
varying float vSeed, vDist;
void main() {
  vUv = aCorner * 0.5 + 0.5;
  vSeed = aSeed;
  float drift = mod(aAnchor.x - uCentre.x + uTime * uSpeed * (0.7 + 0.6 * fract(aSeed * 13.7)) + uSpan * 0.5, uSpan) - uSpan * 0.5;
  vec3 pos = vec3(uCentre.x + drift, aAnchor.y, aAnchor.z) + position;
  vec4 worldPos = modelMatrix * vec4(pos, 1.0);
  vDist = length(worldPos.xyz - cameraPosition);
  vec4 mvPosition = viewMatrix * worldPos;
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity, uTime;
varying vec2 vUv;
varying float vSeed, vDist;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 c = vUv * 2.0 - 1.0;
  float r = length(c * vec2(0.85, 1.25));
  float n = vnoise(vUv * 3.4 + vec2(vSeed * 19.0 + uTime * 0.018, vSeed * 7.0)) * 0.65
          + vnoise(vUv * 7.2 - vec2(uTime * 0.025, vSeed * 11.0)) * 0.35;
  float mask = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.45);
  float nearFade = smoothstep(8.0, 28.0, vDist);
  float farFade = 1.0 - smoothstep(130.0, 240.0, vDist);
  float alpha = mask * nearFade * farFade * uOpacity;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(uColor, alpha);
}`;

/** Bygger { mesh, update(time), dispose() } for drivende sky-/tåkeslør mellom tårnene. */
export function createCityMist(city, sky) {
  const [cx, cz] = city.centre ?? [0, 0];
  const atStreet = city.ground >= -5; // gateplan: skyene svever høyt oppe mellom tårnene
  const baseY = atStreet ? 22 : -18;
  const bandH = atStreet ? 58 : 48;

  const pos = [];
  const anchors = [];
  const corners = [];
  const seeds = [];
  const index = [];

  for (let i = 0; i < COUNT; i++) {
    const k = [1, 2, 3, 4, 5, 6].map((s) => hash(i * 23 + s, 7907 + s * 19));
    const ax = cx + (k[0] - 0.5) * SPAN;
    const az = cz + (k[1] - 0.5) * SPAN;
    const ay = baseY + k[2] * bandH;
    const w = 28 + 34 * k[3];
    const d = 16 + 22 * k[4];
    const tilt = (k[5] - 0.5) * 0.24; // svak helning så de synes både nedenfra og i øyehøyde
    const ang = k[0] * Math.PI;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const base = i * 4;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [ux, uz] of pts) {
      const lx = ux * w * 0.5;
      const lz = uz * d * 0.5;
      const rx = lx * ca - lz * sa;
      const rz = lx * sa + lz * ca;
      const ry = uz * d * 0.5 * Math.sin(tilt);
      pos.push(rx, ry, rz);
      anchors.push(ax, ay, az);
      corners.push(ux, uz);
      seeds.push(k[5]);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aAnchor', new THREE.Float32BufferAttribute(anchors, 3));
  geo.setAttribute('aCorner', new THREE.Float32BufferAttribute(corners, 2));
  geo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));
  geo.setIndex(index);

  const dusk = cityDaylight(sky);
  const fogRgb = cityFog(sky);
  const color = new THREE.Color(CITY_HAZE).multiply(new THREE.Color(fogRgb[0], fogRgb[1], fogRgb[2]));
  // Litt lysere enn tårnene i skumring og dag, mørkere disblå om natta.
  color.lerp(new THREE.Color('#dfe4ec'), 0.16 * (1 - dusk.night));

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSpan: { value: SPAN },
      uSpeed: { value: SPEED },
      uCentre: { value: new THREE.Vector2(cx, cz) },
      uColor: { value: color },
      uOpacity: { value: 0.17 - 0.05 * dusk.night },
    },
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'cityMist';
  mesh.frustumCulled = false;
  mesh.userData.noClip = true;

  return {
    mesh,
    update(time) {
      mat.uniforms.uTime.value = time;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
