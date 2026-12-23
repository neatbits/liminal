// Havet i 3D (gen/sea.js, level.sea): båten som ligger fortøyd ved bryggen og vugger på bølgene til man tar roret (view3d/sea-boat.js
// styrer den: world/sea-boat.js), og lyset over havnen på den andre siden, som synes gjennom disen (ingen tåke på det). Båten er én
// modell (`boat`) med lyset fra lysfeltet der den lå, og lysere flater oppover (himmelen) – den flytter seg, så lyset bakes ikke.
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';
import { OBJECTS } from '../core/objects.js';
import { loadModel } from './objects.js';
import { withFlash } from './flashlight.js';
import { SEA_BOAT, seaBoat, floatSea, hullShape } from './sea-boat.js';
import { seaHeight } from './sea.js';
import { skyOf } from '../core/windows.js';
import { cityLayout } from './flight-city.js';
import { createFlightCity } from './flight-city-mesh.js';
import { createBreakwaters } from './sea-breakwater.js';

export const BEACON = { SIZE: 3.2, COLOR: '#ffc27a', PULSE: 4, LOW: 0.7 }; // m, farge, sekunder per pust, svakest

/** Et rundt lys som tegnes oppå tåken (additivt, uten tåke): havnelyset (og lyset over landingsbalkongen, world/flight-world.js). */
export function beaconSprite([x, y, z]) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(255,240,215,0.9)');
  grad.addColorStop(0.45, 'rgba(255,200,140,0.25)');
  grad.addColorStop(1, 'rgba(255,180,110,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map, color: BEACON.COLOR, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(BEACON.SIZE);
  sprite.renderOrder = 5;
  return sprite;
}

const HULL = 'BARCA-ESTERNO'; // skroget utenpå i modellen: der vannlinjen måles

/**
 * Båtmodellen med vannlinjen i origo (inner: kjølen DRAFT under), sentrert som gjenstandene. Returnerer formen rundt vannlinjen (world/sea-boat.js
 * hullShape), som vannet klippes etter.
 */
async function boatModel(inner, light, materials) {
  const def = OBJECTS.boat;
  const parts = await loadModel(def.file, def.turn ?? 0);
  const hull = parts.filter((p) => p.materialName === HULL).map((p) => ({ pos: p.geometry.attributes.position.array, index: p.geometry.index?.array }));
  for (const p of parts) {
    const g = p.geometry.clone(); // modellene deles (world/objects.js): egne farger her
    const n = g.attributes.normal;
    const colors = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) colors.fill(0.6 + 0.4 * Math.max(-0.5, n.getY(i)), i * 3, i * 3 + 3); // himmelen ovenfra
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.MeshBasicMaterial({ map: p.map ?? null, color: p.color.clone().multiply(light), vertexColors: true, alphaTest: p.alphaTest || 0, side: p.side });
    withFlash(material, [1, 1, 1]);
    materials.push(material);
    const mesh = new THREE.Mesh(g, material);
    mesh.userData.noClip = true; // båten kan seile forbi skjøtene i Noclip ut til moloene
    inner.add(mesh);
  }
  return hullShape(hull);
}

