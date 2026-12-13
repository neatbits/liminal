// Visere som går etter den virkelige klokken på datamaskinen (schoolclock, core/object-catalog-story.js `live`): Noclip nivå 29,
// der klokkene i alle klasserommene viser riktig tid (brev 29, gen/scene-early.js). Skiven er bygget som en vanlig gjenstand
// (world/props-scenes.js); viserne er egne meshes på den, og world/objects.js holder klokken utenfor de samlede gjenstandene.
import * as THREE from 'three';

const HANDS = [
  // [lengde, bredde, farge, dybde foran skiven]: time-, minutt- og sekundviser.
  [0.085, 0.014, '#1b1b1b', 0.004],
  [0.13, 0.009, '#1b1b1b', 0.007],
  [0.14, 0.003, '#a82a1f', 0.01],
];
const shared = new Map();

function hand([len, wide, color, lift]) {
  if (!shared.has(color + len)) {
    const geometry = new THREE.BoxGeometry(wide, len * 1.2, 0.002).translate(0, len * 0.4, 0); // litt bak navet
    shared.set(color + len, { geometry, material: new THREE.MeshBasicMaterial({ color }) });
  }
  const { geometry, material } = shared.get(color + len);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = lift;
  return mesh;
}

/** Viserne midt på skiven til gjenstanden `item` (forsiden mot +z lokalt). Returnerer navet. */
export function addHands(item) {
  const box = new THREE.Box3();
  for (const child of item.children) {
    child.geometry.computeBoundingBox();
    box.union(child.geometry.boundingBox);
  }
  const hub = new THREE.Group();
  hub.position.set((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.max.z);
  for (const spec of HANDS) hub.add(hand(spec));
  item.add(hub);
  item.userData.hands = hub;
  return hub;
}

/** Vinklene (radianer, med klokken fra kl. 12) for time-, minutt- og sekundviseren ved tiden `date`. */
export function handAngles(date) {
  const s = date.getSeconds() + date.getMilliseconds() / 1000;
  const m = date.getMinutes() + s / 60;
  const h = (date.getHours() % 12) + m / 60;
  return [(h / 12) * Math.PI * 2, (m / 60) * Math.PI * 2, (Math.floor(s) / 60) * Math.PI * 2]; // sekundviseren hopper
}

/** Stiller viserne på alle klokkene (hub fra addHands) etter tiden nå. */
export function setHands(hubs, date = new Date()) {
  const angles = handAngles(date);
  for (const hub of hubs) hub.children.forEach((mesh, k) => { mesh.rotation.z = -angles[k]; });
}
