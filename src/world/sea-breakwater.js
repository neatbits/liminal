// Ytre betongmoloer (bølgebrytere) rundt det utvidede havbassenget i nivå 78 (world/sea.js SEA_BASIN):
// fysiske vegger i nord, vest og øst som kobler seg på kaimuren ved byen i sør, med bølgeskjerm, pullerter og
// to hjørnetårn med rødt/grønt innseilingslys i disen – så båten aldri møter en usynlig vegg.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { getTexture } from '../textures/index.js';
import { SEA_BASIN } from './sea.js';

const WALL_W = 8; // m tykk molo
const DECK_Y = 2.6; // m over havflaten (godt over dønningene)
const PARAPET_Y = 4.0; // m: bølgeskjerm langs yttersiden
const BASE_Y = -6; // m under vannflaten

/** En kasse [x0, y0, z0, x1, y1, z1] med verdens-UV (m) og enkel retningsskygge (lysere topp, mørkere sider). */
function slab(x0, y0, z0, x1, y1, z1, shade = 1) {
  const [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0];
  const g = new THREE.BoxGeometry(dx, dy, dz).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const pos = g.attributes.position, nor = g.attributes.normal;
  const uv = g.attributes.uv;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const [nx, ny, nz] = [nor.getX(i), nor.getY(i), nor.getZ(i)];
    if (Math.abs(ny) > 0.5) uv.setXY(i, x / 4, z / 4);
    else if (Math.abs(nx) > 0.5) uv.setXY(i, z / 4, y / 4);
    else uv.setXY(i, x / 4, y / 4);
    // Våt, mørkere vannlinje nederst; lysere topp mot den overskyede himmelen.
    const wet = y < 0.8 ? 0.52 + 0.48 * Math.max(0, (y + 1.2) / 2) : 1;
    const dir = ny > 0.5 ? 0.94 : ny < -0.5 ? 0.42 : Math.abs(nz) > 0.5 ? 0.72 : 0.64;
    const c = dir * wet * shade;
    col[i * 3] = c * 0.86;
    col[i * 3 + 1] = c * 0.90;
    col[i * 3 + 2] = c * 0.94;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Rødt eller grønt navigasjonslys oppå hjørnetårnene (synes svakt gjennom havdisen). */
function navLight([x, y, z], color) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map, color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true, opacity: 0.9 });
  const s = new THREE.Sprite(mat);
  s.position.set(x, y, z);
  s.scale.setScalar(2.6);
  s.renderOrder = 5;
  s.userData.noClip = true;
  return s;
}

/** Bygger de tre ytre betongmoloene rundt SEA_BASIN: { group, update(time), dispose() }. */
export function createBreakwaters() {
  const { X0, X1, Z0 } = SEA_BASIN;
  const [ox0, ox1, oz0, southZ] = [X0 - WALL_W, X1 + WALL_W, Z0 - WALL_W, 65.5];
  const geoms = [
    // Nord-molo + bølgeskjerm
    slab(ox0, BASE_Y, oz0, ox1, DECK_Y, Z0),
    slab(ox0, DECK_Y, oz0, ox1, PARAPET_Y, oz0 + 2.4, 0.92),
    // Vest-molo (koblet til kaimuren i sør) + bølgeskjerm
    slab(ox0, BASE_Y, Z0, X0, DECK_Y, southZ),
    slab(ox0, DECK_Y, Z0, ox0 + 2.4, PARAPET_Y, southZ, 0.92),
    // Øst-molo (koblet til kaimuren i sør) + bølgeskjerm
    slab(X1, BASE_Y, Z0, ox1, DECK_Y, southZ),
    slab(ox1 - 2.4, DECK_Y, Z0, ox1, PARAPET_Y, southZ, 0.92),
    // To hjørnetårn i nordvest og nordøst for tydelig silhuett i disen
    slab(ox0 + 1.2, DECK_Y, oz0 + 1.2, X0 - 1.2, 9.2, Z0 - 1.2, 0.88),
    slab(X1 + 1.2, DECK_Y, oz0 + 1.2, ox1 - 1.2, 9.2, Z0 - 1.2, 0.88),
  ];
  // Pullerter langs indre molokant for dybde og skala mens man seiler forbi.
  for (let x = X0 + 12; x <= X1 - 12; x += 20) geoms.push(slab(x - 0.35, DECK_Y, Z0 - 1.4, x + 0.35, DECK_Y + 0.85, Z0 - 0.7, 0.55));
  for (let z = Z0 + 14; z <= 50; z += 20) {
    geoms.push(slab(X0 - 1.4, DECK_Y, z - 0.35, X0 - 0.7, DECK_Y + 0.85, z + 0.35, 0.55));
    geoms.push(slab(X1 + 0.7, DECK_Y, z - 0.35, X1 + 1.4, DECK_Y + 0.85, z + 0.35, 0.55));
  }
  const merged = mergeGeometries(geoms, false);
  for (const g of geoms) g.dispose();
  const map = typeof document !== 'undefined' ? getTexture('concreteWall') : null;
  const material = new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: true });
  const mesh = new THREE.Mesh(merged, material);
  mesh.name = 'seaBreakwaters';
  mesh.userData.noClip = true;
  const group = new THREE.Group();
  group.name = 'seaBreakwaters';
  group.add(mesh);
  const lights = [
    navLight([ox0 + WALL_W / 2, 10.1, oz0 + WALL_W / 2], '#ff6854'), // babord / vest
    navLight([ox1 - WALL_W / 2, 10.1, oz0 + WALL_W / 2], '#52e088'), // styrbord / øst
  ].filter(Boolean);
  for (const l of lights) group.add(l);
  return {
    group,
    update(time) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 2.1);
      for (const l of lights) l.material.opacity = pulse;
    },
    dispose() {
      merged.dispose();
      material.dispose();
      for (const l of lights) {
        l.material.map?.dispose();
        l.material.dispose();
      }
    },
  };
}
