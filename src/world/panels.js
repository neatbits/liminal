// Lyspaneler i 3D: en selvlysende flate like under taket i hver rute med panel (core/panels.js),
// én mesh per paneltype. Flaten vender ned (FrontSide), så den forsvinner med taket i dukkehuset.
import * as THREE from 'three';
import { PANEL_COLORS, PANEL_INSET, panelCells } from '../core/panels.js';

const GLOW = 0.9; // under 1: et stort panelfelt skal ikke blomstre over hele bildet

let panelTex = null;
/** Prosedyral tekstur for lysende takpaneler: tynne T-profil-lister rundt 1 × 0,5 m ruter + frostet glass med svak rørglød. */
function panelTexture() {
  if (panelTex) return panelTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const ctx = c.getContext('2d');
  // Grunnflate: mykt frostet akrylglass.
  ctx.fillStyle = '#e8e8e6';
  ctx.fillRect(0, 0, S, S);
  // To ruter (1 × 0,5 m) med svak lysrørglød i midten og demping mot aluminiumslistene.
  for (let row = 0; row < 2; row++) {
    const y0 = row * (S / 2);
    const g = ctx.createRadialGradient(S / 2, y0 + S / 4, S * 0.04, S / 2, y0 + S / 4, S * 0.52);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.65, '#f2f2ef');
    g.addColorStop(1, '#cfd0cc');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, S, S / 2);
  }
  // Fin frostet akrylkorn (deterministisk).
  const img = ctx.getImageData(0, 0, S, S);
  const d = img.data;
  for (let i = 0; i < S * S; i++) {
    const h = (((i * 2654435761) >>> 0) % 255) / 255 - 0.5;
    const delta = Math.round(h * 11);
    const p = i * 4;
    d[p] = Math.max(0, Math.min(255, d[p] + delta));
    d[p + 1] = Math.max(0, Math.min(255, d[p + 1] + delta));
    d[p + 2] = Math.max(0, Math.min(255, d[p + 2] + delta));
  }
  ctx.putImageData(img, 0, 0);
  // Tynne aluminiums-T-profiler rundt ruten og på tvers i midten.
  ctx.fillStyle = '#7b7d7a';
  ctx.fillRect(0, 0, S, 5);
  ctx.fillRect(0, S - 5, S, 5);
  ctx.fillRect(0, 0, 5, S);
  ctx.fillRect(S - 5, 0, 5, S);
  ctx.fillRect(0, S / 2 - 3, S, 6);
  ctx.fillStyle = '#a4a6a2';
  ctx.fillRect(5, 5, S - 10, 2);
  ctx.fillRect(5, S / 2 + 3, S - 10, 2);
  panelTex = new THREE.CanvasTexture(c);
  panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
  panelTex.colorSpace = THREE.SRGBColorSpace;
  panelTex.anisotropy = 4;
  return panelTex;
}

export function buildPanels(level) {
  const group = new THREE.Group();
  const byType = new Map();
  for (const cell of panelCells(level)) {
    if (!byType.has(cell.type)) byType.set(cell.type, []);
    byType.get(cell.type).push(cell);
  }
  const panels = [];
  const map = panelTexture();
  for (const [type, cells] of byType) {
    const verts = [];
    const uvs = [];
    const index = [];
    cells.forEach(({ x, z, ceil }, k) => {
      const y = ceil - PANEL_INSET;
      verts.push(x, y, z, x + 1, y, z, x + 1, y, z + 1, x, y, z + 1);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      index.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3); // normal ned
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    const base = new THREE.Color(PANEL_COLORS[type].hex).multiplyScalar(GLOW);
    // polygonOffset: 2 mm under taket skilles ikke fra taket i dybdebufferen på avstand (z-fighting i store saler).
    const material = new THREE.MeshBasicMaterial({ map, color: base.clone(), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'ceilingPanel';
    group.add(mesh);
    panels.push({ geometry, material, base });
  }
  const tintColor = new THREE.Color();
  return {
    group,
    /** Strømmen (0–1) og lysfargen (core/tints.js), som armaturene. */
    update(power = 1, tint = [1, 1, 1]) {
      tintColor.setRGB(tint[0], tint[1], tint[2]);
      for (const p of panels) p.material.color.copy(p.base).multiply(tintColor).multiplyScalar(0.04 + 0.96 * power);
    },
    dispose() {
      for (const p of panels) {
        p.geometry.dispose();
        p.material.dispose();
      }
    },
  };
}
