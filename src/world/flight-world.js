// Flyturen i 3D (gen/flight.js, level.flight): betongbyen under (world/flight-city-mesh.js), flyet som står parkert i den vestre
// salen til man tar det (view3d/microlight.js styrer det: world/microlight.js; modellen `models/plane.glb`), lysene langs veien og ved
// rullebanen (world/flight-lights.js) og et varmt lys over døren inn til den østre salen som synes gjennom disen. Flyet flyr over hele
// kartet og forbi skjøtene, så det klippes ikke (world/clip.js).
import * as THREE from 'three';
import { skyOf } from '../core/windows.js';
import { OBJECTS } from '../core/objects.js';
import { loadModel } from './objects.js';
import { MICROLIGHT, newPlane } from './microlight.js';
import { cityLayout, cityIndex } from './flight-city.js';
import { createFlightLights } from './flight-lights.js';
import { createFlightCity } from './flight-city-mesh.js';
import { withFlash } from './flashlight.js';
import { beaconSprite } from './sea-world.js';

const SUN = new THREE.Vector3(0.35, 0.8, -0.45).normalize();

/** Skygge fra himmelen (ovenfra lysere) og sola: farger i hjørnene, som båten (world/sea-world.js). */
function shade(g) {
  const n = g.attributes.normal;
  if (!n) return g;
  const colors = new Float32Array(n.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i);
    colors.fill(0.54 + 0.22 * (v.y + 1) * 0.5 + 0.28 * Math.max(0, v.dot(SUN)), i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/**
 * Flymodellen (`models/plane.glb`): { group, seat, materials }. Origo er setet (world/microlight.js: WHEEL over hjulene),
 * nesen peker mot −z. Cockpit-glasset gjøres gjennomsiktig så man har fri sikt ut når man flyr.
 */
function planeModel() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const def = OBJECTS.plane;
  const s = def.scale ?? 0.6;
  inner.scale.setScalar(s);
  // loadModel sentrerer bunnen på y = 0: flyttes ned til −MICROLIGHT.WHEEL så hjulene hviler rett på gulvet.
  inner.position.set(0, -MICROLIGHT.WHEEL, 0);
  group.add(inner);

  const materials = [];
  loadModel(def.file, def.turn ?? Math.PI).then((parts) => {
    for (const p of parts) {
      const g = shade(p.geometry.clone());
      const glass = /glass/i.test(p.materialName ?? '');
      const material = new THREE.MeshBasicMaterial({
        map: p.map ?? null,
        color: p.color.clone(),
        vertexColors: true,
        alphaTest: p.alphaTest || 0,
        side: p.side,
        transparent: glass || p.transparent,
        opacity: glass ? 0.24 : p.opacity ?? 1,
        depthWrite: !glass,
      });
      withFlash(material, p.color.toArray());
      materials.push(material);
      const mesh = new THREE.Mesh(g, material);
      mesh.userData.noClip = true;
      inner.add(mesh);
    }
  }).catch(() => {});

  const seat = new THREE.Object3D(); // der man sitter i cockpiten (view3d/microlight.js)
  seat.position.set(0, 0.35, -0.35);
  group.add(seat);
  group.traverse((o) => (o.userData.noClip = true));
  return { group, seat, materials };
}

/** { group, city, plane, seat, update(dt, time, camera), dispose() } – plane: tilstanden (world/microlight.js), seat: der man sitter; begge null uten fly. */
export function createFlight(level) {
  const f = level.flight;
  const group = new THREE.Group();
  group.name = 'flight';
  const layout = cityLayout(f, [level.w, level.h]);
  const city = createFlightCity(layout, skyOf(level));
  const lights = f.route ? createFlightLights(f, cityIndex(layout)) : null;
  if (lights) group.add(lights.group);
  // Nivåene man går i byen (gen/city-levels.js) har ikke noe fly.
  const plane = f.plane ? newPlane(f.plane, f.floor) : null;
  const model = plane ? planeModel() : null;
  if (model) group.add(model.group);
  const beacon = f.beacon ? beaconSprite(f.beacon) : null;
  if (beacon) {
    beacon.userData.noClip = true;
    group.add(beacon);
  }
  const place = () => {
    if (!model) return;
    model.group.position.set(plane.x, plane.y, plane.z);
    model.group.rotation.set(plane.pitch, plane.yaw, plane.roll, 'YXZ');
  };
  place();
  return {
    group,
    city,
    plane,
    seat: model?.seat ?? null,
    place,
    /** Tilbake der det sto (nivået begynner på nytt). */
    reset() {
      if (plane) Object.assign(plane, newPlane(f.plane, f.floor));
      place();
    },
    update(dt, time, camera) {
      void dt;
      place();
      if (beacon) beacon.material.opacity = 0.65 + 0.35 * (0.5 + 0.5 * Math.cos(time * 1.6));
      lights?.update(time, plane);
      city.update(time, camera);
    },
    dispose() {
      city.dispose();
      lights?.dispose();
      for (const m of model?.materials ?? []) m.dispose();
      model?.group.traverse((o) => o.isMesh && o.geometry.dispose());
      beacon?.material.map.dispose();
      beacon?.material.dispose();
    },
  };
}
