// Gress og blomster i landskapet (core/themes-outdoor.js) i gåmodus: tusenvis av strå (her) og blomster (world/meadow-flowers.js)
// som instanser rundt kameraet (world/meadow-glsl.js), på bakken og i lyset fra world/meadow-cover.js, i vinden. Stråene er
// smale, spisse flater som bøyer seg; mørke nederst, lyse i toppen. Lenger unna tar bakketeksturen over (world/meadow-patches.js).
// Bare i gåmodus (setVisible), og bare tegnet når kameraet er nær feltet (Noclip har flere områder).
import * as THREE from 'three';
import { COVER_RES } from './meadow-cover.js';
import { COVER_VERT, COVER_FRAG_PARS } from './meadow-glsl.js';
import { createFlowers } from './meadow-flowers.js';
import { meadowPatchTexture, floatTexture, scatter } from './meadow-instances.js';

const GRASS = { tile: 28, reach: [10.0, 15.5], perM2: 240 }; // tett, frodig eng som rekker lenger ut før bakketeksturen tar over

/** Ett strå: smalner av mot en spiss, høyden 0–1 i y, bredden ±½ i x. */
function bladeGeometry() {
  const g = new THREE.BufferGeometry();
  const rows = [0, 0.35, 0.68];
  const pos = rows.flatMap((t) => [-0.5 * (1 - t) ** 0.7, t, 0, 0.5 * (1 - t) ** 0.7, t, 0]).concat([0, 1, 0]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4, 4, 5, 6]);
  return g;
}

