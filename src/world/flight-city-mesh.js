// Betongbyen under flyturen i 3D (world/flight-city.js gir byggene): blokkene og de runde tårnene er ekte geometri, så man kan fly
// mellom dem, men flatene males som i vindusutsikten (world/basement-city-surfaces.js: rosa betong, små mørke vinduer, vindusbånd rundt
// trommene, noen få tente vinduer) og forsvinner i disen (scenens tåke). Gatene er ett stort plan nede, og lyktestolpene og trærne i
// gatene (world/city-streets.js, world/city-street-mesh.js) er en del av den samme flaten. Alt ligger i en gruppe som heter
// 'groundFar' (world/build.js): den klippes ikke ved skjøtene og vises bare i gåmodus i området man er i.
import * as THREE from 'three';
import { LANDSCAPE_SHAPES } from './landscape-shapes.js';
import { CITY_SURFACES } from './basement-city-surfaces.js';
import { cityRoomTexture } from './city-rooms-tex.js';
import { landscapeNoise } from './landscape-noise.js';
import { CITY, cityDaylight, cityIndex, groundRects } from './flight-city.js';
import { streetProps, streetShift } from './city-streets.js';
import { PROP, addStreetProps } from './city-street-mesh.js';
import { CITY_STREET } from './city-street-glsl.js';
import { addDrum, addLathe } from './flight-city-lathe.js';
import { FLIGHT_LIGHT, createCityLight } from './flight-city-light.js';
import { createCityExtras } from './flight-city-extras.js';
import { createWindowEvent } from './city-window-event.js';
import { addShell } from './city-shell.js';

const LOOK = { stone: '#c3a89c', ground: '#86716a', fog: 0.0065, windows: 1, lit: 0.035 }; // som core/window-views.js `concrete`
const GROUND = 1600; // m: gatene ut til alle kanter
// Hull i byen der nabonivåene i Noclip står (view3d/zone-clip.js): byen går hundrevis av meter ut og ville ellers stått inne i dem.
export const HOLES = 6;

