// Utsikten i Pool Day (level.view = 'alpine', gen/pool-day.js): snøbakken, granholtene og hyttene i lia, og fjellene i panoramaet
// over ryggen (world/alpine-shader.js). Materialet lages én gang med glasset (world/world-materials.js); tiden på døgnet går
// gradvis (core/day-arc.js) og settes hver ramme med setAlpineDay, uten å bygge noe på nytt.
import * as THREE from 'three';
import panoUrl from '../assets/sky/alpine-view.webp?url';
import { ALPINE_FRAGMENT } from './alpine-shader.js';
import { pineCards } from './alpine-pines.js';
import { landscapeNoise } from './landscape-noise.js';
import { SKIES } from '../core/windows.js';
import { glassSharedUniforms } from './window-glass.js';

const VERT = /* glsl */ `
varying vec3 vLocal, vWorld;
varying vec2 vUv;
void main() {
  vUv = uv;
  vLocal = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
}`;

let pano = null; // delt mellom materialene (lastes én gang)
function panorama() {
  if (pano) return pano;
  pano = new THREE.TextureLoader().load(panoUrl);
  pano.colorSpace = THREE.SRGBColorSpace;
  pano.wrapS = THREE.RepeatWrapping;
  pano.minFilter = THREE.LinearMipmapLinearFilter;
  pano.anisotropy = 4;
  return pano;
}

const MOON = new THREE.Color(0.05, 0.065, 0.11); // snøen om natten er aldri helt svart
const DAY = new THREE.Color(SKIES.day.light);

/** Lyset ute for tiden sky (SKIES eller blendSky): dagen er hvit, gyllen time varm, skumringen blå-lilla, natten nesten svart. */
export function outdoorLight(sky, out = new THREE.Color()) {
  out.set(sky.light);
  out.r /= DAY.r;
  out.g /= DAY.g;
  out.b /= DAY.b;
  out.multiplyScalar(sky.power / SKIES.day.power);
  out.r = Math.max(out.r, MOON.r);
  out.g = Math.max(out.g, MOON.g);
  out.b = Math.max(out.b, MOON.b);
  return out;
}

export function alpineMaterial(sky, theme, shared = null) {
  const noise = landscapeNoise();
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uNoise: { value: noise },
      uPano: { value: panorama() },
      uSkyTop: { value: new THREE.Color() },
      uSkyBottom: { value: new THREE.Color() },
      uLight: { value: new THREE.Color() },
      uPanoTint: { value: new THREE.Color() },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uGain: { value: 1 / theme.exposure / (1 + theme.bloom * 0.5) },
      uSkyMix: { value: 0 },
      uNight: { value: 0 },
      uCabins: { value: 0 },
      uSnow: { value: 0 }, uWind: { value: 0 }, uSnowHaze: { value: 0 }, uTime: { value: 0 }, // snøværet (setAlpineSnow)
      uPines: { value: null }, uPinesOn: { value: 0 }, // furuene, når bildet er tegnet (world/alpine-pines.js)
      uAurora: { value: 0 }, uMeteor: { value: new THREE.Vector4(0, 0, 0, -1) }, uLantern: { value: new THREE.Vector4() }, // setAlpineWonders
      uBearTex: { value: null }, uBear: { value: new THREE.Vector4() }, uBearCard: { value: new THREE.Vector3(1, 1, 0) }, // bjørnen
      uSkier: { value: new THREE.Vector4() }, uLift: { value: new THREE.Vector2() }, uSmoke: { value: 0 }, // world/alpine-life.js
      ...glassSharedUniforms(shared),
    },
    vertexShader: VERT,
    fragmentShader: ALPINE_FRAGMENT,
  });
  material.name = 'Alpine view';
  material.userData.alpine = true;
  material.addEventListener('dispose', () => noise.dispose());
  pineCards().then((cards) => {
    if (!cards) return;
    material.uniforms.uPines.value = cards;
    material.uniforms.uPinesOn.value = 1;
  });
  setAlpineDay(material, sky, alpineDay(sky)); // Pool Day setter dagen selv hver ramme (core/day-arc.js); ellers etter himmelen
  return material;
}

/**
 * Skumrings-/natthimmelen, stjernene og hyttelysene ut fra himmelen alene (rom og Noclip-nivåer med fjellutsikten, uten Pool Days dag):
 * jo mindre lys (sky.power), jo mer natt.
 */
export function alpineDay(sky) {
  const clamp = (v) => Math.min(1, Math.max(0, v));
  return { skyMix: clamp((1.05 - sky.power) / 0.6), night: clamp((0.55 - sky.power) / 0.35), cabins: clamp((1 - sky.power) / 0.5) };
}

/** Snøværet i utsikten: density (0–1: hvor mange fnugg), wind (m/s sidelengs), haze (0–1: dis i storm), time (s: fnuggene faller). */
export function setAlpineSnow(material, { density = 0, wind = 0, haze = 0 } = {}, time = 0) {
  const u = material.uniforms;
  u.uSnow.value = density;
  u.uWind.value = wind;
  u.uSnowHaze.value = haze;
  u.uTime.value = time;
}

/**
 * Det sjeldne om natten (Pool Day, core/pool-wonders.js): aurora (0–1), meteor ({ az, el, angle, p } eller null) og lantern
 * ({ x, z, on (0–1) } eller null), bear ({ x, z, flip, card } eller null; card: world/alpine-bear.js), skier ({ x, z, on, dir } eller null),
 * lift ({ on, running } 0–1, eller null) og smoke (0–1). Alt av når de mangler (world/alpine-life.js).
 */
export function setAlpineWonders(material, { aurora = 0, meteor = null, lantern = null, bear = null, skier = null, lift = null, smoke = 0 } = {}) {
  const u = material.uniforms;
  u.uAurora.value = aurora;
  if (meteor) u.uMeteor.value.set(meteor.az, meteor.el, meteor.angle, meteor.p);
  else u.uMeteor.value.w = -1;
  if (lantern) u.uLantern.value.set(lantern.x, lantern.z, lantern.on ?? 1, 0);
  else u.uLantern.value.z = 0;
  if (bear) {
    u.uBearTex.value = bear.card.texture;
    u.uBear.value.set(bear.x, bear.z, 1, bear.flip ? 1 : 0);
    u.uBearCard.value.set(...bear.card.size, bear.card.base);
  } else u.uBear.value.z = 0;
  u.uSkier.value.set(skier?.x ?? 0, skier?.z ?? 0, skier ? skier.on ?? 1 : 0, skier?.dir ?? 1);
  u.uLift.value.set(lift?.on ?? 0, lift?.running ?? 0);
  u.uSmoke.value = smoke;
}

/** Tiden på døgnet i utsikten: sky (SKIES / blendSky), skyMix (skumrings-/natthimmel over bildets), night (stjerner), cabins (lys i hyttene). */
export function setAlpineDay(material, sky, { skyMix = 0, night = 0, cabins = 0 } = {}) {
  const u = material.uniforms;
  u.uSkyTop.value.set(sky.sky[0]);
  u.uSkyBottom.value.set(sky.sky[1]);
  outdoorLight(sky, u.uLight.value);
  u.uPanoTint.value.copy(u.uLight.value);
  const elev = sky.sun?.elev ?? -0.3, side = sky.sun?.side ?? 0.35;
  u.uSun.value.set(Math.sin(side) * Math.cos(elev), Math.sin(elev), -Math.cos(side) * Math.cos(elev));
  u.uSkyMix.value = skyMix;
  u.uNight.value = night;
  u.uCabins.value = cabins;
}