const BLADE_VERT = /* glsl */ `
${COVER_VERT}
uniform float uHeightScale;
uniform float uWindScale;
varying vec3 vColor;
varying float vTip;
#include <fog_pars_vertex>
void main() {
  float keep;
  vec2 p = coverPlace(keep);
  // Glisnere lenger unna: strå med høy aRand.y forsvinner (krymper) først.
  float dense = mix(1.0, 0.35, smoothstep(4.0, uReach.y, distance(p, uCam)));
  keep *= 1.0 - smoothstep(dense - 0.12, dense, aRand.y);
  vec2 g = coverGround(p);
  keep *= smoothstep(0.52, 0.66, g.y);
  vec4 m = meadowPatch(p);
  float t = position.y;
  vTip = t;
  // Tuer og enkelte lengre strå i klumper over enga (kortere og ryddigere på innendørs gressflater).
  float clump = meadowNoise(p * 6.0).b;
  float height = mix(0.16, 0.56, aRand.z * aRand.z) * (0.58 + 0.88 * clump) * (1.12 - 0.28 * m.w) * uHeightScale * keep;
  float width = mix(0.015, 0.030, aRand.w) * step(0.001, keep);
  float yaw = aRand.x * 6.2831853;
  vec2 across = vec2(cos(yaw), sin(yaw));
  // Rullende vindbølger over hele enga (dempet innendørs).
  float gust = 0.5 + 0.5 * sin(dot(p, vec2(0.19, 0.12)) - uTime * 1.4 + sin(p.x * 0.07 - p.y * 0.09) * 2.0);
  vec2 wind = coverWind(p) * (0.75 + 0.85 * gust) * uWindScale;
  vec2 lean = vec2(-across.y, across.x) * (aRand.y - 0.5) * 1.65 + wind;
  vec2 bend = lean * t * t * height;
  vec3 pos = vec3(p.x + across.x * position.x * width + bend.x, g.x - 0.02 + t * height * (1.0 - 0.22 * dot(lean, lean)),
    p.y + across.y * position.x * width + bend.y);
  // Rikere engpalett: mørk jordnær rot, frisk kløvergrønn midt og varm gyllengrønn tupp som lyser opp i vindkastene.
  vec3 low = vec3(0.045, 0.105, 0.022);
  vec3 mid = mix(vec3(0.14, 0.28, 0.045), vec3(0.24, 0.30, 0.075), m.w * 0.7);
  vec3 tip = mix(vec3(0.24, 0.42, 0.075), vec3(0.46, 0.43, 0.13), m.w * 0.75 * aRand.w);
  vec3 grad = t < 0.45 ? mix(low, mid, t / 0.45) : mix(mid, tip, (t - 0.45) / 0.55);
  float shimmer = 1.0 + gust * 0.14 * t * t;
  vColor = grad * (0.76 + 0.42 * aRand.x) * shimmer;
  vLight = coverLight(p);
  vWorld = (modelMatrix * vec4(pos, 1.0)).xyz;
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const BLADE_FRAG = /* glsl */ `
${COVER_FRAG_PARS}
varying vec3 vColor;
varying float vTip;
void main() {
  // Myk gjennomlysning (translucency) i de øvre stråene, holdt under bloom-terskelen (1.05) så tynne strå aldri blinker.
  vec3 trans = vColor * vec3(1.14, 1.10, 0.80) * (0.16 * vTip * vTip);
  vec3 col = min((vColor + trans) * vLight * uBoost + vColor * flashBeam(vWorld), vec3(0.96));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Uniformene gresset og blomstene deler (kartene, kameraet, tiden fra verdenen). */
function coverUniforms(cover, shared, ground, light) {
  return {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uGround: { value: ground },
    uLightMap: { value: light },
    uMeadowPatch: { value: meadowPatchTexture() },
    uMapSize: { value: new THREE.Vector2(cover.w, cover.h) },
    uCam: { value: new THREE.Vector2() },
    uTime: shared.uTime,
    uTint: shared.uTint,
    uBoost: shared.uBoost,
    uFlashPos: shared.uFlashPos,
    uFlashDir: shared.uFlashDir,
  };
}

/**
 * Gresset og blomstene for et landskap, eller null.
 * @param cover kartene fra world/meadow-cover.js (laget med flatene, world/world-meshes.js)
 * @param density 1 = fullt (Effects: Reduced gir færre strå, view3d/viewer.js)
 */
export function createMeadowCover(cover, shared, density = 1) {
  if (!cover || density <= 0) return null;
  const ground = floatTexture(cover.ground, cover.w * COVER_RES, cover.h * COVER_RES);
  const light = floatTexture(cover.light, cover.w, cover.h);
  const group = new THREE.Group();
  group.name = 'meadowCover';
  const count = Math.round(GRASS.tile * GRASS.tile * GRASS.perM2 * density * (cover.indoor ? 0.65 : 1));
  const geometry = scatter(bladeGeometry(), count, GRASS.tile, 11);
  const uniforms = {
    ...coverUniforms(cover, shared, ground, light),
    uTile: { value: GRASS.tile },
    uReach: { value: new THREE.Vector2(...GRASS.reach) },
    uHeightScale: { value: cover.indoor ? 0.44 : 1.0 },
    uWindScale: { value: cover.indoor ? 0.12 : 1.0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: BLADE_VERT, fragmentShader: BLADE_FRAG, side: THREE.DoubleSide, fog: true });
  const blades = new THREE.Mesh(geometry, material);
  blades.frustumCulled = false; // flyttes i shaderen
  group.add(blades);
  const flowers = cover.indoor ? null : createFlowers(coverUniforms(cover, shared, ground, light), density);
  if (flowers) group.add(flowers.mesh);
  const cams = flowers ? [uniforms.uCam.value, flowers.uniforms.uCam.value] : [uniforms.uCam.value];
  const local = new THREE.Vector3();
  let shown = false;
  return {
    group,
    /** Gåmodus (world.setOutdoorView): bare da. */
    setVisible(on) {
      shown = on;
      if (!on) group.visible = false;
    },
    /** Hver ramme: kameraet i verdenens koordinater, og av når det er langt fra feltet (Noclip: et annet område). */
    update(camera) {
      if (!shown || !camera || !group.parent) return;
      camera.getWorldPosition(local);
      group.parent.worldToLocal(local);
      const margin = 24;
      group.visible = local.x > -margin && local.z > -margin && local.x < cover.w + margin && local.z < cover.h + margin && local.y < 40;
      for (const c of cams) c.set(local.x, local.z);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      flowers?.dispose();
      ground.dispose();
      light.dispose();
    },
  };
}
