// Bilmodellene på parkeringsplassen utenfor butikken i Noclip (plassene: world/parking.js). De står utenfor veggen og synes
// gjennom vinduene fordi glasset der skriver dybden til det utsikten treffer (landscape-shader.js, bakketype 7). Ingen bakt
// lys: dagslyset, sola og disen er de samme som i utsikten (uniformene deles med glasset), så bilene passer inn i den.
// Én instansgruppe per modelldel, og en myk skygge under hver bil.
import * as THREE from 'three';
import { OBJECTS } from '../core/objects.js';
import { parkedCars } from './parking.js';
import { loadModel } from './objects.js';
import { mergeParts } from './object-parts.js';

const VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal, vWorld;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 world = m * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(m) * normal);
  vUv = uv;
  vec4 mvPosition = viewMatrix * world; // klippes til sitt område i Noclip (world/clip.js)
  gl_Position = projectionMatrix * mvPosition;
}`;

const FRAG = /* glsl */ `
uniform sampler2D map;
uniform vec3 uColor, uLight, uSun, uSkyBottom, uAtmosphere;
uniform float uHasMap, uAlphaTest, uGain;
varying vec2 vUv;
varying vec3 vNormal, vWorld;
void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(map, vUv) : vec4(1.0);
  if (uAlphaTest > 0.0 && tex.a < uAlphaTest) discard;
  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  // Som fasadene i utsikten: himmellys ovenfra og sola, uten skygger.
  float light = 0.5 + 0.2 * n.y + 0.45 * max(0.0, dot(n, uSun));
  vec3 col = uColor * tex.rgb * uLight * light;
  col = mix(col, uSkyBottom, 1.0 - exp(-length(vWorld - cameraPosition) * uAtmosphere.x));
  gl_FragColor = vec4(col * uGain, 1.0);
}`;

const SHADOW_FRAG = /* glsl */ `
varying vec2 vUv;
void main() {
  vec2 q = abs(vUv - 0.5) * 2.0;
  gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(0.55, 1.0, max(q.x, q.y))) * 0.5);
}`;

const SHADOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
}`;

/** @param glass vindusmaterialet med utsikten (uniformene deles). @returns {{ group, ready, dispose() }} */
export function createParkedCars(level, glass) {
  const group = new THREE.Group();
  group.name = 'parkedCars';
  const cars = glass?.uniforms?.uLight ? parkedCars(level) : [];
  const owned = [];
  let disposed = false;
  const shared = glass?.uniforms ?? {};
  const pick = ({ uLight, uSun, uSkyBottom, uAtmosphere, uGain }) => ({ uLight, uSun, uSkyBottom, uAtmosphere, uGain });
  const matrixOf = (car, scale) => new THREE.Matrix4().compose(new THREE.Vector3(car.x, car.y, car.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), car.yaw), new THREE.Vector3(scale, scale, scale));

  const jobs = [...new Set(cars.map((c) => c.id))].map(async (id) => {
    const def = OBJECTS[id];
    const parts = mergeParts(await loadModel(def.file, def.turn));
    if (disposed) return;
    const mine = cars.filter((c) => c.id === id);
    for (const part of parts) {
      const material = new THREE.ShaderMaterial({
        uniforms: { ...pick(shared), map: { value: part.map }, uColor: { value: part.color }, uHasMap: { value: part.map ? 1 : 0 },
          uAlphaTest: { value: part.alphaTest } },
        vertexShader: VERT, fragmentShader: FRAG, side: part.side,
      });
      owned.push(material);
      const mesh = new THREE.InstancedMesh(part.geometry, material, mine.length);
      mine.forEach((car, i) => mesh.setMatrixAt(i, matrixOf(car, def.scale ?? 1)));
      mesh.computeBoundingSphere();
      mesh.name = `parkedCar_${id}`;
      group.add(mesh);
    }
  });

  if (cars.length) {
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({ vertexShader: SHADOW_VERT, fragmentShader: SHADOW_FRAG, transparent: true,
      depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    owned.push(plane, material);
    const shadows = new THREE.InstancedMesh(plane, material, cars.length);
    cars.forEach((car, i) => {
      const [w, , d] = OBJECTS[car.id].size;
      const m = matrixOf({ ...car, y: car.y + 0.01 }, 1).multiply(new THREE.Matrix4().makeScale(w * 1.12, 1, d * 1.08));
      shadows.setMatrixAt(i, m);
    });
    shadows.computeBoundingSphere();
    shadows.name = 'parkedCarShadows';
    group.add(shadows);
  }

  const ready = Promise.allSettled(jobs).then((results) => {
    for (const r of results) if (r.status === 'rejected') console.warn(r.reason);
  });
  return {
    group,
    ready,
    count: cars.length,
    dispose() {
      disposed = true;
      for (const d of owned) d.dispose();
    },
  };
}
