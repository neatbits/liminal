// Kontrollbordets 14. knapp i Pool Day (Rain): en varm innendørs regndusj / vannkaskade fra
// et stålrør i taket over sørenden av det store bassenget, med glitrende vanndråper og ringer på vannflaten.
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';

export const RAIN_LEVELS = Object.freeze([
  { label: 'Off', count: 0, speed: 0, sound: 0 },
  { label: 'Mist', count: 55, speed: 3.4, sound: 0.35 },
  { label: 'Shower', count: 135, speed: 5.2, sound: 0.7 },
  { label: 'Downpour', count: 240, speed: 6.8, sound: 1.0 },
]);

const MAX_DROPS = 240;
const BAR_Y = 5.55;
const hash = (k) => ((Math.sin(k * 78.233 + 11.7) * 43758.5453) % 1 + 1) % 1;

/**
 * Regnkaskaden over zone ({ x0, z0, x1, z1 }): { group, update(dt, time, levelIdx, ripples), dispose() }.
 */
export function createPoolRain(zone) {
  const group = new THREE.Group();
  group.name = 'poolRain';
  const [cx, cz] = [(zone.x0 + zone.x1) / 2, (zone.z0 + zone.z1) / 2];
  const [w, d] = [zone.x1 - zone.x0, zone.z1 - zone.z0];

  // Børstet stål-ramme i taket som vannet regner ned fra.
  const barMat = new THREE.MeshBasicMaterial({ color: '#8f989e' });
  const railA = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.055), barMat);
  const railB = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.055), barMat);
  const sideA = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, d), barMat);
  const sideB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, d), barMat);
  railA.position.set(cx, BAR_Y, zone.z0);
  railB.position.set(cx, BAR_Y, zone.z1);
  sideA.position.set(zone.x0, BAR_Y, cz);
  sideB.position.set(zone.x1, BAR_Y, cz);
  group.add(railA, railB, sideA, sideB);
  for (const [hx, hz] of [[zone.x0, zone.z0], [zone.x1, zone.z0], [zone.x0, zone.z1], [zone.x1, zone.z1]]) {
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 8), barMat);
    hanger.position.set(hx, BAR_Y + 0.24, hz);
    group.add(hanger);
  }

  // Glitrende regnstreker (InstancedMesh).
  const dropGeo = new THREE.CylinderGeometry(0.005, 0.007, 0.28, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: '#c8eef7', transparent: true, opacity: 0.45, depthWrite: false });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, MAX_DROPS);
  drops.frustumCulled = false;
  drops.visible = false;
  group.add(drops);

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const fall = BAR_Y - WATER_SURFACE;
  let rippleIn = 0;

  return {
    group,
    update(dt, time, levelIdx, ripples) {
      const cfg = RAIN_LEVELS[levelIdx] ?? RAIN_LEVELS[0];
      drops.visible = cfg.count > 0;
      if (!drops.visible) return;
      drops.count = cfg.count;
      dropMat.opacity = levelIdx === 1 ? 0.26 : levelIdx === 2 ? 0.42 : 0.56;
      const life = fall / cfg.speed;
      for (let i = 0; i < cfg.count; i++) {
        const f = (time / life + hash(i * 1.37)) % 1;
        const k = Math.floor(time / life + hash(i * 1.37));
        const x = zone.x0 + 0.1 + hash(i * 3.1 + k * 7.3) * (w - 0.2);
        const z = zone.z0 + 0.1 + hash(i * 5.7 + k * 4.1) * (d - 0.2);
        const y = BAR_Y - f * fall;
        const stretch = 0.65 + f * 0.9 * (cfg.speed / 5);
        p.set(x, y, z);
        s.set(1, stretch, 1);
        drops.setMatrixAt(i, m.compose(p, q, s));
      }
      drops.instanceMatrix.needsUpdate = true;

      rippleIn -= dt;
      if (ripples && rippleIn <= 0) {
        rippleIn = levelIdx === 1 ? 0.22 : levelIdx === 2 ? 0.11 : 0.06;
        const rx = zone.x0 + 0.2 + Math.random() * (w - 0.4);
        const rz = zone.z0 + 0.2 + Math.random() * (d - 0.4);
        ripples.emit(rx, rz, 0.22 + levelIdx * 0.08);
      }
    },
    dispose() {
      group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      barMat.dispose();
      dropMat.dispose();
      group.removeFromParent();
    },
  };
}
