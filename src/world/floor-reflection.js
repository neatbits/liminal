// One half-resolution planar reflection for the current mall storey. Other floors keep
// their lamp glints. Reduced effects retain the inexpensive gloss shader.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { groundAt } from '../core/heights.js';
import { getTheme } from '../core/themes.js';

export const FLOOR_REFLECTION_PARS = /* glsl */ `
uniform sampler2D uFloorMirror;
uniform mat4 uFloorMatrix;
uniform float uFloorHeight, uFloorMirrorOn;
// p: lokal posisjon (gulvhøyden i området), world: i verden (speilets teksturmatrise; i Noclip er områdene flyttet).
vec3 floorReflection(vec3 p, vec3 world, vec3 N, vec3 V, float mask) {
  if (uFloorMirrorOn < 0.5 || abs(p.y - uFloorHeight) > 0.03 || abs(N.y) < 0.95) return vec3(0.0);
  vec4 q = uFloorMatrix * vec4(world, 1.0);
  vec2 uv = q.xy / q.w;
  if (q.w <= 0.0 || any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return vec3(0.0);
  float fres = 0.10 + 0.28 * pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
  vec3 reflected = texture2D(uFloorMirror, uv).rgb;
  // A clipped reflection can contain non-finite HDR pixels; compress hot highlights so close lights don't explode bloom.
  if (any(notEqual(reflected, reflected))) return vec3(0.0);
  vec3 clean = clamp(reflected, vec3(0.0), vec3(16.0));
  clean = clean / (1.0 + clean * 0.5);
  return clean * mask * fres;
}`;

const HIDDEN = ['floor', 'shopFloor', 'water', 'mallRoofGlass', 'mallRoofFrame', 'mallRoofGlow'];
const MIRROR_OBJECTS = 12; // m: furniture farther away than this is not drawn into the floor mirror
const sphere = new THREE.Sphere();
const origin = new THREE.Vector3();
const toLocal = new THREE.Matrix4();

/** A piece of furniture (or a batch of it) entirely farther than MIRROR_OBJECTS from the camera. */
function farObject(o, camera) {
  if (!o.isMesh || !(o.name === 'objectBatch' || o.parent?.parent?.name === 'objects')) return false;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
  return sphere.distanceToPoint(camera.position) > MIRROR_OBJECTS;
}

export function createFloorReflection(level, shared) {
  if (!getTheme(level.theme).surfaces?.floor?.mirror) return null; // speilgulvet (kjøpesenteret, glassgården)
  const geometry = new THREE.PlaneGeometry(level.w, level.h);
  const reflector = new Reflector(geometry, { textureWidth: 512, textureHeight: 512, clipBias: 0.003, multisample: 0 });
  reflector.rotation.x = -Math.PI / 2;
  Object.assign(shared, {
    uFloorMirror: { value: reflector.getRenderTarget().texture },
    // Reflektorens textureMatrix tar punkter i speilflatens egne koordinater (den er dreid og flyttet til midten av rommet);
    // gulvet slår opp med verdenskoordinater, så den ganges med den inverse plasseringen (worldMatrix). Med textureMatrix
    // rett på verdenspunkter hentet hver piksel speilbildet fra et helt annet sted: store, skarpe lyse kiler som gled over
    // gulvet mens man gikk.
    uFloorMatrix: { value: new THREE.Matrix4() },
    uFloorHeight: { value: 0 },
    uFloorMirrorOn: { value: 0 },
  });
  let enabled = false, wait = 0, group, self = null;
  return {
    attach(value) { group = value; },
    setEnabled(on) {
      const next = !!on;
      if (next && !enabled) wait = 1; // hopp over første overgangsramme så Reflector ikke stabler på _cross
      enabled = next;
      shared.uFloorMirrorOn.value = next && !wait ? 1 : 0;
    },
    setSize(w, h) { reflector.getRenderTarget().setSize(Math.max(1, Math.min(1024, Math.round(w / 2))), Math.max(1, Math.min(1024, Math.round(h / 2)))); },
    render(renderer, scene, camera) {
      if (!enabled || !group) return;
      if (wait > 0) { wait--; shared.uFloorMirrorOn.value = 0; return; }
      // Rommet kan være flyttet (områdene i Noclip): gulvet slås opp lokalt, men speilet står i verden. Med speilet på feil
      // sted gled speilbildene av bordene over gulvet mye fortere enn man gikk, som mørke skygger.
      group.getWorldPosition(origin);
      const c = camera.position;
      const floor = groundAt(level, c.x - origin.x, c.z - origin.z, c.y - origin.y);
      shared.uFloorHeight.value = floor;
      reflector.position.set(origin.x + level.w / 2, origin.y + floor + 0.002, origin.z + level.h / 2);
      reflector.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);
      // Hide reflecting surfaces together so water and floors never reflect recursively. Contact
      // shadows lie on the mirror plane itself, and distant furniture is a few dim pixels at half
      // resolution: leaving both out roughly halves the draw calls of this pass. The glass roof is
      // left out too: its bright sky made the frame beams blurred dark bands on the tiles, which
      // slid across the floor while walking (the roof is far up) and read as moving shadows.
      const hidden = [];
      group.traverse(o => {
        if (!o.visible) return;
        const shadow = o.name === 'contactShadow' || o.userData.source === 'contactShadow';
        if (shadow || HIDDEN.includes(o.name) || o.name.startsWith('shopFloor_') || farObject(o, camera)) {
          hidden.push(o);
          o.visible = false;
        }
      });
      shared.uFloorMirrorOn.value = 0;
      if (self?.parent !== scene) self = scene.getObjectByName('playerBody') ?? null; // kroppen man går i, speilet i gulvet (view3d/player-body.js)
      if (self) self.visible = true;
      try {
        reflector.onBeforeRender(renderer, scene, camera);
        shared.uFloorMatrix.value.multiplyMatrices(reflector.material.uniforms.textureMatrix.value, toLocal.copy(reflector.matrixWorld).invert());
      }
      finally { for (const o of hidden) o.visible = true; shared.uFloorMirrorOn.value = 1; if (self) self.visible = false; }
    },
    dispose() { reflector.dispose(); geometry.dispose(); },
  };
}
