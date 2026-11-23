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

export const BEACON = { SIZE: 3.2, COLOR: '#ffc27a', PULSE: 4, LOW: 0.7 }; // m, farge, sekunder per pust, svakest

/** Et rundt lys som tegnes oppå tåken (additivt, uten tåke): havnelyset. */
function beaconSprite([x, y, z]) {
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
    inner.add(new THREE.Mesh(g, material));
  }
  return hullShape(hull);
}

/** { group, boat, helm, update(dt, time), clip(water), dispose() } – boat: tilstanden (world/sea-boat.js), helm: der man står (verden via getWorldPosition). */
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
    update(dt, time) {
      floatSea(boat, seaHeight(level, time), dt);
      place();
      if (water && shape) {
        hull.updateWorldMatrix(true, false);
        hull.getWorldPosition(v);
        water.setHull(v.x, v.z, boat.yaw, shape, v.y - SEA_BOAT.DRAFT, boat.pitch, boat.roll);
      }
      if (beacon) beacon.material.opacity = BEACON.LOW + (1 - BEACON.LOW) * (0.5 + 0.5 * Math.cos((time / BEACON.PULSE) * Math.PI * 2));
    },
    dispose() {
      for (const m of materials) m.dispose();
      inner.traverse((m) => m.isMesh && m.geometry.dispose());
      beacon?.material.map.dispose();
      beacon?.material.dispose();
    },
  };
}
