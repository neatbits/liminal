// 3D-korktavle på veggen inne i Home & Home ved døren til lageret: viser spillerens egne polaroidfunn
// fra Noclip (view3d/photo-finds.js) fysisk festet med røde tegnestifter. Trykk E for å se hele kontaktarket.
import * as THREE from 'three';
import { PHOTO_FINDS } from '../gen/photo-finds.js';
import { loadPhotoBoard } from '../view3d/photo-finds.js';

function drawBoard(canvas, imgs) {
  const g = canvas.getContext('2d');
  const [w, h] = [canvas.width, canvas.height];
  // Varm korktekstur.
  g.fillStyle = '#9a7148';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4800; i++) {
    const v = ((i * 23) % 36) - 18;
    g.fillStyle = `rgb(${154 + v},${113 + Math.round(v * 0.8)},${72 + Math.round(v * 0.6)})`;
    g.fillRect((i * 73) % w, (i * 139 + (i >> 5) * 17) % h, 3, 2);
  }
  g.fillStyle = '#f2e8cf';
  g.font = '700 26px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('FIELD PHOTOGRAPHS · SECTOR 0', w / 2, 42);

  // 4 × 2 rutenett med polaroidkort eller tomme merkelapper.
  const cols = 4, cw = 154, ch = 152, gapX = 20, gapY = 22;
  const x0 = (w - (cols * cw + (cols - 1) * gapX)) / 2, y0 = 64;
  PHOTO_FINDS.forEach((f, idx) => {
    const col = idx % cols, row = Math.floor(idx / cols);
    const x = x0 + col * (cw + gapX), y = y0 + row * (ch + gapY);
    const img = imgs[f.id];
    g.save();
    g.translate(x + cw / 2, y + ch / 2);
    g.rotate(((idx * 7) % 5 - 2) * 0.025);
    if (img) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(-cw / 2 + 4, -ch / 2 + 5, cw, ch);
      g.fillStyle = '#f5f0e5'; g.fillRect(-cw / 2, -ch / 2, cw, ch);
      g.drawImage(img, -cw / 2 + 9, -ch / 2 + 10, cw - 18, 96);
      g.fillStyle = '#2f2922'; g.font = '700 13px Georgia, serif'; g.textAlign = 'center';
      g.fillText(f.title.slice(0, 18), 0, ch / 2 - 22);
    } else {
      g.strokeStyle = 'rgba(245,235,215,0.45)'; g.lineWidth = 2; g.setLineDash([6, 5]);
      g.strokeRect(-cw / 2 + 8, -ch / 2 + 12, cw - 16, ch - 24);
      g.setLineDash([]);
      g.fillStyle = 'rgba(245,235,215,0.72)'; g.font = '600 13px ui-monospace, monospace'; g.textAlign = 'center';
      g.fillText(`#0${idx + 1}`, 0, -4);
      g.font = '500 11px Georgia, serif';
      g.fillText(f.title.slice(0, 16), 0, 16);
    }
    // Rød tegnestift øverst.
    g.fillStyle = img ? '#cc2d24' : '#c9a65d';
    g.beginPath(); g.arc(0, -ch / 2 + 7, 5.5, 0, Math.PI * 2); g.fill();
    g.restore();
  });
}

/** Bygger 3D-korktavlen på bakveggen inne på lageret i Home & Home (x0 + 26.0, z0 + 24.96), godt unna døren. */
export function createStorePhotoBoard(level) {
  const ext = level.storeExterior;
  if (!ext || typeof document === 'undefined') return null;
  const group = new THREE.Group();
  group.name = 'storePhotoBoard';
  const bx = ext.x0 + 26.0; // på ren bakvegg i lageret rett fram fra lagerdøren (x0 + 26, z0 + 16), klar av seng (23) og sofa (28)
  const bz = ext.z0 + 24.96;
  const by = 1.55;

  const canvas = Object.assign(document.createElement('canvas'), { width: 768, height: 448 });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const frameGeo = new THREE.BoxGeometry(1.72, 1.04, 0.045);
  const frameMat = new THREE.MeshBasicMaterial({ color: '#5c3f28', fog: true });
  const faceGeo = new THREE.PlaneGeometry(1.62, 0.94);
  const faceMat = new THREE.MeshBasicMaterial({ map: tex, fog: true });

  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.position.set(bx, by, bz - 0.024);
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.position.set(bx, by, bz - 0.05);
  face.rotation.y = Math.PI; // vender nordover ut mot utstillingslokalet
  group.add(frame, face);

  let alive = true;
  const refresh = () => {
    const board = loadPhotoBoard();
    const imgs = {};
    drawBoard(canvas, imgs);
    tex.needsUpdate = true;
    for (const [id, entry] of Object.entries(board)) {
      if (!entry?.dataUrl) continue;
      const img = new Image();
      img.onload = () => {
        if (!alive) return;
        imgs[id] = img;
        drawBoard(canvas, imgs);
        tex.needsUpdate = true;
      };
      img.src = entry.dataUrl;
    }
  };
  refresh();

  return {
    group,
    pos: { x: bx, z: bz },
    refresh,
    dispose() {
      alive = false;
      group.removeFromParent();
      frameGeo.dispose(); frameMat.dispose();
      faceGeo.dispose(); faceMat.dispose();
      tex.dispose();
    },
  };
}
