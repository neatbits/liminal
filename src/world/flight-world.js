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
import { createMetroCanopy } from './metro-canopy.js';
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

/** Gjennomsiktig bevegelsesuskarphet-skive som fader inn når propellen snurrer fort. */
function propBlurTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const cx = 128;
  const grad = g.createRadialGradient(cx, cx, 10, cx, cx, 124);
  grad.addColorStop(0, 'rgba(30,32,36,0.55)');
  grad.addColorStop(0.18, 'rgba(50,52,56,0.28)');
  grad.addColorStop(0.82, 'rgba(42,44,48,0.22)');
  grad.addColorStop(0.93, 'rgba(215,195,120,0.34)'); // lys tupp-stripe på propellbladene
  grad.addColorStop(1, 'rgba(40,42,46,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  // Fire svake bladstriper så skiven viser tydelig rotasjon.
  g.translate(cx, cx);
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2);
    g.fillStyle = 'rgba(20,22,26,0.26)';
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 122, -0.14, 0.14);
    g.closePath();
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Flymodellen (`models/propeller_plane.glb`): { group, seat, materials, spinProp(dt, plane) }. Origo er i høyde med
 * MICROLIGHT.WHEEL over hjulene, nesen peker mot −z. Propellen (materiale «Vertuj») skilles ut i et eget pivotpunkt rundt
 * navet og snurrer etter gassen og farten, med en bevegelsesuskarphet-skive i høy fart.
 */
function planeModel() {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  const def = OBJECTS.plane;
  const s = def.scale ?? 0.76;
  inner.scale.setScalar(s);
  // loadModel sentrerer bunnen på y = 0: flyttes ned til −MICROLIGHT.WHEEL så hjulene hviler rett på gulvet.
  inner.position.set(0, -MICROLIGHT.WHEEL, 0);
  group.add(inner);

  const materials = [];
  let propPivot = null;
  let propBlurMat = null;
  let propSpeed = 0;

  loadModel(def.file, def.turn ?? Math.PI).then((parts) => {
    for (const p of parts) {
      const g = shade(p.geometry.clone());
      const glass = /glass/i.test(p.materialName ?? '');
      const isProp = /vertuj|prop/i.test(p.materialName ?? '');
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
      if (isProp) {
        g.computeBoundingBox();
        const center = g.boundingBox.getCenter(new THREE.Vector3());
        const size = g.boundingBox.getSize(new THREE.Vector3());
        const radius = Math.max(size.x, size.y) * 0.5;
        g.translate(-center.x, -center.y, -center.z);
        propPivot = new THREE.Group();
        propPivot.position.copy(center);
        const mesh = new THREE.Mesh(g, material);
        mesh.userData.noClip = true;
        propPivot.add(mesh);
        // Bevegelsesuskarphet-skive i propellplanet for realistisk rotasjon ved høy turtall.
        const blurTex = propBlurTexture();
        propBlurMat = new THREE.MeshBasicMaterial({ map: blurTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
        materials.push(propBlurMat);
        const disc = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.98, 28), propBlurMat);
        disc.userData.noClip = true;
        propPivot.add(disc);
        inner.add(propPivot);
      } else {
        const mesh = new THREE.Mesh(g, material);
        mesh.userData.noClip = true;
        inner.add(mesh);
      }
    }
  }).catch(() => {});

  const seat = new THREE.Object3D(); // der man sitter i det åpne setet (view3d/microlight.js)
  seat.position.set(0, 0.16, -1.0);
  group.add(seat);
  group.traverse((o) => (o.userData.noClip = true));
  return {
    group,
    seat,
    materials,
    spinProp(dt, plane) {
      if (!propPivot || !plane) return;
      const active = plane.running || plane.throttle > 0.02 || plane.v > 0.4;
      const target = active ? 15 + plane.throttle * 44 + Math.min(14, plane.v * 0.9) : 0;
      propSpeed += (target - propSpeed) * Math.min(1, dt * (active ? 4.5 : 2.2));
      propPivot.rotation.z += propSpeed * dt;
      if (propBlurMat) propBlurMat.opacity = Math.max(0, Math.min(0.45, (propSpeed - 18) / 42));
    },
  };
}

/** { group, city, plane, seat, update(dt, time, camera), dispose() } – plane: tilstanden (world/microlight.js), seat: der man sitter; begge null uten fly.
 * made: byen, når den er laget i bakgrunnen (world/city-remote.js). */
export function createFlight(level, made = null) {
  const f = level.flight;
  const group = new THREE.Group();
  group.name = 'flight';
  const layout = made?.city ?? cityLayout(f, [level.w, level.h]);
  const city = createFlightCity(layout, skyOf(level), { made });
  const lights = f.route ? createFlightLights(f, cityIndex(layout)) : null;
  if (lights) group.add(lights.group);
  const canopy = f.canopy ? createMetroCanopy(f.canopy) : null;
  if (canopy) group.add(canopy.group);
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
      place();
      model?.spinProp(dt, plane);
      if (beacon) beacon.material.opacity = 0.65 + 0.35 * (0.5 + 0.5 * Math.cos(time * 1.6));
      lights?.update(time, plane);
      city.update(time, camera);
    },
    dispose() {
      city.dispose();
      lights?.dispose();
      canopy?.dispose();
      for (const m of model?.materials ?? []) {
        if (m.map && m.transparent && !m.vertexColors) m.map.dispose();
        m.dispose();
      }
      model?.group.traverse((o) => o.isMesh && o.geometry.dispose());
      beacon?.material.map.dispose();
      beacon?.material.dispose();
    },
  };
}
