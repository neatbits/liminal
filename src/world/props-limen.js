// 3D-gjenstanden `limenboard`: et lunt valnøttbord med innfelt 7 × 7 LIMEN-spillbrett i mørk
// marmor og messing, samt skulpturerte brikker i messing og obsidian stående klare til spill.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture, decal } from './props-story.js';

function boardTexture() {
  return canvasTexture(0.68, 0.68, (g, W, H) => {
    g.fillStyle = '#2a2018';
    g.fillRect(0, 0, W, H);
    const pad = Math.round(W * 0.06);
    const bw = W - pad * 2;
    const cell = bw / 7;
    g.strokeStyle = '#c8a156';
    g.lineWidth = 4;
    g.strokeRect(pad - 3, pad - 3, bw + 6, bw + 6);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const x = pad + c * cell, y = pad + r * cell;
        const seam = r === 3 && c === 3;
        const thresh = (r === 0 || r === 6) && c === 3;
        g.fillStyle = seam ? '#0a0b0e' : (r + c) % 2 === 0 ? '#3a342e' : '#23201e';
        g.fillRect(x, y, cell, cell);
        if (thresh) {
          g.strokeStyle = '#d4af63';
          g.lineWidth = 3;
          g.strokeRect(x + 4, y + 4, cell - 8, cell - 8);
        }
        if (seam) {
          g.strokeStyle = '#5e7682';
          g.lineWidth = 2;
          g.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
        }
      }
    }
  });
}

/** Valnøttbord (0,92 × 0,74 × 0,92 m) med 7 × 7 LIMEN-brett og brikker i messing og obsidian. */
export function limenboard() {
  const h = 0.74;
  const legs = [];
  for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) {
    legs.push(cylinder(0.032, h - 0.05, x, (h - 0.05) / 2, z, 10));
    legs.push(cylinder(0.038, 0.04, x, 0.02, z, 10));
  }
  const brassPieces = [];
  const obsidianPieces = [];
  const cell = 0.60 / 7;
  const toPos = (r, c) => [(c - 3) * cell, h + 0.025, (r - 3) * cell];
  // 10 brikker per side stående i startoppstilling (høyere vokter i midten).
  for (let c = 0; c < 7; c++) {
    const ph = c === 3 ? 0.072 : c === 0 || c === 6 ? 0.056 : 0.048;
    const [bx, by, bz] = toPos(6, c);
    brassPieces.push(cylinder(0.019, ph, bx, by + ph / 2, bz, 10));
    const [ox, oy, oz] = toPos(0, c);
    obsidianPieces.push(cylinder(0.019, ph, ox, oy + ph / 2, oz, 10));
  }
  for (const c of [1, 3, 5]) {
    const [bx, by, bz] = toPos(5, c);
    brassPieces.push(cylinder(0.016, 0.038, bx, by + 0.019, bz, 10));
    const [ox, oy, oz] = toPos(1, c);
    obsidianPieces.push(cylinder(0.016, 0.038, ox, oy + 0.019, oz, 10));
  }

  const surface = typeof document !== 'undefined'
    ? [decal(new THREE.PlaneGeometry(0.68, 0.68).rotateX(-Math.PI / 2).translate(0, h + 0.024, 0), boardTexture(), 0)]
    : [];

  return [
    ...parts([
      { color: '#5b3c25', finish: 'wood', geoms: [box(0.92, 0.05, 0.92, 0, h - 0.025, 0), box(0.80, 0.06, 0.80, 0, h - 0.07, 0), ...legs] },
      { color: '#2b2520', finish: 'matte', geoms: [box(0.72, 0.022, 0.72, 0, h + 0.011, 0)] },
      { color: '#d4af5f', finish: 'brass', geoms: [box(0.74, 0.012, 0.014, 0, h + 0.014, 0.365), box(0.74, 0.012, 0.014, 0, h + 0.014, -0.365), box(0.014, 0.012, 0.74, 0.365, h + 0.014, 0), box(0.014, 0.012, 0.74, -0.365, h + 0.014, 0), ...brassPieces] },
      { color: '#222830', finish: 'steel', geoms: obsidianPieces },
    ]),
    ...surface,
  ];
}

