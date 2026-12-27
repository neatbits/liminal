// Gløden i campinglykta i leiren i Noclip (view3d/noclip-camp.js): et lyst glødenett der glasset satt, og en svak glorie rundt, lagt
// additivt over modellen. Lyset ut i rommet er lykta selv (glow/glowAt i core/object-catalog-camp.js), bakt i leirens kanal (CAMP.FIRE).
import * as THREE from 'three';
import { FIRE_COLOR } from './fire-tint.js';

/** Glødenettet: m over bunnen av lykta (modellen er 0,385 m høy), og hvor store flekkene er. */
export const LANTERN = { Y: 0.27, CORE: 0.1, HALO: 0.48 };

function dotTexture(inner, mid) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [64, 64];
  const g = canvas.getContext('2d');
  const glow = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, inner);
  glow.addColorStop(0.3, mid);
  glow.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function sprite(map, size) {
  const material = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const s = new THREE.Sprite(material);
  s.scale.setScalar(size);
  return s;
}

/** Gløden i lykta på (x, y, z) (bunnen): { group, update(time, amount 0…1), dispose() }. */
export function createLanternGlow(x, y, z) {
  const group = new THREE.Group();
  group.name = 'lanternGlow';
  group.position.set(x, y + LANTERN.Y, z);
  const core = sprite(dotTexture('rgba(255,252,236,1)', 'rgba(255,226,170,0.85)'), LANTERN.CORE);
  const halo = sprite(dotTexture('rgba(255,214,150,0.5)', 'rgba(255,190,120,0.18)'), LANTERN.HALO);
  const tint = new THREE.Color(...FIRE_COLOR.map((c) => Math.min(1, c)));
  halo.material.color.copy(tint);
  group.add(halo, core);
  return {
    group,
    update(time, amount) {
      group.visible = amount > 0.01;
      core.material.opacity = Math.min(0.92, amount * 0.92);
      halo.material.opacity = amount * 0.32;
      core.scale.setScalar(LANTERN.CORE * (0.9 + 0.1 * amount));
    },
    dispose() {
      group.removeFromParent();
      for (const s of [core, halo]) {
        s.material.map.dispose();
        s.material.dispose();
      }
    },
  };
}
