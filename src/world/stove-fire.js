// Ilden i vedovnen i Pool Day (view3d/pool-controls.js, Fire på kontrollbordet): flammer bak glasset i døra og glør i askeluka, lagt
// additivt foran ovnen, som flakker. Lyset ut i rommet er gløden i ovnen (fireglow) i blinkegruppen level.fireGroup.
import * as THREE from 'three';
import { poser } from '../core/objects.js';
import { FACING } from '../core/object-pose.js';

/**
 * Vinduet i døra og askeluka på ovnsmodellen (wood_stove): høyde over gulvet, størrelse og hvor langt ut fra midten flaten er (m) – målt i
 * modellen: dørplaten ligger 0,31 m ut og luka 0,32 m; det som stikker lenger ut (til 0,40), er håndtaket og låsen.
 */
export const STOVE = { WINDOW: { y: 0.43, w: 0.13, h: 0.12, front: 0.312 }, GRATE: { y: 0.15, w: 0.2, h: 0.06, front: 0.322 } };

function flameTexture() {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [64, 64];
  const g = canvas.getContext('2d');
  const glow = g.createRadialGradient(32, 52, 2, 32, 44, 34);
  glow.addColorStop(0, 'rgba(255,230,160,1)');
  glow.addColorStop(0.35, 'rgba(255,150,50,0.9)');
  glow.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,200,90,0.85)'; // tunger
  for (const [x, h] of [[20, 26], [32, 38], [44, 24], [27, 18], [38, 20]]) {
    g.beginPath();
    g.moveTo(x - 6, 60);
    g.quadraticCurveTo(x - 4, 60 - h * 0.6, x, 60 - h);
    g.quadraticCurveTo(x + 4, 60 - h * 0.6, x + 6, 60);
    g.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

/** Ilden: { group, update(time, level 0..1), dispose() }. Finner vedovnen med fire i rommet; uten en: tom gruppe. */
export function createStoveFire(level) {
  const group = new THREE.Group();
  group.name = 'stoveFire';
  const stove = level.objects.find((o) => o.id === 'woodstove' && o.fire);
  const map = flameTexture();
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const geometries = [];
  if (stove) {
    const p = poser(level)(stove);
    const [fx, fz] = FACING[p.rot];
    for (const { y, w, h, front } of [STOVE.WINDOW, STOVE.GRATE]) {
      const geometry = new THREE.PlaneGeometry(w, h);
      geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(p.x + fx * (front + 0.004), p.y + y, p.z + fz * (front + 0.004)); // rett på flaten
      mesh.rotation.y = Math.atan2(fx, fz);
      group.add(mesh);
    }
  }
  return {
    group,
    update(time, amount) {
      group.visible = amount > 0.01;
      const flick = 0.75 + 0.15 * Math.sin(time * 9.1) + 0.1 * Math.sin(time * 23.7 + 1.3);
      material.color.setRGB(1, 0.75, 0.45).multiplyScalar(amount * flick * 1.6);
    },
    dispose() {
      group.removeFromParent();
      for (const g of geometries) g.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