const VERT = /* glsl */ `
attribute vec3 aLocal, aSize, aKey;
varying vec3 vLocal, vSize, vKey, vNormal, vPos, vWorld;
#include <fog_pars_vertex>
void main() {
  vLocal = aLocal; vSize = aSize; vKey = aKey; vNormal = normal; vPos = position;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform vec3 uStone, uGround, uSun, uAtmosphere;
uniform vec4 uLayout, uEventWin;
uniform float uNight, uLight, uTime, uSunW;
uniform vec3 uHoleLo[${HOLES}], uHoleHi[${HOLES}];
varying vec3 vLocal, vSize, vKey, vNormal, vPos, vWorld;
#include <fog_pars_fragment>
#define CITY_EVENT_WIN 1
${LANDSCAPE_SHAPES}
#ifdef CITY_OWN_HAZE
uniform vec4 uOwnHaze;
#define CITY_SKY uOwnHaze.rgb
#elif defined(USE_FOG)
#define CITY_SKY fogColor
#else
#define CITY_SKY vec3(0.85, 0.8, 0.78)
#endif
#define CITY_TIME uTime
#define CITY_AMB_W 0.42
#define CITY_SUN_W (0.66 * uSunW)
${CITY_SURFACES}
${CITY_STREET}
${FLIGHT_LIGHT}
void main() {
  for (int i = 0; i < ${HOLES}; i++) if (all(greaterThan(vPos, uHoleLo[i])) && all(lessThan(vPos, uHoleHi[i]))) discard;
  // Nøkkelen (byggets nummer, rad, del) er lik i alle hjørnene, men interpoleres likevel med små feil over store flater
  // (1233,9999 i stedet for 1234). Tilfeldighetene for vinduene (hash) er så følsomme at vindu eller betong da byttet fra
  // piksel til piksel inne i et vindu – det så ut som z-fighting. Rundet av er den den samme over hele flaten.
  vec3 key = floor(vKey + 0.5);
  vec3 n = normalize(vNormal), col;
  vec3 rd = normalize(vWorld - cameraPosition);
  // Lyset (world/flight-city-light.js): skyggen fra sola, hvor mye himmel punktet ser, og himmellyset kaldt ovenfra og varmt nedenfra
  // (lyset som kastes opp fra gatene).
  citySun = citySunShadow(vPos, n);
  cityAmb = mix(0.28, 1.0, cityOpen(vPos, n));
  float high = clamp(n.y * 0.5 + 0.5, 0.0, 1.0) * 0.55 + 0.45 * smoothstep(0.0, 70.0, vPos.y - uHaze.w);
  cityAmbTint = mix(vec3(1.08, 0.97, 0.89), vec3(0.95, 0.98, 1.05), high);
  cityStreet = vPos.y - uLayout.w;
  if (key.z > ${PROP.KIND}.0 - 0.5) col = cityProp(vLocal, vSize, n, key.x, key.y);
  else if (key.z > 6.5) col = cityConcreteDrum(vLocal, vSize.x, n, key.x);
  else if (key.z > 5.5) col = cityTank(vLocal, vSize.x, vSize.y, n);
  else if (key.z > 4.5) col = cityFacade(vLocal, vSize, n, key.x, key.y, key.z, rd);
  else if (key.z > 3.5) col = cityGround(vLocal);
  else if (key.z > 2.5) col = cityDrum(vLocal, vSize.x, n, key.x, key.y, rd);
  else col = cityFacade(vLocal, vSize, n, key.x, key.y, key.z, rd);
  // Om kvelden er lampene bak vinduene varmere (glødepærer, gardiner), og noen få er kalde (en skjerm).
  cityEmit *= mix(vec3(1.0), mix(vec3(1.25, 0.86, 0.5), vec3(0.62, 0.78, 1.15), step(0.9, hash(key.xy + 3.7))), uNight);
  col = col * uLight + cityEmit;
  #if defined(CITY_OWN_HAZE)
  col = cityHaze(col, vPos, vWorld, length(vWorld - cameraPosition));
  #elif defined(USE_FOG)
  col = cityHaze(col, vPos, vWorld, vFogDepth);
  #endif
  gl_FragColor = vec4(col, 1.0);
}`;

/** Bygger verteksene i lister: posisjon, normal, aLocal (punktet i byggets mål), aSize og aKey (id, rad, del). */
class Lists {
  constructor() {
    this.p = [];
    this.n = [];
    this.local = [];
    this.size = [];
    this.key = [];
    this.index = [];
  }

  vertex(p, n, local, size, key) {
    this.p.push(...p);
    this.n.push(...n);
    this.local.push(...local);
    this.size.push(...size);
    this.key.push(...key);
    return this.p.length / 3 - 1;
  }

  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(this.local, 3));
    g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.size, 3));
    g.setAttribute('aKey', new THREE.Float32BufferAttribute(this.key, 3));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}

