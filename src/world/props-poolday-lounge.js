// Det som gjør bakveggene i svømmehallen i Pool Day lune (gen/pool-day.js): vegglampene (frostet glass i en bronseramme, som lyser – glow
// i katalogen gjør dem til lyskilder i det bakte lyset), teppet i peiskroken, gløden i vedovnen (en usynlig lyskilde inne i den) og
// vedkurven ved siden av (E legger på en kubbe: view3d/pool-rest.js).
// Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture, decal } from './props-story.js';

/** Vegglampen: en smal bakplate i bronse, et frostet glass som lyser varmt, og en topp og bunn i bronse. */
export function sconce() {
  return parts([
    { color: '#5e4630', geoms: [box(0.1, 0.5, 0.02, 0, 0.25, -0.06), box(0.22, 0.025, 0.13, 0, 0.46, -0.005), box(0.22, 0.025, 0.13, 0, 0.04, -0.005)] },
    { color: '#ffd6a0', unlit: true, geoms: [box(0.2, 0.39, 0.11, 0, 0.25, -0.005)] },
  ]);
}

/** Teppet i peiskroken (2,4 × 2 m): dyp rødbrun grunn, en bord i oker og et enkelt rutemønster, litt slitt. */
export function rug() {
  const [w, d] = [2.4, 2];
  const map = canvasTexture(w, d, (g, W, H) => {
    g.fillStyle = '#5a2a22';
    g.fillRect(0, 0, W, H);
    const b = Math.round(W * 0.06);
    g.strokeStyle = '#b8873e';
    g.lineWidth = b * 0.5;
    g.strokeRect(b, b, W - 2 * b, H - 2 * b);
    g.strokeStyle = '#7d3b2c';
    g.lineWidth = b * 0.25;
    g.strokeRect(b * 1.8, b * 1.8, W - 3.6 * b, H - 3.6 * b);
    g.fillStyle = 'rgba(184, 135, 62, 0.55)';
    for (let y = b * 3; y < H - b * 3; y += b * 2.2) for (let x = b * 3; x < W - b * 3; x += b * 2.2) {
      g.save();
      g.translate(x + b * 0.55, y + b * 0.55);
      g.rotate(Math.PI / 4);
      g.fillRect(-b * 0.28, -b * 0.28, b * 0.56, b * 0.56);
      g.restore();
    }
    g.fillStyle = 'rgba(255, 240, 220, 0.05)'; // slitt lysere midt på
    g.beginPath();
    g.ellipse(W / 2, H / 2, W * 0.32, H * 0.3, 0, 0, Math.PI * 2);
    g.fill();
  });
  return [decal(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.006, 0), map, 0)];
}

/** Vedkurven: en lav kurv i flettet brunt med en håndfull kløyvde kubber oppi (liggende sylindre i lys bjørk med mørkere ender). */
export function logbasket() {
  const logs = [[-0.1, 0.3, 0.02, 0.1], [0.05, 0.3, -0.06, -0.05], [0.12, 0.3, 0.07, 0.15], [-0.04, 0.38, 0.0, -0.12], [0.08, 0.38, -0.02, 0.08]]
    .map(([x, y, z, ry]) => cylinder(0.055, 0.48, 0, 0, 0, 8).rotateZ(Math.PI / 2).rotateY(ry).translate(x, y, z));
  return parts([
    { color: '#6b4a2c', geoms: [box(0.56, 0.3, 0.4, 0, 0.15, 0), box(0.04, 0.12, 0.04, -0.2, 0.36, 0), box(0.04, 0.12, 0.04, 0.2, 0.36, 0), box(0.44, 0.03, 0.04, 0, 0.43, 0)] },
    { color: '#c9a878', geoms: logs },
  ]);
}

/**
 * Hylla i andestua (gen/pool-gallery.js): en åpen bokhylle i mørk eik, 1,6 m bred, med fire brett der endene står (GALLERY.TIERS), sider og
 * en bakplate. Endene tegnes for seg (view3d/pool-gallery.js).
 */
export function duckshelf() {
  const [w, h, d] = [1.6, 1.85, 0.32];
  const boards = [0.34, 0.74, 1.14, 1.54].map((y) => box(w - 0.06, 0.025, d - 0.02, 0, y, 0.01));
  return parts([
    { color: '#4b3320', geoms: [box(0.03, h, d, -w / 2 + 0.015, h / 2, 0), box(0.03, h, d, w / 2 - 0.015, h / 2, 0), box(w, 0.03, d, 0, h - 0.015, 0), box(w, 0.08, d, 0, 0.04, 0), ...boards] },
    { color: '#6b4c33', geoms: [box(w - 0.04, h - 0.04, 0.012, 0, h / 2, -d / 2 + 0.006)] },
  ]);
}

/** Gløden i vedovnen: ingenting å se, bare lyskilden (glow) inne i ovnen. */
export function fireglow() {
  return parts([{ color: '#000000', geoms: [box(0.01, 0.01, 0.01, 0, 0.4, 0)] }]);
}

/**
 * Lyset på veggen rundt vegglampene: en varm kjegle opp og ned fra lampen, lagt additivt på veggen (det bakte lyset får ikke med
 * lyset rett inntil en lyskilde som sitter på veggen). level: rommet (Pool Day); returnerer { group, dispose() }.
 */
export function wallWashes(level, sconceLift = 2.6, glassMid = 0.25) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [128, 256];
  const g = canvas.getContext('2d');
  for (const [y0, dir] of [[128, -1], [128, 1]]) { // kjeglen opp og ned fra lampen
    for (let k = 0; k < 40; k++) {
      const f = k / 40;
      const y = y0 + dir * f * 128;
      const w = 10 + f * 52;
      const grad = g.createLinearGradient(64 - w, 0, 64 + w, 0);
      const a = (1 - f) ** 1.4 * 0.16;
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, `rgba(255,255,255,${a})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, y - 4, 128, 8);
    }
  }
  const glow = g.createRadialGradient(64, 128, 0, 64, 128, 40);
  glow.addColorStop(0, 'rgba(255,255,255,0.8)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 256);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map, color: new THREE.Color('#ffc98a').multiplyScalar(0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const geometry = new THREE.PlaneGeometry(1.4, 2.8);
  const group = new THREE.Group();
  group.name = 'wallWashes';
  const FACING = [[0, 1], [-1, 0], [0, -1], [1, 0]]; // som core/object-pose.js
  for (const o of level.objects) {
    if (o.id !== 'sconce') continue;
    const [fx, fz] = FACING[o.rot];
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(o.x + 0.5 - fx * 0.49, sconceLift + glassMid, o.z + 0.5 - fz * 0.49); // på veggen bak lampen
    mesh.rotation.y = Math.atan2(fx, fz);
    mesh.renderOrder = 3;
    group.add(mesh);
  }
  return { group, dispose: () => { group.removeFromParent(); geometry.dispose(); material.dispose(); map.dispose(); } };
}