/** Hengelampe i messing og dyp salonggrønn emalje som henger ned fra taket (uansett takhøyde) til ~2,04 m over gulvet. */
export function limenlamp(key = 'limenlamp:10') {
  const drop = Math.max(0.4, (+(key.split(':')[1] ?? 10)) / 10);
  const rodLen = Math.max(0.1, drop - 0.30);
  const shadeOut = new THREE.CylinderGeometry(0.055, 0.23, 0.21, 24, 1, false);
  shadeOut.translate(0, 0.185, 0);
  const rim = new THREE.TorusGeometry(0.23, 0.013, 8, 28).rotateX(Math.PI / 2).translate(0, 0.082, 0);
  const innerGlow = new THREE.CylinderGeometry(0.048, 0.21, 0.15, 20, 1, false);
  innerGlow.translate(0, 0.15, 0);
  const bulb = new THREE.SphereGeometry(0.062, 14, 10);
  bulb.translate(0, 0.072, 0);
  return parts([
    { color: '#d4af5f', finish: 'brass', geoms: [cylinder(0.04, 0.06, 0, 0.30, 0, 14), rim] },
    { color: '#d4af5f', finish: 'brass', overhang: true, geoms: [
      cylinder(0.08, 0.036, 0, drop - 0.018, 0, 16), // takrosett helt opp mot taket
      cylinder(0.012, rodLen, 0, 0.30 + rodLen / 2, 0, 10), // messingstang ned fra taket
    ] },
    { color: '#1b382c', finish: 'paint', geoms: [shadeOut] },
    { color: '#fff1cc', unlit: true, geoms: [bulb, innerGlow] },
  ]);
}

let noteTex = null;
function chairNoteTexture() {
  if (noteTex || typeof document === 'undefined') return noteTex;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#e7dbc0';
  g.fillRect(0, 0, 128, 96);
  g.strokeStyle = 'rgba(130, 102, 58, 0.45)';
  g.lineWidth = 3;
  g.strokeRect(5, 5, 118, 86);
  g.fillStyle = 'rgba(62, 48, 34, 0.65)';
  for (const [y, w] of [[24, 78], [36, 92], [48, 84], [60, 62]]) g.fillRect(16, y, w, 3);
  g.fillStyle = '#b48738';
  g.beginPath(); g.arc(98, 74, 7, 0, Math.PI * 2); g.fill();
  noteTex = new THREE.CanvasTexture(c);
  noteTex.colorSpace = THREE.SRGBColorSpace;
  return noteTex;
}

/** Skulpturert Messing-Keeper-trofé + valgfritt signert notat fra den tomme stolen (dynamisk 3D-gruppe). */
export function makeKeeperTrophy({ note = true } = {}) {
  const g = new THREE.Group();
  const walnut = new THREE.MeshBasicMaterial({ color: 0x2f1e12 });
  const darkBrass = new THREE.MeshBasicMaterial({ color: 0x85632a });
  const midBrass = new THREE.MeshBasicMaterial({ color: 0xb99040 });
  const brightBrass = new THREE.MeshBasicMaterial({ color: 0xdfbe6b });
  const tipBrass = new THREE.MeshBasicMaterial({ color: 0xf4dfa2 });
  const add = (geo, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    g.add(m);
  };
  add(new THREE.CylinderGeometry(0.052, 0.060, 0.022, 18), walnut, 0, 0.011, 0);
  add(new THREE.CylinderGeometry(0.044, 0.050, 0.014, 18), darkBrass, 0, 0.029, 0);
  add(new THREE.CylinderGeometry(0.026, 0.038, 0.026, 16), midBrass, 0, 0.048, 0);
  add(new THREE.CylinderGeometry(0.015, 0.023, 0.078, 16), midBrass, 0, 0.098, 0);
  add(new THREE.TorusGeometry(0.021, 0.0045, 8, 20).rotateX(Math.PI / 2), darkBrass, 0, 0.136, 0);
  add(new THREE.CylinderGeometry(0.032, 0.018, 0.034, 14), brightBrass, 0, 0.156, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    add(new THREE.ConeGeometry(0.008, 0.022, 6), tipBrass, Math.cos(a) * 0.024, 0.181, Math.sin(a) * 0.024);
  }
  add(new THREE.SphereGeometry(0.014, 12, 10), tipBrass, 0, 0.186, 0);
  if (note) {
    const paperMat = new THREE.MeshBasicMaterial({ color: 0xffffff, map: chairNoteTexture() });
    add(new THREE.BoxGeometry(0.14, 0.004, 0.10), paperMat, 0.14, 0.003, 0.04, 0.18);
  }
  return g;
}