/** Betongbyen langs høyre side (+z) av overfarten: lang kai-mur ut i disen, sjøfront-blokker og hele byen bak. */
function waterfrontCity(level) {
  const ground = 0.28; // byens gateplan, godt over vannflaten og 12 cm under kaimurens topp (ingen z-fighting)
  const blocks = [
    // Kontinuerlig betongkai / molo langs sørsiden (+z) som fortsetter langt ut i disen vest og øst (topp på 0,40 m).
    [-360, -6, 59.05, 480, 0.4, 65.5, 2],
    // Brutalistiske sjøfront-blokker rett bak kaien (48–94 m høye) med to himmelbroer mellom dem.
    [-46, ground, 68, -14, 56, 90, 0],
    [-2, ground, 67, 24, 78, 88, 0],
    [32, ground, 69, 54, 48, 86, 0],
    [60, ground, 66, 86, 94, 89, 0],
    [94, ground, 68, 122, 68, 92, 0],
    [132, ground, 67, 166, 86, 90, 0],
    [22, 34, 74, 34, 36.8, 78, 2], // gangbro mellom to sjøfront-tårn
    [52, 42, 73, 62, 44.8, 77, 2],
  ];
  // Fortøyningspullerter langs kaikanten.
  for (let x = -40; x <= 160; x += 12) blocks.push([x - 0.25, 0.4, 59.35, x + 0.25, 1.2, 59.85, 2]);
  const spec = {
    ground,
    keep: [[-700, -700, 900, 65]], // helt åpent hav nord for kaien (z < 65)
    blocks,
    origin: [240, 120],
  };
  const city = createFlightCity(cityLayout(spec, [level.w, level.h]), skyOf(level));
  // Klipp byens gateplan 5 cm foran kaimuren (z < 59.0) så ingenting ligger i selve klippeplanet.
  city.setHoles([[-2000, -50, -2000, 2000, 50, 59.0]]);
  city.group.traverse((m) => (m.userData.noClip = true));
  return city;
}

/** { group, boat, helm, update(dt, time, camera), clip(water), dispose() } – boat: tilstanden (world/sea-boat.js), helm: der man står (verden via getWorldPosition). */
export function createSea(level, field) {
  const group = new THREE.Group();
  group.name = 'sea';
  const boat = seaBoat(level.sea.boat, WATER_SURFACE);
  const hull = new THREE.Group(); // i vannlinjen, vippes med bølgene
  const inner = new THREE.Group();
  inner.position.y = -SEA_BOAT.DRAFT;
  hull.add(inner);
  const helm = new THREE.Object3D();
  helm.position.set(SEA_BOAT.HELM[0], SEA_BOAT.DECK - SEA_BOAT.DRAFT, SEA_BOAT.HELM[1]);
  hull.add(helm);
  group.add(hull);
  const city = waterfrontCity(level);
  group.add(city.group);
  const breakwaters = createBreakwaters();
  group.add(breakwaters.group);
  const s = field ? field.sample(boat.x, 1.5, boat.z, 0, 1, 0) : [1, 1, 1, 0, 0, 0, 0];
  const materials = [];
  let shape = null; // formen i vannlinjen, når modellen er lastet
  const ready = boatModel(inner, new THREE.Color(s[0], s[1], s[2]), materials).then((w) => (shape = w)).catch(() => {}); // uten modell: ingen båt
  const beacon = level.sea.beacon ? beaconSprite(level.sea.beacon) : null;
  if (beacon) group.add(beacon);
  const place = () => {
    hull.position.set(boat.x, boat.heave, boat.z);
    hull.rotation.set(boat.pitch, boat.yaw, boat.roll, 'YXZ');
  };
  place();
  let water = null; // vannet som klippes inne i skroget (world/water/water.js setHull)
  const v = new THREE.Vector3();
  return {
    group,
    boat,
    helm,
    ready,
    /** Vannet i verdenen: inne i skroget tegnes det ikke (ellers sto det over dørken i bølgene). */
    clip(w) {
      water = w;
    },
    update(dt, time, camera) {
      floatSea(boat, seaHeight(level, time), dt);
      place();
      city.update(time, camera);
      breakwaters.update(time);
      if (water && shape) {
        hull.updateWorldMatrix(true, false);
        hull.getWorldPosition(v);
        water.setHull(v.x, v.z, boat.yaw, shape, v.y - SEA_BOAT.DRAFT, boat.pitch, boat.roll);
      }
      if (beacon) beacon.material.opacity = BEACON.LOW + (1 - BEACON.LOW) * (0.5 + 0.5 * Math.cos((time / BEACON.PULSE) * Math.PI * 2));
    },
    dispose() {
      city.dispose();
      breakwaters.dispose();
      for (const m of materials) m.dispose();
      inner.traverse((m) => m.isMesh && m.geometry.dispose());
      beacon?.material.map.dispose();
      beacon?.material.dispose();
    },
  };
}