// Sidene av en boks: normalen og de fire hjørnene (andeler av boksen, mot klokka sett utenfra).
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
  [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
  [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
  [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
];

/**
 * inward: x-retningen inn mot salen for kledningen rundt gangene (den siden tegnes ikke uten gap: den ville stengt gangen);
 * gap: [y0, y1, z0, z1] – åpningen for selve skjøtgangen i kledningen rundt naboene i Noclip; resten av siden lukkes helt
 * fra bunn til topp så man aldri ser inn i naboen eller en svevende vegg utenfor rommets z-område.
 * Et tårn fra gatene opp til et rom (kind 1) får ikke tak: rommet er etasjen over, og taket ville dekket bunnen av bassengene.
 */
function addBox(out, [x0, y0, z0, x1, y1, z1, kind], id, inward = 0, gap = null) {
  const open = kind === 1 && y0 <= CITY_GROUND.y;
  const half = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2];
  const centre = [x0 + half[0], y0 + half[1], z0 + half[2]];
  const key = [id, kind, kind];
  const emit = (n, corners, ay0, ay1, az0, az1) => {
    const v = corners.map(([a, b, c]) => {
      const p = [a ? x1 : x0, b ? ay1 : ay0, c ? az1 : az0];
      return out.vertex(p, n, p.map((q, k) => q - centre[k]), half, key);
    });
    out.quad(...v);
  };
  for (const [n, corners] of FACES) {
    if (open && n[1] === 1) continue;
    if (n[1] === -1 && y0 <= CITY_GROUND.y) continue; // bygg som står på bakken trenger ikke bunnflate
    const side = inward && n[0] === inward;
    if (!side) {
      emit(n, corners, y0, y1, z0, z1);
      continue;
    }
    if (!gap) continue;
    const cz0 = Math.max(z0, Math.min(z1, gap[2]));
    const cz1 = Math.max(z0, Math.min(z1, gap[3]));
    const cy0 = Math.max(y0, Math.min(y1, gap[0]));
    const cy1 = Math.max(y0, Math.min(y1, gap[1]));
    if (cz0 > z0) emit(n, corners, y0, y1, z0, cz0);
    if (z1 > cz1) emit(n, corners, y0, y1, cz1, z1);
    if (cz1 > cz0 && cy0 > y0) emit(n, corners, y0, cy0, cz0, cz1);
    if (cz1 > cz0 && y1 > cy1) emit(n, corners, cy1, y1, cz0, cz1);
  }
}

const CITY_GROUND = { y: 0 }; // trommene måler høyden fra gatene (som i vindusutsikten)

/**
 * Byen som en gruppe ('groundFar'): { group, dispose() }. city: world/flight-city.js cityLayout; sky: core/windows.js skyOf.
 * haze: { color, density, follow } – egen dis i stedet for scenens tåke (byen rundt et vanlig nivå, world/city-around.js); follow: med
 * fargen til scenens tåke (landskapet: åsene og byen forsvinner i den samme disen, bare byen saktere).
 */
export function createFlightCity(city, sky, { haze = null } = {}) {
  CITY_GROUND.y = city.ground;
  const out = new Lists();
  // Kledningen rundt gangene (world/flight-city.js: tårnkropp fra 0 og opp, ved x = 0 eller ved kanten i øst): siden mot salen står åpen.
  // Kledningen rundt naboene i Noclip (world/city-around.js) har siden mot rommet åpen (b.open).
  city.boxes.forEach((b, i) => addBox(out, b, i, b.open ?? (b[6] === 1 && b[1] === 0 ? (b[0] <= 0 ? 1 : -1) : 0), b.gap));
  city.drums.forEach((d, i) => addDrum(out, d, Math.round(d[0] * 7 + d[1] * 13) % 997, city.ground));
  (city.lathes ?? []).forEach((l, i) => addLathe(out, l, 900 + i)); // kjøletårnet man står inne i (gen/city-cooling.js)
  if (city.shell) addShell(out, city.shell, 991); // rommets egen utside (world/city-shell.js)
  const idx = cityIndex(city);
  addStreetProps(out, streetProps(idx, city, CITY.PITCH), city.ground);
  // Gatene males i (x, z) forskjøvet til den store byen (city.origin), så de går mellom byggene.
  const [sx, sz] = streetShift(city.origin, CITY.PITCH);
  const [cx, cz] = [CITY.PITCH[0] * 2, CITY.PITCH[1] * 2];
  const gSpan = Math.max(GROUND, (city.reach ?? CITY.REACH) * 1.5);
  const g = (x, z) => out.vertex([x, city.ground, z], [0, 1, 0], [x + sx, city.ground, z + sz], [1, 1, 1], [0, 0, 4]);
  for (const [x0, z0, x1, z1] of groundRects([cx - gSpan, cz - gSpan, cx + gSpan, cz + gSpan], city.holes)) out.quad(g(x0, z1), g(x1, z1), g(x1, z0), g(x0, z0));
  const noise = landscapeNoise();
  const light = new THREE.Color(sky?.light ?? '#ffffff');
  const tint = (hex) => new THREE.Color(hex).multiply(light);
  const dusk = cityDaylight(sky);
  const elev = sky?.sun?.elev ?? 0.6;
  const side = sky?.sun?.side ?? 0.35;
  const geometry = out.geometry();
  const sun = new THREE.Vector3(Math.sin(side) * Math.cos(elev), Math.sin(elev), -Math.cos(side) * Math.cos(elev));
  const top = Math.max(...city.boxes.map((b) => b[4]), ...city.drums.map((d) => d[4]));
  const shading = createCityLight(geometry, { centre: city.centre, top, ground: city.ground, sun });
  shading.uniforms.uHaze.value.z *= dusk.sunW; // gløden i disen mot sola: ikke når sola er borte
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uNoise: { value: noise },
      uRoomTex: { value: cityRoomTexture() },
      uStone: { value: tint(LOOK.stone) },
      uGround: { value: tint(LOOK.ground) },
      uSun: { value: sun.clone() },
      uAtmosphere: { value: new THREE.Vector3(LOOK.fog, LOOK.windows, dusk.lit) },
      uLayout: { value: new THREE.Vector4(0, CITY.PITCH[1], CITY.PITCH[0], city.ground) },
      uNight: { value: dusk.night },
      uLight: { value: dusk.light },
      uSunW: { value: dusk.sunW },
      uTime: { value: 0 },
      uEventWin: { value: new THREE.Vector4(0, -9999, 0, 0) },
      uHoleLo: { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) },
      uHoleHi: { value: Array.from({ length: HOLES }, () => new THREE.Vector3()) },
  }]);
  Object.assign(uniforms, shading.uniforms); // dybdekartene klones ikke (merge ville laget nye teksturer)
  if (haze) uniforms.uOwnHaze = { value: new THREE.Vector4(...new THREE.Color(haze.color).toArray(), haze.density) };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    fog: !haze,
    defines: haze ? { CITY_OWN_HAZE: 1 } : {},
  });
  material.uniforms.uNoise.value = noise; // merge kloner verdiene; teksturen skal være den samme
  material.uniforms.uRoomTex.value = cityRoomTexture();
  material.name = 'flight city';
  const mesh = new THREE.Mesh(geometry, material);
  let baked = false;
  mesh.onBeforeRender = (renderer, scene) => { // skyggene og høydekartet: første gang byen tegnes (world/flight-city-light.js)
    if (haze?.follow && scene.fog) material.uniforms.uOwnHaze.value.set(scene.fog.color.r, scene.fog.color.g, scene.fog.color.b, haze.density);
    if (baked) return;
    baked = true;
    shading.bake(renderer);
  };
  mesh.name = 'flightCity';
  mesh.frustumCulled = false; // én stor flate: alltid synlig
  const group = new THREE.Group();
  group.name = 'groundFar';
  const extras = createCityExtras(city, sky); // varsellysene og drivende tåkeslør
  const winEvent = createWindowEvent(idx, material.uniforms.uEventWin.value);
  group.add(mesh, extras.group);
  return {
    group,
    setLight(v) {
      material.uniforms.uLight.value = v * dusk.light;
    },
    update(time, camera) {
      material.uniforms.uTime.value = time;
      winEvent.update(time, camera);
      extras.update(time);
    },
    /** Boksene [x0, y0, z0, x1, y1, z1] (i nivåets koordinater) der byen ikke tegnes; høyst HOLES, resten tømmes. */
    setHoles(list) {
      const { uHoleLo, uHoleHi } = material.uniforms;
      for (let i = 0; i < HOLES; i++) {
        const b = list[i];
        uHoleLo.value[i].set(b ? b[0] : 0, b ? b[1] : 0, b ? b[2] : 0);
        uHoleHi.value[i].set(b ? b[3] : 0, b ? b[4] : 0, b ? b[5] : 0);
      }
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
      shading.dispose();
      extras.dispose();
      noise.dispose();
    },
  };
}
