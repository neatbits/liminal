// Flytende badering i det store bassenget (som spilleren kan legge seg i og drive med bølgene)
// + 4 synkende dykkeringer på bunnen av den dype enden (2,6 m) i Pool Day.
import * as THREE from 'three';
import { WATER_SURFACE } from '../core/level.js';

export const FLOAT_RING = Object.freeze({
  R: 0.62,       // ytre midtradius (m)
  TUBE: 0.21,    // rørtykkelse (m)
  RADIUS: 0.85,  // kollisjonsradius mot bassengkant
  EYE_LIFT: 0.56, // øyehøyde over vannflaten når man ligger i ringen
});

export const DIVING_RINGS = Object.freeze([
  { id: 'coral', label: 'Coral ring', color: '#e6493e', x: 5.4, z: 5.6 },
  { id: 'sun', label: 'Yellow ring', color: '#f2c12e', x: 8.6, z: 4.8 },
  { id: 'teal', label: 'Teal ring', color: '#1fb5a3', x: 6.8, z: 8.7 },
  { id: 'tangerine', label: 'Orange ring', color: '#f07b2d', x: 9.4, z: 7.4 },
]);

/** Stripete retro badering-tekstur (solgul og kremhvit med tynne sjøblå striper og vinylsøm). */
function ringTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  const stripes = 12;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? '#f2be35' : '#faf7f0';
    g.fillRect(i * sw, 0, sw + 1, c.height);
    g.fillStyle = '#2c7da0';
    g.fillRect(i * sw - 1.5, 0, 3, c.height);
  }
  // Subtil horisontal vinylsøm rundt midten av ringen.
  g.fillStyle = 'rgba(0,0,0,0.08)';
  g.fillRect(0, c.height / 2 - 2, c.width, 4);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

/**
 * Oppdaterer baderingens posisjon, drift og bølgehelning. Ren fysikk (enhetstestbar).
 * @param {{ x, y, z, vx, vz, yaw, tiltX, tiltZ }} ring
 */
export function stepFloatRing(ring, dt, pd, drift, lift, slope, time) {
  dt = Math.min(dt, 0.1);
  const lower = pd.lower;
  const fx = Math.sin(ring.z * 0.55 + time * 0.21 + 2.3) * 0.035;
  const fz = Math.cos(ring.x * 0.5 - time * 0.18 + 1.1) * 0.035;
  const [dx, dz] = drift ?? [0, 0];
  const [gx, gz] = slope ? slope(ring.x, ring.z) : [0, 0];
  const tx = fx + dx * 0.85 - gx * 0.25;
  const tz = fz + dz * 0.85 - gz * 0.25;
  ring.vx += (tx - ring.vx) * Math.min(1, dt * 1.4);
  ring.vz += (tz - ring.vz) * Math.min(1, dt * 1.4);
  ring.x += ring.vx * dt;
  ring.z += ring.vz * dt;
  const m = FLOAT_RING.RADIUS;
  const x0 = lower.x0 + m, x1 = lower.x1 + 1 - m;
  const z0 = lower.z0 + m, z1 = lower.z1 + 1 - m;
  if (ring.x < x0) { ring.x = x0; ring.vx = Math.abs(ring.vx) * 0.35; }
  if (ring.x > x1) { ring.x = x1; ring.vx = -Math.abs(ring.vx) * 0.35; }
  if (ring.z < z0) { ring.z = z0; ring.vz = Math.abs(ring.vz) * 0.35; }
  if (ring.z > z1) { ring.z = z1; ring.vz = -Math.abs(ring.vz) * 0.35; }
  // Hold ringen unna transportbåndet (x > 13.5, z = 11.4..13.6).
  if (ring.x > 13.5 && ring.z > 11.4 && ring.z < 13.6) {
    ring.x = 13.5;
    ring.vx = -Math.abs(ring.vx) * 0.35;
  }
  const wave = lift ? lift(ring.x, ring.z) : 0;
  ring.y = WATER_SURFACE + 0.04 + wave + Math.sin(time * 1.6) * 0.015;
  ring.yaw += dt * (0.045 + Math.hypot(ring.vx, ring.vz) * 0.12);
  ring.tiltX = Math.max(-0.28, Math.min(0.28, gz * 0.65 + Math.sin(time * 1.3) * 0.025));
  ring.tiltZ = Math.max(-0.28, Math.min(0.28, -gx * 0.65 + Math.cos(time * 1.1) * 0.025));
}

