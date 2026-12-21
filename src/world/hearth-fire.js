// Ilden i peisen i Pool Day (fireplace med fire, gen/pool-day.js; Fire på kontrollbordet og vedkurven, view3d/pool-controls.js): inne i
// brennkammeret, på rista – tre vedkubber, glør under dem, og flammer i 3D: fire loddrette flater i kryss (så de har volum fra alle kanter)
// med en flamme som tegnes i shaderen (støy som stiger, smalner oppover, hvitgul nederst og rød i tuppene), lagt additivt. Lyset ut i
// rommet er gløden (fireglow) i blinkegruppen level.fireGroup. Når den bare glør, er flammene lave og glørne lyser.
import * as THREE from 'three';
import { poser } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';

/**
 * Brennkammeret i peismodellen (fireplace, målt i bildet forfra): hvor langt fram fra midten av peisen ilden står, høyden på rista over
 * gulvet, og hvor bred og høy ilden får være (åpningen er ca. 0,48 × 0,43 m).
 */
export const HEARTH = Object.freeze({ FORWARD: 0.08, Y: 0.07, WIDTH: 0.36, HEIGHT: 0.34, PLANES: 4 });

export const FLAME_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); // mvPosition: kan klippes (world/clip.js)
  gl_Position = projectionMatrix * mvPosition;
}`;

export const FLAME_FRAG = /* glsl */ `
uniform float uTime, uAmount, uSeed, uGain;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 uv = vUv;
  float t = uTime + uSeed * 7.0;
  float n = noise(vec2(uv.x * 5.0 + uSeed * 3.0, uv.y * 4.0 - t * 2.4)) * 0.6 + noise(vec2(uv.x * 11.0 - uSeed, uv.y * 9.0 - t * 3.8)) * 0.4;
  float tall = mix(0.35, 1.0, uAmount); // glør: lave flammer
  float y = uv.y / tall;
  float width = (1.0 - y) * 0.42 + 0.03;
  float x = abs(uv.x - 0.5 + (n - 0.5) * 0.22 * y);
  float body = smoothstep(width, width * 0.3, x) * smoothstep(1.0, 0.2, y + (n - 0.5) * 0.55) * smoothstep(0.0, 0.06, uv.y);
  vec3 colour = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.72, 0.22), smoothstep(0.1, 0.6, body));
  colour = mix(colour, vec3(1.0, 0.95, 0.78), smoothstep(0.75, 1.0, body));
  gl_FragColor = vec4(colour * body * min(1.0, uAmount * 1.4) * 1.5 * uGain, 1.0);
}`;

/** Glørne under kubbene: en flat skive som lyser oransjerødt og pulserer. */
function emberMaterial() {
  return new THREE.MeshBasicMaterial({ color: '#ff5a14', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
}

/** Ilden: { group, update(time, amount 0..1), dispose() }. Finner peisen med fire i rommet; uten en: tom gruppe. */
export function createHearthFire(level) {
  const group = new THREE.Group();
  group.name = 'hearthFire';
  const owned = [];
  const flames = [];
  const embers = emberMaterial();
  const logs = new THREE.MeshBasicMaterial({ color: '#2a1a10' });
  owned.push(embers, logs);
  const hearth = level.objects.find((o) => o.id === 'fireplace' && o.fire);
  if (hearth) {
    const p = poser(level)(hearth);
    const [fx, fz] = FACING[p.rot];
    const { FORWARD, Y, WIDTH, HEIGHT, PLANES } = HEARTH;
    const fire = new THREE.Group();
    fire.position.set(p.x + fx * FORWARD, p.y + Y, p.z + fz * FORWARD);
    fire.rotation.y = Math.atan2(fx, fz); // +z lokalt: ut av peisen
    group.add(fire);
    // Vedkubbene: to på langs og en på tvers oppå, forkullet.
    const log = new THREE.CylinderGeometry(0.035, 0.04, WIDTH * 0.95, 8).rotateZ(Math.PI / 2);
    owned.push(log);
    for (const [x, y, z, ry] of [[0, 0.035, 0.04, 0.1], [0, 0.035, -0.04, -0.08], [0.02, 0.095, 0, 0.9]]) {
      const m = new THREE.Mesh(log, logs);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      fire.add(m);
    }
    const bed = new THREE.CircleGeometry(WIDTH * 0.5, 20).rotateX(-Math.PI / 2).scale(1, 1, 0.55);
    owned.push(bed);
    const glow = new THREE.Mesh(bed, embers);
    glow.position.y = 0.012;
    fire.add(glow);
    // Flammene: flater i kryss rundt midten, hver med sitt frø.
    const plane = new THREE.PlaneGeometry(WIDTH, HEIGHT).translate(0, HEIGHT / 2, 0);
    owned.push(plane);
    for (let k = 0; k < PLANES; k++) {
      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uAmount: { value: 0 }, uSeed: { value: k * 1.37 + 0.4 }, uGain: { value: 1 } },
        vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      });
      owned.push(material);
      flames.push(material);
      const m = new THREE.Mesh(plane, material);
      m.rotation.y = (k / PLANES) * Math.PI;
      m.position.y = 0.02;
      m.renderOrder = 2;
      fire.add(m);
    }
  }
  return {
    group,
    update(time, amount) {
      group.visible = amount > 0.01;
      for (const f of flames) {
        f.uniforms.uTime.value = time;
        f.uniforms.uAmount.value = amount;
      }
      embers.opacity = Math.min(1, 0.25 + amount * 0.5) * (0.8 + 0.2 * Math.sin(time * 2.3)) * (amount > 0.01 ? 1 : 0);
      logs.color.set('#2a1a10').lerp(new THREE.Color('#6a2a10'), Math.min(1, amount)); // kubbene får gløden
    },
    dispose() {
      group.removeFromParent();
      for (const o of owned) o.dispose();
    },
  };
}
