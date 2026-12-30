// Himmelen i utendørs temaer (core/terrain.js): en kuppel rundt kameraet med øvre del av et HDRI-panorama (Kloofendal 48d
// Partly Cloudy av Greg Zaal, Poly Haven, CC0) – bare skyene og solen: byen og trærne nederst i bildet viskes ut (SKY.cut) i
// disen i horisonten, i tåkens farge, der våre egne åser (world/outdoor-ground.js) står. Solen i dagslyset (world/daylight.js)
// kommer fra samme retning. Bare i gåmodus: oversikten har sin egne bakgrunn.
// Tiden på døgnet (SKY_TIMES, setTime): gyllen time (varmt, en glød rundt solen), skumring (oransje mot horisonten, mørk lilla
// oppover og de første stjernene), overskyet (bare dis) og natt (mørkeblått, stjerner og en måne der solen sto, så skyggene stemmer) – himmelen i
// sidepanelet i editoren (level.sky), og lampen på nivå 12 i Noclip (view3d/noclip-gate.js). `light` ganges inn i det bakte lyset,
// gresset og tåken (world/build.js setTime).
import * as THREE from 'three';
import skyUrl from '../assets/sky/meadow-sky.webp?url';
import { SKY, sunDirection } from './daylight.js';
import { createCloudBaker, CLOUDS } from './cloud-baker.js';
import { isOutdoor } from '../core/terrain.js';

const RADIUS = 420; // innenfor kameraets far (500)
/** Månelyset: ganges inn i det bakte lyset, gresset og tåken om natten. */
export const NIGHT_LIGHT = [0.1, 0.13, 0.25];
/** Tidene på døgnet i landskapet (som SKIES i core/windows.js): lyset, fargen på dagshimmelen, gløden rundt solen, skumring og natt. */
export const SKY_TIMES = {
  golden: { light: [1.08, 0.84, 0.6], grade: [1.12, 0.84, 0.58], glow: 1, dusk: 0, night: 0 },
  dusk: { light: [0.3, 0.24, 0.38], grade: [1, 1, 1], glow: 0.7, dusk: 1, night: 0 },
  night: { light: NIGHT_LIGHT, grade: [1, 1, 1], glow: 0, dusk: 0, night: 1 },
  // Overskyet: himmelen er helt i disens farge (white), som tåken – snøfeltet (gen/whiteout.js) og et overskyet landskap.
  overcast: { light: [0.86, 0.88, 0.92], grade: [1, 1, 1], glow: 0, dusk: 0, night: 0, white: 1 },
};