/** 3D-mesh for baderingen: { group, state, sync(light), dispose() }. */
export function createFloatRing() {
  const group = new THREE.Group();
  group.name = 'poolFloatRing';
  const map = ringTexture();
  const mat = new THREE.MeshBasicMaterial({ map });
  const torus = new THREE.Mesh(new THREE.TorusGeometry(FLOAT_RING.R, FLOAT_RING.TUBE, 18, 42), mat);
  torus.rotation.x = Math.PI / 2;
  // Liten hvit luftventil på oversiden.
  const valveMat = new THREE.MeshBasicMaterial({ color: '#ecece8' });
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.03, 10), valveMat);
  valve.position.set(FLOAT_RING.R, FLOAT_RING.TUBE * 0.96, 0);
  group.add(torus, valve);

  const state = { x: 9.8, y: WATER_SURFACE + 0.04, z: 9.2, vx: 0, vz: 0, yaw: 0.5, tiltX: 0, tiltZ: 0 };
  return {
    group,
    state,
    sync(light) {
      group.position.set(state.x, state.y, state.z);
      group.rotation.set(state.tiltX, state.yaw, state.tiltZ);
      if (light) {
        const r = Math.min(1.15, 0.42 + light[0] * 0.72);
        const g = Math.min(1.15, 0.42 + light[1] * 0.72);
        const b = Math.min(1.15, 0.42 + light[2] * 0.72);
        mat.color.setRGB(r, g, b);
        valveMat.color.setRGB(r, g, b);
      }
    },
    dispose() {
      torus.geometry.dispose();
      valve.geometry.dispose();
      mat.dispose();
      valveMat.dispose();
      map.dispose();
      group.removeFromParent();
    },
  };
}

/**
 * 4 synkende dykkeringer på bunnen av den dype enden (2,6 m).
 * Returnerer { group, rings, update(dt, time), dispose() }.
 */
export function createDivingRings(deepDepth = 2.6) {
  const group = new THREE.Group();
  group.name = 'poolDivingRings';
  const geo = new THREE.TorusGeometry(0.115, 0.022, 10, 22);
  const floorY = -deepDepth + 0.025;
  const rings = DIVING_RINGS.map((def, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: def.color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(def.x, floorY, def.z);
    group.add(mesh);
    return { ...def, mesh, mat, y: floorY, vx: 0, vy: 0, vz: 0, held: false, sinking: false, phase: i * 1.4 };
  });

  return {
    group,
    rings,
    floorY,
    update(dt, time) {
      for (const r of rings) {
        r.mesh.visible = !r.held;
        if (r.held) continue;
        if (r.sinking) {
          r.vy = Math.max(-0.55, r.vy - 1.4 * dt);
          r.x += r.vx * dt + Math.sin(time * 4 + r.phase) * 0.08 * dt;
          r.z += r.vz * dt + Math.cos(time * 3.4 + r.phase) * 0.08 * dt;
          r.vx *= Math.exp(-dt * 2.5);
          r.vz *= Math.exp(-dt * 2.5);
          r.y += r.vy * dt;
          r.mesh.rotation.set(Math.PI / 2 + Math.sin(time * 5 + r.phase) * 0.35, 0, Math.cos(time * 4.2 + r.phase) * 0.35);
          if (r.y <= floorY) {
            r.y = floorY;
            r.vy = r.vx = r.vz = 0;
            r.sinking = false;
            r.mesh.rotation.set(Math.PI / 2, 0, 0);
          }
        }
        r.mesh.position.set(r.x, r.y, r.z);
      }
    },
    dispose() {
      geo.dispose();
      for (const r of rings) r.mat.dispose();
      group.removeFromParent();
    },
  };
}
