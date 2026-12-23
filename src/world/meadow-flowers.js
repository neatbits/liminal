// Blomstene i engen (world/meadow-grass.js): en tynn stilk og et lite hode som vender opp og litt til siden, med kronbladene
// skåret ut i shaderen. Hvilke blomster som står hvor, følger flekkene i world/meadow-patches.js: tepper av hvite prestekrager og
// lilla engkarse, gule smørblomster litt overalt, rosa kløver og blå blåklokker i sjeldnere flekker. Lenger unna enn uReach
// er de bare flekker i bakketeksturen. Instansene og plassen rundt kameraet: world/meadow-glsl.js.
import * as THREE from 'three';
import { COVER_VERT, COVER_FRAG_PARS } from './meadow-glsl.js';
import { scatter } from './meadow-instances.js';

const FLOWERS = { tile: 40, reach: [13, 19.5], perM2: 14 }; // ≈ 22 000 plasser, de fleste tomme utenfor flekkene

/** Stilken (4 hjørner, aPart 0) og hodet: en vifte med 8 hjørner rundt midten (aPart 1, xz = -1–1 i planet). */
function flowerGeometry() {
  const pos = [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, 0, 1, 0];
  const part = [0, 0, 0, 0, 1];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    pos.push(Math.cos(a) * 1.08, 1, Math.sin(a) * 1.08); // litt utenfor, så kronbladene får plass
    part.push(1);
  }
  const index = [0, 1, 2, 0, 2, 3];
  for (let k = 0; k < 8; k++) index.push(4, 5 + k, 5 + ((k + 1) % 8));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setIndex(index);
  return g;
}

const FLOWER_VERT = /* glsl */ `
${COVER_VERT}
attribute float aPart;
varying vec3 vColor;
varying vec2 vDisc;
varying float vHead;
varying float vKind;
#include <fog_pars_vertex>
void main() {
  float keep;
  vec2 p = coverPlace(keep);
  vec2 g = coverGround(p);
  keep *= smoothstep(0.56, 0.7, g.y);
  vec4 m = meadowPatch(p);
  // Hvor mange som står her, og hvilken (vektet etter flekkene).
  float white = m.x * 1.0, yellow = m.y * 0.22, pink = m.z * 0.3, blue = m.z * m.y * 0.12;
  float total = white + yellow + pink + blue;
  keep *= step(aRand.y * 1.5, total);
  float pick = aRand.x * total;
  float kind = pick < white ? (aRand.w < 0.55 ? 0.0 : 1.0) : pick < white + yellow ? 2.0 : pick < white + yellow + pink ? 3.0 : 4.0;
  float stem = (kind < 1.5 ? mix(0.32, 0.62, aRand.z) : mix(0.22, 0.46, aRand.z)) * keep;
  float radius = (kind == 0.0 ? 0.03 : kind == 1.0 ? 0.024 : kind == 2.0 ? 0.026 : kind == 3.0 ? 0.022 : 0.02) * step(0.001, keep);
  float yaw = aRand.w * 6.2831853 + aRand.x * 11.0;
  vec2 across = vec2(cos(yaw), sin(yaw)), side = vec2(-across.y, across.x);
  vec2 bend = (side * (aRand.z - 0.5) * 0.4 + coverWind(p)) * stem;
  vec3 top = vec3(p.x + bend.x, g.x - 0.02 + stem, p.y + bend.y);
  vec3 pos;
  if (aPart < 0.5) {
    float t = position.y;
    pos = vec3(p.x + across.x * position.x * 0.006 + bend.x * t * t, g.x - 0.02 + stem * t, p.y + across.y * position.x * 0.006 + bend.y * t * t);
    vColor = mix(vec3(0.03, 0.06, 0.015), vec3(0.1, 0.2, 0.04), t);
  } else {
    // Hodet: vender opp, vippet 25–50° mot siden (side).
    float tilt = mix(0.45, 0.85, aRand.y);
    vec3 u = vec3(across.x, 0.0, across.y), v = vec3(side.x * cos(tilt), sin(tilt), side.y * cos(tilt));
    pos = top + (u * position.x + v * position.z) * radius;
    vColor = kind == 0.0 ? vec3(0.86, 0.85, 0.8) : kind == 1.0 ? vec3(0.62, 0.52, 0.8) : kind == 2.0 ? vec3(0.92, 0.6, 0.02)
      : kind == 3.0 ? vec3(0.66, 0.22, 0.38) : vec3(0.22, 0.3, 0.85);
  }
  vDisc = position.xz;
  vHead = aPart;
  vKind = kind;
  vLight = coverLight(p);
  vWorld = (modelMatrix * vec4(pos, 1.0)).xyz;
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FLOWER_FRAG = /* glsl */ `
${COVER_FRAG_PARS}
varying vec3 vColor;
varying vec2 vDisc;
varying float vHead;
varying float vKind;
void main() {
  vec3 albedo = vColor;
  if (vHead > 0.5) {
    float r = length(vDisc), a = atan(vDisc.y, vDisc.x);
    float kind = floor(vKind + 0.5); // interpolert: kan komme som 0,9999, og da passet ingen av sammenligningene
    // Kronbladene: prestekrage (mange smale), engkarse (fire), smørblomst (fem runde), kløver (en rund dott), blåklokke (fem).
    float edge = kind == 0.0 ? 0.62 + 0.38 * pow(abs(cos(a * 6.5)), 0.6)
      : kind == 1.0 ? 0.4 + 0.6 * pow(abs(cos(a * 2.0)), 0.8)
      : kind == 2.0 ? 0.62 + 0.38 * abs(cos(a * 2.5))
      : kind == 3.0 ? 0.82 + 0.1 * sin(a * 9.0)
      : 0.55 + 0.45 * pow(abs(cos(a * 2.5)), 1.5);
    if (r > edge) discard;
    if (kind == 0.0 && r < 0.3) albedo = vec3(0.85, 0.55, 0.03); // den gule midten
    albedo *= 0.85 + 0.15 * r;
  }
  // Hold kronbladene under bloom-terskelen (1.05) så små hvite prestekrager i vinden ikke blinker som lyspunkter.
  vec3 col = min(albedo * vLight * uBoost + albedo * flashBeam(vWorld), vec3(0.98));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** @param uniforms de delte (meadow-grass.js coverUniforms); flisen og rekkevidden legges til her. */
export function createFlowers(uniforms, density = 1) {
  Object.assign(uniforms, { uTile: { value: FLOWERS.tile }, uReach: { value: new THREE.Vector2(...FLOWERS.reach) } });
  const count = Math.round(FLOWERS.tile * FLOWERS.tile * FLOWERS.perM2 * Math.max(0.5, density));
  const geometry = scatter(flowerGeometry(), count, FLOWERS.tile, 23);
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: FLOWER_VERT, fragmentShader: FLOWER_FRAG, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    uniforms,
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