const FRAG = /* glsl */ `
  uniform sampler2D uSky, uClouds;
  uniform vec3 uHaze, uMoon, uLight, uGrade;
  uniform float uGain, uYaw, uShift, uCrop, uGlow, uDusk, uNight, uTime, uWhite, uCloudsOn, uCloudReady, uCloudTime;
  uniform vec3 uFog;
  uniform vec2 uCut;
  varying vec3 vDir;
  // Stjernene: én i noen få celler av retningen, svakere mot horisonten.
  float stars(vec3 V) {
    vec3 d = V * 260.0;
    float r = fract(sin(dot(floor(d), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    return step(0.9972, r) * smoothstep(0.02, 0.2, V.y) * smoothstep(0.42, 0.0, length(fract(d) - 0.5)) * (0.5 + 1.2 * fract(r * 97.0));
  }
  // Disen i horisonten: om dagen temaets, ellers tåkens faktiske farge (view3d/fog-light.js), så åsene og himmelen møtes.
  vec3 hazeColor() {
    return mix(uHaze * uGain, uFog, uTime);
  }
  vec3 haze(vec3 c, float v) {
    return mix(c, hazeColor(), smoothstep(uCut.x - 0.04, uCut.y, v));
  }
  vec3 nightSky(vec3 V, float v) {
    vec3 c = mix(vec3(0.03, 0.045, 0.085), vec3(0.004, 0.008, 0.022), sqrt(clamp(V.y, 0.0, 1.0)));
    c += vec3(0.9, 0.93, 1.0) * stars(V);
    float m = dot(V, normalize(uMoon));
    c += vec3(1.0, 0.98, 0.9) * smoothstep(0.99962, 0.99972, m) * 2.4; // skiven
    c += vec3(0.45, 0.55, 0.8) * (pow(max(m, 0.0), 400.0) * 0.6 + pow(max(m, 0.0), 14.0) * 0.08); // glorien
    return haze(c, v);
  }
  // Skumringen: oransje og rosa nederst, mørk lilla oppover, og de første stjernene høyt oppe.
  vec3 duskSky(vec3 V, float v) {
    float h = clamp(V.y, 0.0, 1.0);
    vec3 c = mix(vec3(0.95, 0.52, 0.34), vec3(0.62, 0.36, 0.48), smoothstep(0.0, 0.12, h));
    c = mix(c, vec3(0.16, 0.15, 0.34), smoothstep(0.08, 0.45, h));
    c = mix(c, vec3(0.05, 0.06, 0.16), smoothstep(0.4, 1.0, h));
    c += vec3(0.85, 0.88, 1.0) * stars(V) * smoothstep(0.35, 0.8, h) * 0.6;
    return haze(c, v);
  }
  // Klar dagshimmel (Rayleigh/Mie) + bakt volumetrisk skylag (world/cloud-baker.js) med sakte drift.
  vec3 volumetricDaySky(vec3 V) {
    float h = clamp(V.y, 0.0, 1.0);
    vec3 sun = normalize(uMoon);
    float s = max(dot(V, sun), 0.0);
    vec3 zen = vec3(0.16, 0.36, 0.72);
    vec3 hor = vec3(0.68, 0.80, 0.92);
    vec3 sky = mix(hor, zen, pow(h, 0.55));
    // Solskive og varm Mie-glorie bak skyene.
    sky += vec3(1.0, 0.92, 0.78) * (pow(s, 14.0) * 0.24 + pow(s, 160.0) * 0.85);
    sky += vec3(1.8, 1.72, 1.55) * smoothstep(0.99945, 0.99972, s);
    float cu = fract(0.5 + (atan(V.x, -V.z) - uYaw) / 6.2831853 + uCloudTime * 0.00075);
    float cv = clamp(asin(clamp(V.y, 0.0, 1.0)) / 1.5707963, 0.0, 1.0);
    vec4 cl = texture2D(uClouds, vec2(cu, cv));
    return sky * cl.a + cl.rgb * 2.0;
  }
  void main() {
    vec3 V = normalize(vDir);
    float u = fract(0.5 + (atan(V.x, -V.z) - uYaw) / 6.2831853);
    float v = 0.5 - asin(clamp(V.y, -1.0, 1.0)) / 3.1415927 + uShift;
    vec2 uv = vec2(u, 1.0 - min(v, uCrop) / uCrop);
    // Der u hopper fra 1 til 0 ville mipmappingen valgt det minste nivået (en strek i himmelen): ta deriverte fra den
    // av u og u + ½ som er sammenhengende her.
    float ub = fract(u + 0.5);
    vec2 dx = vec2(abs(dFdx(u)) < abs(dFdx(ub)) ? dFdx(u) : dFdx(ub), dFdx(uv.y));
    vec2 dy = vec2(abs(dFdy(u)) < abs(dFdy(ub)) ? dFdy(u) : dFdy(ub), dFdy(uv.y));
    vec3 sky = uCloudsOn > 0.5 && uCloudReady > 0.5 ? volumetricDaySky(V) : textureGrad(uSky, uv, dx, dy).rgb;
    // Nederst i bildet står en by, trær og åser: der glir himmelen over i disen, så det bare er himmel over våre åser.
    // Fargen (gyllen time) bare på himmelen; disen får tidens lys, som tåken over åsene.
    vec3 col = mix(sky * uGrade * uGain, hazeColor(), smoothstep(uCut.x, uCut.y, v));
    float s = max(dot(V, normalize(uMoon)), 0.0);
    col += vec3(1.0, 0.62, 0.32) * uGlow * (pow(s, 10.0) * 0.35 + pow(s, 90.0) * 0.8); // gløden rundt solen
    if (uDusk > 0.0) col = mix(col, duskSky(V, v), uDusk);
    if (uNight > 0.0) col = mix(col, nightSky(V, v), uNight);
    if (uWhite > 0.0) col = mix(col, hazeColor(), uWhite); // overskyet: bare dis
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// Himmelbildet (4096 × 1152) deles av alle kuplene og kastes aldri: hver kuppel lastet og lastet det opp på nytt (0,1 s i ett
// bilde), også for hvert Noclip-område med byen rundt og når byen ble bygget på nytt.
let sky = null, loaded = null;
function skyTexture() {
  if (sky) return sky;
  loaded = new Promise((done, fail) => (sky = new THREE.TextureLoader().load(skyUrl, done, undefined, fail)));
  sky.colorSpace = THREE.SRGBColorSpace;
  sky.wrapS = THREE.RepeatWrapping;
  sky.minFilter = THREE.LinearMipmapLinearFilter;
  sky.anisotropy = 4;
  return sky;
}

/** Himmelbildet når det er hentet (lastes opp på forhånd, view3d/compile.js). */
export function loadedSky() {
  skyTexture();
  return loaded;
}

/**
 * Kuppelen i et utendørs tema, eller null. city: { haze (farge), gain } – himmelen over byen rundt et vanlig nivå
 * (world/city-around.js), sett gjennom vinduene: disen er byens, ikke rommets tåke.
 */
export function createSkyDome(level, theme, city = null) {
  if (!city && !isOutdoor(level) && !level.storeExterior) return null;
  const texture = skyTexture();
  const sunDir = sunDirection();
  const baker = createCloudBaker(sunDir);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSky: { value: texture },
      uClouds: { value: baker.texture },
      uCloudsOn: CLOUDS.uCloudsOn,
      uCloudTime: CLOUDS.uCloudTime,
      uCloudReady: { value: 0 },
      uHaze: { value: new THREE.Color(city ? city.haze : level.storeExterior ? '#cfe0eb' : theme.fog.color) },
      uGain: { value: city ? city.gain : ((theme.daylight?.dome ?? 1) / theme.exposure) },
      uYaw: { value: SKY.yaw },
      uShift: { value: SKY.shift },
      uCrop: { value: SKY.crop },
      uCut: { value: new THREE.Vector2(...SKY.cut) },
      uMoon: { value: new THREE.Vector3(...sunDir) }, // månen (og gløden) der solen er
      uLight: { value: new THREE.Vector3(1, 1, 1) },
      uGrade: { value: new THREE.Vector3(1, 1, 1) },
      uFog: { value: new THREE.Color() },
      uTime: { value: 0 },
      uGlow: { value: 0 },
      uDusk: { value: 0 },
      uNight: { value: 0 },
      uWhite: { value: 0 },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: FRAG,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 64, 32), material);
  mesh.name = 'skyDome';
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  // Følger kameraet, så himmelen alltid er like langt unna. Baker skyene (4 striper) når bryteren er på.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (CLOUDS.uCloudsOn.value > 0.5 && !baker.ready) {
      if (baker.step(renderer)) material.uniforms.uCloudReady.value = 1;
    }
    if (city) material.uniforms.uFog.value.copy(material.uniforms.uHaze.value);
    else if (scene.fog) material.uniforms.uFog.value.copy(scene.fog.color);
    mesh.position.copy(camera.position);
    mesh.updateMatrixWorld();
  };
  const u = material.uniforms;
  return {
    mesh,
    setVisible(on) {
      mesh.visible = on;
    },
    /** Tiden på døgnet (SKY_TIMES; ellers dag), k = 0 … 1 fra fromId (eller dag). Returnerer lyset som skal ganges inn, eller null om dag. */
    setTime(id, k = 1, fromId = null) {
      const t = SKY_TIMES[id], f = fromId ? SKY_TIMES[fromId] : null;
      const lerp = (a, b) => a + (b - a) * k;
      const mix3 = (a, b) => [0, 1, 2].map((i) => lerp(a?.[i] ?? 1, b?.[i] ?? 1));
      const light = mix3(f?.light, t?.light);
      u.uLight.value.set(...light);
      u.uGrade.value.set(...mix3(f?.grade, t?.grade));
      u.uGlow.value = lerp(f?.glow ?? 0, t?.glow ?? 0);
      u.uDusk.value = lerp(f?.dusk ?? 0, t?.dusk ?? 0);
      u.uNight.value = lerp(f?.night ?? 0, t?.night ?? 0);
      u.uWhite.value = lerp(f?.white ?? 0, t?.white ?? 0);
      u.uTime.value = (f || t) ? Math.max(f ? 1 - k : 0, t ? k : 0) : 0;
      return (t && k > 0) || (f && k < 1) ? light : null;
    },
    dispose() {
      baker.dispose();
      mesh.geometry.dispose();
      material.dispose(); // himmelbildet er felles (skyTexture)
    },
  };
}
