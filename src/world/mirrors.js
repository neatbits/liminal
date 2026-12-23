// Speilene over vaskene (gjenstanden `mirror`, world/props-rooms.js) speiler rommet i gåmodus. Én speiling om gangen: det nærmeste
// speilet man ser forsiden av, innen NEAR m, får en Reflector lagt rett foran glasset (de andre er matt glass, som før). Den
// tegnes bare når den er i bildet, i et lite mål, uten vann og fjerne møbler – som gulvspeilet i kjøpesenteret
// (world/floor-reflection.js). Kroppen man går i (view3d/player-body.js) vises mens speilbildet tegnes – unntatt i et speil merket
// noSelf (speilgangen i Noclip, gen/seam-pieces.js), som viser gangen, men ikke deg. Høye speil: mirror i katalogen (glassets mål).
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { objectPose, FACING } from '../core/object-pose.js';
import { OBJECTS } from '../core/object-catalog.js';

const NEAR = 7; // m: lenger unna står speilet matt
const FAR_OBJECTS = 14; // m fra kameraet: møbler lenger unna er ikke med i speilbildet
const GLASS = [0.52, 0.72, 0.38]; // bredde, høyde og midten over gjenstandens bunn (props-rooms.js mirror)
const HIDDEN = ['water']; // vannet har sin egen speiling (world/water/water.js): ikke speiling i speilingen
const sphere = new THREE.Sphere();
const origin = new THREE.Vector3();
const toCamera = new THREE.Vector3();
const frustum = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const box = new THREE.Box3();
const center = new THREE.Vector3();
const size = new THREE.Vector3();
const seen = new THREE.Vector3();

/** Glassets midtpunkt og retning for hvert speil i rommet (lokale koordinater). */
export function mirrorPanes(level) {
  return (level.objects ?? []).filter((o) => o.id === 'mirror' || OBJECTS[o.id]?.mirror).map((o) => {
    const p = objectPose(level, o);
    const [fx, fz] = FACING[o.rot & 3];
    const front = (fx ? p.w : p.d) / 2 + 0.004; // foran glasset
    const [w, h, y] = OBJECTS[o.id]?.mirror ?? GLASS;
    return { x: p.x + fx * front, y: p.y + y, z: p.z + fz * front, fx, fz, w, h, noSelf: !!o.noSelf };
  });
}

function farObject(o, camera) {
  if (!o.isMesh || !(o.name === 'objectBatch' || o.parent?.parent?.name === 'objects')) return false;
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
  sphere.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
  return sphere.distanceToPoint(camera.position) > FAR_OBJECTS;
}

/** null når rommet ikke har speil; ellers { attach, setEnabled, setSize, render, dispose }. */
export function createMirrors(level) {
  const panes = mirrorPanes(level);
  if (!panes.length) return null;
  const geometry = new THREE.PlaneGeometry(GLASS[0], GLASS[1]);
  const reflector = new Reflector(geometry, { textureWidth: 448, textureHeight: 620, clipBias: 0.003, color: 0xc9d1d0, multisample: 0 });
  reflector.name = 'mirrorReflection';
  const renderMirror = reflector.onBeforeRender;
  reflector.onBeforeRender = () => {}; // tegnes i render() før hovedbildet, ikke midt i det
  reflector.visible = false;
  let enabled = false, group = null, self = null;
  return {
    attach(value) {
      group = value;
      group.add(reflector);
    },
    setEnabled(on) {
      enabled = on;
      if (!on) reflector.visible = false;
    },
    setSize() {}, // fast, lite mål: speilet er en halv meter bredt
    render(renderer, scene, camera) {
      if (!enabled || !group) return;
      group.getWorldPosition(origin); // områdene i Noclip er flyttet
      const c = camera.position;
      let best = null, bestD = NEAR;
      camera.updateMatrixWorld(true);
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const p of panes) {
        const [x, y, z] = [origin.x + p.x, origin.y + p.y, origin.z + p.z];
        toCamera.set(c.x - x, c.y - y, c.z - z);
        const d = toCamera.length();
        if (d >= bestD || toCamera.x * p.fx + toCamera.z * p.fz <= 0.05) continue; // bak speilet, eller langs veggen
        box.setFromCenterAndSize(center.set(x, y, z), size.set(p.w, p.h, p.w));
        if (!frustum.intersectsBox(box)) continue;
        if (reflector.material.clippingPlanes?.some((pl) => pl.distanceToPoint(seen.set(x, y, z)) < 0)) continue; // klippet bort (Noclip: naboens side av skjøten)
        [best, bestD] = [p, d];
      }
      reflector.visible = !!best;
      if (!best) return;
      reflector.position.set(best.x, best.y, best.z); // lokalt i gruppen (som kan være flyttet: etasjer, områdene i Noclip)
      reflector.rotation.set(0, Math.atan2(best.fx, best.fz), 0);
      reflector.scale.set(best.w / GLASS[0], best.h / GLASS[1], 1);
      reflector.updateMatrixWorld(true); // resten av scenen er oppdatert (view3d/postfx.js)
      const hidden = [];
      group.traverse((o) => {
        if (!o.visible || o === reflector) return;
        if (HIDDEN.includes(o.name) || farObject(o, camera)) {
          hidden.push(o);
          o.visible = false;
        }
      });
      if (self?.parent !== scene) self = scene.getObjectByName('playerBody') ?? null; // kroppen man går i synes i speilet (view3d/player-body.js)
      if (self) self.visible = !best.noSelf;
      try { renderMirror.call(reflector, renderer, scene, camera); }
      finally {
        for (const o of hidden) o.visible = true;
        if (self) self.visible = false;
      }
    },
    dispose() {
      reflector.dispose();
      geometry.dispose();
    },
  };
}
