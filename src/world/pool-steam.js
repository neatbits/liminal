// Dampen over det øvre bassenget i Pool Day (view3d/pool-wonders.js): myke dotter som stiger sakte fra vannet og blir borte, mest om
// kvelden og natten og når det snør (kaldt ute), og litt mer med boblene på. Én Points-gruppe med en rund, myk tekstur; mengden er
// gjennomsiktigheten, og fargen følger lyset der (taklyset kan slås av).
import * as THREE from 'three';

export const STEAM = Object.freeze({ COUNT: 70, LIFE: 9, RISE: 0.18, SIZE: 1.3, OPACITY: 0.35 });

function puff() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const hash = (k) => ((Math.sin(k * 91.17) * 43758.5453) % 1 + 1) % 1;

/** Dampen over basin ({ x0, z0, x1, z1, water }): { group, update(time, amount 0–1, light [r, g, b]), dispose() }. */
export function createPoolSteam(basin) {
  const { COUNT, LIFE, RISE, SIZE, OPACITY } = STEAM;
  const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); // lyset ganget med hvor synlig dotten er (kommer og går)
  const map = puff();
  const material = new THREE.PointsMaterial({ map, size: SIZE, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, vertexColors: true, fog: true }); // additiv: en svart dott synes ikke, så den kan tones inn og ut
  const points = new THREE.Points(geometry, material);
  points.name = 'poolSteam';
  points.frustumCulled = false;
  points.visible = false;
  const [w, d] = [basin.x1 + 1 - basin.x0, basin.z1 + 1 - basin.z0];
  return {
    group: points,
    update(time, amount, light) {
      points.visible = amount > 0.01;
      if (!points.visible) return;
      material.opacity = OPACITY * amount;
      for (let i = 0; i < COUNT; i++) {
        const f = (time / LIFE + hash(i)) % 1; // hvor langt i livet
        const k = Math.floor(time / LIFE + hash(i)); // et nytt sted hver runde
        const drift = Math.sin(time * 0.3 + i) * 0.25 * f;
        pos[i * 3] = basin.x0 + 0.4 + hash(i * 3 + k * 7.1) * (w - 0.8) + drift;
        pos[i * 3 + 1] = basin.water + 0.05 + f * RISE * LIFE * (1 - f * 0.3);
        pos[i * 3 + 2] = basin.z0 + 0.4 + hash(i * 5 + k * 3.3) * (d - 0.8) + drift * 0.5;
        const fade = Math.sin(Math.PI * f); // kommer og går
        for (let c = 0; c < 3; c++) col[i * 3 + c] = Math.min(1.2, light[c]) * fade;
      }
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.color.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      map.dispose();
      points.removeFromParent();
    },
  };
}
