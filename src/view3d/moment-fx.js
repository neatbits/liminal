// Fysiske 3D-effekter for de 15 interaktive øyeblikkene i Noclip (view3d/noclip-moments.js):
// – utskrevet billett / kvittering / boardingkort som glir rykkvis ut av sprekken (feedTicket)
// – volumetrisk lyskjegle + punktlys for kinoprojektor (28), modellby (38), møbelbutikk-lampe (48),
//   operasjonslampe (53) og forsterket havnelys (78)
// – roterende vaskebørster og hevende bom på bilvasken (4)
import * as THREE from 'three';
import { FACING } from '../core/object-pose.js';

function ticketTexture(stripe = '#1e5b88') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#faf5e4';
  g.fillRect(0, 0, 128, 192);
  g.fillStyle = stripe;
  g.fillRect(0, 0, 128, 34);
  g.fillStyle = '#2a2822';
  for (let y = 50; y <= 130; y += 16) g.fillRect(14, y, y % 32 ? 96 : 68, 6);
  // Strekkode nederst på lappen.
  for (let x = 16; x < 112; x += 5) g.fillRect(x, 150, (x * 7) % 3 ? 2 : 4, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function beamTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  grad.addColorStop(0.05, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.52)');
  grad.addColorStop(0.85, 'rgba(255,255,255,0.22)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/**
 * En fysisk billett / kvittering som mates rykkvis ut fra forsiden av en automat, skranke eller kasse.
 * @returns {{ update(dt): boolean, dispose() }}
 */
export function feedTicket(world, pose, { stripe = '#1e5b88', slotY = 1.0, out = 0.22, side = 0, size = [0.13, 0.21] } = {}) {
  const [fx, fz] = FACING[pose.rot & 3];
  const [rx, rz] = [-fz, fx]; // høyre langs forsiden
  const halfFront = Math.abs(fx) * ((pose.w ?? 0.5) / 2) + Math.abs(fz) * ((pose.d ?? 0.5) / 2);
  const tex = ticketTexture(stripe);
  const geometry = new THREE.PlaneGeometry(size[0], size[1]);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'momentTicket';
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = Math.atan2(fx, fz);
  mesh.rotation.x = 0.52;
  world.group.add(mesh);

  const yBase = pose.y + slotY;
  const place = (u) => {
    const along = halfFront - 0.02 + u * out;
    mesh.position.set(
      pose.x + fx * along + rx * side,
      yBase - Math.sin(0.52) * u * out,
      pose.z + fz * along + rz * side,
    );
  };
  place(0);
  let t = 0;
  const dur = 1.15;
  const steps = 6;
  return {
    update(dt) {
      t = Math.min(dur, t + dt);
      const step = dur / steps;
      const k = Math.floor(t / step);
      const f = (t % step) / step;
      place(Math.min(1, (k + Math.min(1, f * 2.4)) / steps));
      return t >= dur;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
      tex.dispose();
    },
  };
}

/**
 * Volumetrisk lyskjegle + varmt/skarpt punktlys mellom `from` og `to` (kinoprojektor 28, operasjonslampe 53).
 * To myke konsentriske kjegler med lengde-gradient gir ekte støvete lysstråle uten harde kanter.
 * @returns {{ update(dt): void, dispose() }}
 */
export function createLightBeam(world, { from, to, radius = 2.6, color = 0xfff4d6, opacity = 0.14, light = 0, flicker = false }) {
  const group = new THREE.Group();
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.2, dir.length());
  const alphaMap = beamTexture();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const layers = [
    [radius * 0.72, opacity * 0.8],
    [radius, opacity * 0.42],
  ];
  const meshes = layers.map(([r, op]) => {
    const geo = new THREE.ConeGeometry(r, len, 28, 1, true);
    geo.translate(0, -len / 2, 0);
    const mat = new THREE.MeshBasicMaterial({
      color,
      alphaMap,
      transparent: true,
      opacity: op,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a);
    m.quaternion.copy(q);
    group.add(m);
    return { geo, mat, base: op };
  });

  let pt = null;
  if (light > 0) {
    pt = new THREE.PointLight(color, light, len * 1.4, 1.4);
    pt.position.copy(b).lerp(a, 0.12);
    group.add(pt);
  }
  world.group.add(group);
  let time = 0;
  return {
    update(dt) {
      if (!flicker) return;
      time += dt;
      const f = 0.9 + 0.1 * Math.sin(time * 24) * Math.cos(time * 9.3);
      for (const m of meshes) m.mat.opacity = m.base * f;
      if (pt) pt.intensity = light * f;
    },
    dispose() {
      group.removeFromParent();
      alphaMap.dispose();
      for (const m of meshes) { m.geo.dispose(); m.mat.dispose(); }
    },
  };
}

/** Varmt lokalt glødelys + synlig lyskule (modellbyen 38, $34-lampen 48, havnelyset 78). */
export function createWarmGlow(world, { at, color = 0xffd27a, intensity = 2.4, distance = 14, orb = 0.35 }) {
  const group = new THREE.Group();
  group.position.set(...at);
  const pt = new THREE.PointLight(color, intensity, distance, 1.4);
  group.add(pt);
  const geometry = new THREE.SphereGeometry(orb, 14, 10);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sphere = new THREE.Mesh(geometry, material);
  group.add(sphere);
  world.group.add(group);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const p = 0.94 + 0.06 * Math.sin(t * 3.1);
      pt.intensity = intensity * p;
      sphere.scale.setScalar(0.95 + 0.08 * Math.sin(t * 2.4));
    },
    dispose() {
      group.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Animerer bilvask-børstene (snurrer) og bommen (løfter seg opp) på nivå 4. */
export function createWashMotion(world) {
  const items = world.objects?.items ?? [];
  const brushes = items.filter((it) => it?.userData.object?.id === 'washbrush');
  const gates = items.filter((it) => it?.userData.object?.id === 'boomgate');
  let t = 0;
  return {
    update(dt) {
      t += dt;
      const spin = Math.min(1, t / 0.8) * 5.2;
      for (const b of brushes) b.rotation.y += spin * dt;
      const lift = Math.min(1, t / 1.4);
      for (const g of gates) {
        g.userData.baseY ??= g.position.y;
        g.position.y = g.userData.baseY + lift * 1.15;
      }
    },
    dispose() {},
  };
}
