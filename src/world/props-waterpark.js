// Badelandet i grotten på Noclip 26 (gen/scene-waterpark.js, core/object-catalog-places.js): livredderstolen, høyttaleren på en stang
// ute i vannet, mikrofonen i livredderbua og de kunstige fjellblokkene. Forsiden mot +z og bunnen i y = 0.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';

/** Rør fra a til b ([x, y, z]). */
function rod(r, a, b, seg = 8) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
}

/** Livredderstolen: høy hvit ramme med stige foran, rødt sete og redningsbøye med hvite refleksbånd på siden. */
export function lifeguard() {
  const white = [];
  for (const x of [-0.45, 0.45]) {
    white.push(rod(0.04, [x, 0, 0.5], [x * 0.8, 1.75, 0.1]), rod(0.04, [x, 0, -0.45], [x * 0.8, 1.75, -0.15]));
    white.push(rod(0.025, [x * 0.95, 0.6, 0.38], [x * 0.95, 0.6, -0.36]), rod(0.025, [x * 0.88, 1.2, 0.25], [x * 0.88, 1.2, -0.25]));
  }
  for (let y = 0.3; y < 1.7; y += 0.28) white.push(box(0.72, 0.04, 0.1, 0, y, 0.5 - y * 0.23)); // trinnene
  const ring = new THREE.TorusGeometry(0.22, 0.06, 10, 22).rotateY(Math.PI / 2).translate(0.56, 1.15, 0);
  const bands = [0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((a) =>
    cylinder(0.064, 0.055, 0, 0, 0, 12).rotateX(a + Math.PI / 2).translate(0.56, 1.15 + Math.cos(a) * 0.22, Math.sin(a) * 0.22),
  );
  const tex = propTextures();
  return parts([
    { color: '#f3f1ea', map: tex.woodGrain, geoms: white },
    { color: '#d8322c', map: tex.vinylPad, arm: tex.vinylArm, geoms: [box(0.78, 0.08, 0.5, 0, 1.8, -0.02), box(0.78, 0.5, 0.06, 0, 2.08, -0.27), box(0.06, 0.24, 0.4, -0.39, 1.95, -0.02), box(0.06, 0.24, 0.4, 0.39, 1.95, -0.02)] },
    { color: '#f06a2a', finish: 'paint', geoms: [ring] },
    { color: '#f6f6f2', finish: 'paint', geoms: bands },
    { color: '#aeb5ba', finish: 'steel', geoms: [box(0.06, 0.04, 0.08, 0.49, 1.37, 0)] },
  ]);
}

/** Høyttaleren over vannet: galvanisert stålstang med to lakkerte trakthøyttalere, indre driver-kjegle og koblingsboks. */
export function paspeaker() {
  const tex = propTextures();
  const horn = (dir) => new THREE.CylinderGeometry(0.22, 0.07, 0.42, 16, 1, true).rotateX(Math.PI / 2 * dir).translate(0, 3.7, dir * 0.26);
  const cone = (dir) => new THREE.CylinderGeometry(0.065, 0.02, 0.14, 12).rotateX(Math.PI / 2 * dir).translate(0, 3.7, dir * 0.22);
  return parts([
    { color: '#9ea6ac', map: tex.brushedSteel, finish: 'steel', geoms: [cylinder(0.058, 3.9, 0, 1.95, 0, 12), box(0.08, 0.08, 0.62, 0, 3.75, 0), cylinder(0.18, 0.08, 0, 0.04, 0, 14), box(0.06, 0.2, 0.06, 0, 3.55, 0.07)] },
    { color: '#dfdcd2', finish: 'paint', geoms: [horn(1), horn(-1)] },
    { color: '#24272a', finish: 'steel', geoms: [box(0.11, 0.18, 0.11, 0, 3.55, 0), cone(1), cone(-1)] },
  ]);
}

/** Mikrofonen i livredderbua: tung fot, svanehals og et rødt lys som viser at den er på. */
export function microphone() {
  const neck = [];
  let [x, y, z] = [0, 0.04, -0.02];
  for (let k = 0; k < 8; k++) {
    const t = (k + 1) / 8;
    const n = [0, 0.04 + t * 0.26, -0.02 + Math.sin(t * Math.PI * 0.6) * 0.1];
    neck.push(rod(0.008, [x, y, z], n, 6));
    [x, y, z] = n;
  }
  return parts([
    { color: '#26282b', geoms: [cylinder(0.07, 0.03, 0, 0.015, 0, 16), ...neck] },
    { color: '#3a3d41', geoms: [new THREE.CylinderGeometry(0.022, 0.016, 0.08, 12).rotateX(-1.2).translate(x, y + 0.01, z + 0.03)] },
    { color: '#ff3b2a', unlit: true, geoms: [box(0.02, 0.008, 0.012, 0.03, 0.034, 0.05)] },
  ]);
}

const ROCK = ['#8c7e6e', '#7f7264', '#968878'];

/** En sammenhengende steinklump: glatt kule med sammenslåtte hjørner, bulket av lav, myk støy (ingen krystallflater). */
export function boulder(r, sx, sy, sz, x, y, z, v) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const m = mergeVertices(g);
  g.dispose();
  const p = m.attributes.position;
  const uvs = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [px, py, pz] = [p.getX(i), p.getY(i), p.getZ(i)];
    const n = Math.sin(px * 2.3 + v * 1.7) * Math.cos(pz * 1.9 - v) * 0.5 + Math.sin(py * 3.1 + px * 1.3 + v) * 0.3 + Math.sin(pz * 5.3 + py * 4.1) * 0.06;
    const ridge = 0.5 - Math.abs(Math.sin(px * 3.7 + pz * 2.9 + v * 2.3)); // skarpe rygger og kløfter, som støpt fjell
    const k = r * (1 + 0.15 * n + 0.12 * ridge);
    const yy = Math.max(-0.2, py);
    // Lagdeling: flatene trappes svakt i høyden, så blokken får avsatser i stedet for å bli en glatt bolle.
    p.setXYZ(i, px * k * sx + x, (yy + 0.05 * Math.sin(yy * 11 + v)) * k * sy + y, pz * k * sz + z);
    uvs[i * 2] = Math.atan2(px, pz) / (Math.PI * 2) + 0.5;
    uvs[i * 2 + 1] = yy * 0.6 + 0.5;
  }
  m.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  m.computeVertexNormals();
  return m;
}

/** En kunstig fjellblokk (key rock:v): to-tre sammenvokste, avrundede klumper i sandstein og noen småstein ved foten. */
export function rock(key) {
  const v = +key.split(':')[1] || 0;
  let seed = 17 + v * 131;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const main = [boulder(1, 1.05, 0.85, 0.9, 0, 0.2, 0, v), boulder(0.62, 1, 1.15, 1, 0.55 - rand() * 0.3, 0.85, -0.15, v + 3)];
  if (v % 2) main.push(boulder(0.5, 1.1, 0.7, 1, -0.6, 0.15, 0.35, v + 7));
  const pebbles = [];
  for (let k = 0; k < 4; k++) pebbles.push(boulder(0.12 + rand() * 0.1, 1, 0.7, 1, (rand() - 0.5) * 2.1, 0.05, 0.5 + rand() * 0.4, v + k));
  const tex = propTextures();
  return parts([
    { color: ROCK[v % ROCK.length], map: tex.sandstone, geoms: main },
    { color: ROCK[(v + 1) % ROCK.length], map: tex.sandstone, geoms: pebbles },
  ]);
}
