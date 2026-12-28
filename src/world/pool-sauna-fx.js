// Badstuas visuelle lag i Pool Day (view3d/pool-extras.js): damp som fyller rommet,
// dugg på badstuglasset når man øser vann på steinene, glød over ovnen og treskilt over døren.
import * as THREE from 'three';
import { createPoolSteam } from './pool-steam.js';
import { SAUNA } from '../gen/pool-sauna.js';

export function createSaunaVisuals() {
  const group = new THREE.Group();
  group.name = 'saunaVisuals';
  const { ROOM, CEILING, GLASS_TOP } = SAUNA;
  const steam = createPoolSteam({ x0: ROOM.x0 + 0.3, z0: ROOM.z0 + 0.3, x1: ROOM.x1 - 0.3, z1: ROOM.z1 - 0.3, water: 0.95 });
  group.add(steam.group);

  const fogMat = new THREE.MeshBasicMaterial({ color: '#f0ece4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const panes = [26.5, 32.5].map((x) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.92, GLASS_TOP - 0.14), fogMat);
    m.position.set(x, GLASS_TOP / 2 + 0.04, 27.55);
    m.renderOrder = 4;
    group.add(m);
    return m;
  });

  const glowMat = new THREE.MeshBasicMaterial({ color: '#ff7030', transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(SAUNA.STOVE[0] + 0.5, 0.92, SAUNA.STOVE[1] + 0.5);
  group.add(glow);

  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#4e331e';
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = '#c4864b';
  g.lineWidth = 4;
  g.strokeRect(4, 4, 248, 56);
  g.fillStyle = '#f5e4c8';
  g.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('S A U N A', 128, 34);
  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.19), signMat);
  sign.position.set(SAUNA.DOOR[0] + 0.5, CEILING - 0.18, 26.96);
  sign.rotation.y = Math.PI;
  group.add(sign);

  return {
    group,
    update(time, steamLevel, heat) {
      steam.update(time, steamLevel, [1.05, 0.85, 0.65]);
      fogMat.opacity = Math.min(0.68, steamLevel * 0.68);
      for (const m of panes) m.visible = steamLevel > 0.02;
      glowMat.opacity = 0.15 + heat * 0.35 + Math.sin(time * 6) * 0.04;
    },
    dispose() {
      steam.dispose();
      for (const m of panes) m.geometry.dispose();
      glow.geometry.dispose();
      sign.geometry.dispose();
      fogMat.dispose();
      glowMat.dispose();
      signMat.dispose();
      signTex.dispose();
      group.removeFromParent();
    },
  };
}
