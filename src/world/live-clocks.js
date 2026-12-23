// Visere som går etter den virkelige klokken på datamaskinen (`def.live` i objektkatalogen):
// gjelder både schoolclock (nivå 29) og alle vanlige veggklokker (`clock`) og vekkerklokker (`alarmclock`)
// rundt i nivåene. For GLB-klokker med faste visere (`cover: true`) legges en ren tallskive over før de levende viserne.
import * as THREE from 'three';

const HANDS = [
  // [relativ lengde, relativ bredde, farge, dybde foran skiven]: time-, minutt- og sekundviser.
  [0.54, 0.088, '#1b1b1b', 0.004],
  [0.82, 0.056, '#1b1b1b', 0.007],
  [0.88, 0.02, '#a82a1f', 0.01],
];
const shared = new Map();
let dialTex = null;
let clockOffsetMs = 0;

/** Forskyver tiden klokkene viser (f.eks. etter en natt i teltet i Noclip). */
export function setClockOffset(ms = 0) {
  clockOffsetMs = Number.isFinite(ms) ? ms : 0;
}

/** Prosedyral tallskive med 12 timemarkører og 60 minuttsstreker (brukes over GLB-klokker med frosne visere). */
function dialTexture() {
  if (dialTex) return dialTex;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d'), r = S / 2;
  const g = ctx.createRadialGradient(r, r, r * 0.1, r, r, r);
  g.addColorStop(0, '#f4f1e8');
  g.addColorStop(0.86, '#ebe6da');
  g.addColorStop(1, '#cfcabd');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  ctx.translate(r, r);
  for (let i = 0; i < 60; i++) {
    const major = i % 5 === 0;
    const a = (i / 60) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = major ? '#1e1d1b' : '#6c6a63';
    ctx.fillRect(major ? -2.5 : -1, -r * 0.9, major ? 5 : 2, major ? r * 0.16 : r * 0.08);
    ctx.restore();
  }
  dialTex = new THREE.CanvasTexture(c);
  dialTex.colorSpace = THREE.SRGBColorSpace;
  return dialTex;
}

/** Leser gjennomsnittlig bakt lys fra klokkens egen geometri, så skiven er mørk i mørke rom. */
function sampleClockLight(item) {
  const attr = item.children[0]?.geometry?.attributes?.aLight;
  if (!attr || !attr.count) return new THREE.Color(0.85, 0.85, 0.85);
  let r = 0, g = 0, b = 0;
  const step = Math.max(1, Math.floor(attr.count / 16));
  let n = 0;
  for (let i = 0; i < attr.count; i += step) {
    r += attr.getX(i); g += attr.getY(i); b += attr.getZ(i); n++;
  }
  return new THREE.Color(Math.min(1.1, r / n + 0.06), Math.min(1.1, g / n + 0.06), Math.min(1.1, b / n + 0.06));
}

function hand([relLen, relWide, color, lift], radius) {
  const len = relLen * radius;
  const wide = Math.max(0.0018, relWide * radius);
  const key = `${color}:${len.toFixed(4)}:${wide.toFixed(4)}`;
  if (!shared.has(key)) {
    const geometry = new THREE.BoxGeometry(wide, len * 1.2, 0.002).translate(0, len * 0.4, 0); // litt bak navet
    shared.set(key, { geometry, material: new THREE.MeshBasicMaterial({ color }) });
  }
  const { geometry, material } = shared.get(key);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.z = lift;
  return mesh;
}

/**
 * Viserne midt på skiven til gjenstanden `item` (forsiden mot +z lokalt). Returnerer navet.
 * @param opts true (ren skive, f.eks. schoolclock) eller { cover: true, radius?: 0.42, cy?: 0.5 } for GLB-klokker
 */
export function addHands(item, opts = true) {
  const box = new THREE.Box3();
  for (const child of item.children) {
    child.geometry.computeBoundingBox();
    box.union(child.geometry.boundingBox);
  }
  const w = box.max.x - box.min.x;
  const h = box.max.y - box.min.y;
  const cfg = typeof opts === 'object' && opts ? opts : {};
  const radius = Math.min(w, h) * (cfg.radius ?? 0.44);
  const cy = box.min.y + h * (cfg.cy ?? 0.5);
  const hub = new THREE.Group();
  hub.position.set((box.min.x + box.max.x) / 2, cy, box.max.z);
  if (cfg.cover) {
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 28),
      new THREE.MeshBasicMaterial({ map: dialTexture(), color: sampleClockLight(item) }),
    );
    face.position.z = 0.0015;
    hub.add(face);
  }
  const hands = [];
  for (const spec of HANDS) {
    const m = hand(spec, radius);
    hub.add(m);
    hands.push(m);
  }
  hub.userData.hands = hands;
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

/** Stiller viserne på alle klokkene (hub fra addHands) etter tiden nå (pluss eventuell søvnforskyvning). */
export function setHands(hubs, date = new Date(Date.now() + clockOffsetMs)) {
  const angles = handAngles(date);
  for (const hub of hubs) {
    const list = hub.userData.hands ?? hub.children;
    list.forEach((mesh, k) => { mesh.rotation.z = -angles[k]; });
  }
}
