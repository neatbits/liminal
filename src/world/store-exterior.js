// Ytre arkitektur for møbelbutikken «Home & Home» (gen/store-level.js): forstadsfasade i puss og tegl med
// verdensskalerte UV-er (ingen strukne teksturer), bredt takutstikk med søyler og nedlys, «HOME & HOME»-skilt,
// veggmontert «OPEN»-skilt ved døra, betongfortau, ribbet dørmatte, parkeringsstriper og hvitt stakittgjerde.
import * as THREE from 'three';
import { getTexture } from '../textures/index.js';
import { createExtMaterial } from './ext-material.js';
import { createStorePhotoBoard } from './store-photoboard.js';

function makeCanvas(w, h, draw, clamp = false) {
  if (typeof document === 'undefined') return null;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function brickTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#c9c2b5'; g.fillRect(0, 0, w, h);
    const rows = 10, cols = 4, rh = h / rows, cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const shade = ((r * 37 + c * 17) & 15) - 8;
        g.fillStyle = `rgb(${164 + shade},${114 + Math.round(shade * 0.7)},${92 + Math.round(shade * 0.6)})`;
        g.fillRect(c * cw + shift + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    for (let i = 0; i < 1800; i++) {
      const v = (i * 29) & 1 ? 'rgba(255,250,240,0.08)' : 'rgba(40,30,22,0.1)';
      g.fillStyle = v; g.fillRect((i * 53) % w, (i * 113 + (i >> 4) * 17) % h, 2, 2);
    }
  });
}

function stuccoTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#ebe5d8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const v = 216 + ((i * 19) % 28);
      g.fillStyle = `rgb(${v},${v - 5},${v - 13})`; g.fillRect((i * 73) % w, (i * 139 + (i >> 6) * 29) % h, 2, 2);
    }
    g.fillStyle = 'rgba(90,82,70,0.07)';
    for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2);
  });
}

function doormatTex() {
  return makeCanvas(256, 160, (g, w, h) => {
    g.fillStyle = '#252628'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#383a3e'; g.lineWidth = 10; g.strokeRect(7, 7, w - 14, h - 14);
    for (let y = 16; y < h - 16; y += 6) {
      g.fillStyle = '#333436'; g.fillRect(16, y, w - 32, 3);
      g.fillStyle = '#1b1c1e'; g.fillRect(16, y + 3, w - 32, 3);
    }
    for (let i = 0; i < 2400; i++) {
      const v = 38 + ((i * 23) % 34);
      g.fillStyle = `rgba(${v + 6},${v + 3},${v},0.45)`;
      g.fillRect(16 + ((i * 61) % (w - 32)), 16 + ((i * 97) % (h - 32)), 2, 2);
    }
  }, true);
}

function fenceWoodTex() {
  return makeCanvas(128, 256, (g, w, h) => {
    g.fillStyle = '#f2eee4'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      const v = 232 + ((x * 13) % 16);
      g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x, 0, 3, h);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = 'rgba(130,120,105,0.09)'; g.fillRect((i * 41) % w, (i * 89) % h, 2, 10);
    }
  });
}

function signTex() {
  return makeCanvas(1024, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#22383f'); grd.addColorStop(1, '#17272c');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8a66c'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeStyle = 'rgba(200,166,108,0.35)'; g.lineWidth = 2; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#f8f0dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 104px Georgia, "Times New Roman", serif';
    g.fillText('HOME & HOME', w / 2, h * 0.44);
    g.fillStyle = '#d7b97f'; g.font = '600 28px "Segoe UI", Arial, sans-serif';
    g.fillText('F U R N I T U R E   ·   L I G H T I N G   ·   I N T E R I O R S', w / 2, h * 0.78);
  }, true);
}

function openSignTex() {
  return makeCanvas(256, 128, (g, w, h) => {
    g.fillStyle = '#18262b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d2b278'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#fff1d6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 56px Georgia, serif'; g.fillText('OPEN', w / 2, h * 0.42);
    g.fillStyle = '#d7b97f'; g.font = '600 20px "Segoe UI", Arial, sans-serif';
    g.fillText('MON – SAT  ·  9 – 6', w / 2, h * 0.78);
  }, true);
}

/** BoxGeometry med UV-er skalert til meter på hver side så murstein, puss og betong aldri strekkes. */
function worldBox(w, h, d, tileU = 1, tileV = tileU) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (!tileU) return geo;
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    const [su, sv] = [dims[f][0] / tileU, dims[f][1] / tileV];
    for (let k = 0; k < 4; k++) {
      const idx = f * 4 + k;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

/** Bygger hele eksteriøret til «Home & Home» + parkeringsplass-detaljer og stakittgjerde rundt tomta. */
export function createStoreExterior(level) {
  const ext = level.storeExterior;
  if (!ext) return null;
  const group = new THREE.Group();
  group.name = 'storeExterior';
  const owned = [];
  const golden = level.sky === 'golden';
  const track = (x) => (owned.push(x), x);
  const mat = (opts) => track(createExtMaterial({ ...opts, golden }));
  const addBox = (w, h, d, x, y, z, m, tileU = 0, tileV = tileU, ry = 0) => {
    const mesh = new THREE.Mesh(track(worldBox(w, h, d, tileU, tileV)), m);
    mesh.position.set(x, y, z);
    if (ry) mesh.rotation.y = ry;
    group.add(mesh);
    return mesh;
  };

  const bTex = brickTex(); if (bTex) track(bTex);
  const sTex = stuccoTex(); if (sTex) track(sTex);
  const fTex = fenceWoodTex(); if (fTex) track(fTex);
  const cTex = typeof document !== 'undefined' ? getTexture('concreteFloor', 4) : null;
  const rTex = typeof document !== 'undefined' ? getTexture('concreteWall', 4) : null;
  const mBrick = mat({ map: bTex, color: '#eadcd0' });
  const mStucco = mat({ map: sTex, color: '#f2ece0' });
  const mTrim = mat({ map: rTex, color: '#3b4f56' });
  const mAccent = mat({ map: sTex, color: '#cbb182' });
  const mSteel = mat({ map: rTex, color: '#7c8288' });
  const mConcrete = mat({ map: cTex, color: '#ded9cf' });
  const mRoof = mat({ map: rTex, color: '#6b6760' });
  const mPaint = track(new THREE.MeshBasicMaterial({ color: golden ? '#f2d9b8' : '#ece8dc', fog: true }));
  const mGlow = track(new THREE.MeshBasicMaterial({ color: '#fff3d6', fog: true }));
  const mFence = mat({ map: fTex, color: '#f5f2e9' });

  const x0 = ext.x0, z0 = ext.z0, x1 = ext.x1 + 1, z1 = ext.z1 + 1;
  const bw = x1 - x0, bd = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const doorCx = ext.doorX + 0.5;

  // 1. Tak, parapet og ventilasjonsaggregater (verdensskalerte UV-er på alle sider).
  addBox(bw + 0.4, 0.22, bd + 0.4, cx, 3.34, cz, mRoof, 3, 3);
  addBox(bw + 0.44, 0.78, 0.28, cx, 3.74, z0 - 0.06, mStucco, 2.6, 2.6);
  addBox(bw + 0.44, 0.56, 0.24, cx, 3.63, z1 + 0.06, mStucco, 2.6, 2.6);
  addBox(0.24, 0.56, bd + 0.2, x0 - 0.06, 3.63, cz, mStucco, 2.6, 2.6);
  addBox(0.24, 0.56, bd + 0.2, x1 + 0.06, 3.63, cz, mStucco, 2.6, 2.6);
  addBox(bw + 0.56, 0.1, 0.36, cx, 4.16, z0 - 0.06, mTrim, 2, 2);
  addBox(bw + 0.52, 0.08, 0.32, cx, 3.94, z1 + 0.06, mTrim, 2, 2);
  addBox(0.32, 0.08, bd + 0.36, x0 - 0.06, 3.94, cz, mTrim, 2, 2);
  addBox(0.32, 0.08, bd + 0.36, x1 + 0.06, 3.94, cz, mTrim, 2, 2);
  for (const [hx, hz, hw, hd] of [[x0 + 8, z0 + 9, 2.6, 2.0], [x1 - 9, z0 + 14, 2.2, 1.8], [cx, z1 - 6, 3.0, 2.2]]) {
    addBox(hw, 0.95, hd, hx, 3.9, hz, mSteel, 1.8, 1.8);
    addBox(hw + 0.12, 0.08, hd + 0.12, hx, 4.39, hz, mTrim, 1.8, 1.8);
  }

  // 2. Teglsokkel og pilastre langs ytterveggene — stoppet rent på hver side av inngangsdøra (og returgangen i slutt-butikken).
  addBox(0.12, 0.58, bd + 0.16, x0 - 0.06, 0.29, cz, mBrick, 1.1, 0.72);
  addBox(0.12, 0.58, bd + 0.16, x1 + 0.06, 0.29, cz, mBrick, 1.1, 0.72);
  if (level.deserted) {
    const g0 = x0 + 18.9, g1 = x0 + 22.1;
    addBox(g0 - (x0 - 0.08), 0.58, 0.12, (x0 - 0.08 + g0) / 2, 0.29, z1 + 0.06, mBrick, 1.1, 0.72);
    addBox((x1 + 0.08) - g1, 0.58, 0.12, (g1 + x1 + 0.08) / 2, 0.29, z1 + 0.06, mBrick, 1.1, 0.72);
  } else {
    addBox(bw + 0.16, 0.58, 0.12, cx, 0.29, z1 + 0.06, mBrick, 1.1, 0.72);
  }
  // Front-teglsokkel i to deler slik at inngangsdøra er helt fri ned til fortauet!
  const dl = doorCx - 0.62, dr = doorCx + 0.62;
  addBox(dl - (x0 - 0.08), 0.44, 0.1, (x0 - 0.08 + dl) / 2, 0.22, z0 - 0.05, mBrick, 1.1, 0.72);
  addBox((x1 + 0.08) - dr, 0.44, 0.1, (dr + x1 + 0.08) / 2, 0.22, z0 - 0.05, mBrick, 1.1, 0.72);
  for (let px = x0 + 0.2; px <= x1 - 0.2; px += 4.8) {
    if (Math.abs(px - doorCx) < 1.2) continue;
    if (level.deserted && px > x0 + 18.5 && px < x0 + 22.5) continue;
    addBox(0.24, 3.35, 0.14, px, 1.675, z1 + 0.07, mStucco, 2.4, 2.4);
  }
  for (let pz = z0 + 1; pz <= z1 - 1; pz += 5.0) {
    addBox(0.14, 3.35, 0.24, x0 - 0.07, 1.675, pz, mStucco, 2.4, 2.4);
    addBox(0.14, 3.35, 0.24, x1 + 0.07, 1.675, pz, mStucco, 2.4, 2.4);
  }

  // 3. Bredt forstads-takutstikk over fronten + søyler + «HOME & HOME»-skilt + veggmontert «OPEN»-skilt.
  const canZ = z0 - 1.25;
  addBox(bw + 0.6, 0.42, 2.55, cx, 3.04, canZ, mTrim, 2.4, 2.4);
  addBox(bw + 0.66, 0.06, 2.6, cx, 3.24, canZ, mAccent, 2.4, 2.4);
  addBox(bw + 0.5, 0.06, 2.45, cx, 2.81, canZ, mStucco, 2.4, 2.4);
  for (const colX of [x0 + 0.6, x0 + 8.5, doorCx - 2.3, doorCx + 2.3, x1 - 8.5, x1 - 0.6]) {
    addBox(0.38, 1.15, 0.38, colX, 0.575, z0 - 2.2, mBrick, 1.1, 0.72);
    addBox(0.42, 0.08, 0.42, colX, 1.16, z0 - 2.2, mConcrete, 1.5, 1.5);
    addBox(0.26, 1.66, 0.26, colX, 2.02, z0 - 2.2, mStucco, 2.2, 2.2);
  }
  for (let lx = x0 + 2.5; lx <= x1 - 2.5; lx += 3.8) addBox(0.45, 0.03, 0.22, lx, 2.78, z0 - 1.25, mGlow);
  const sMap = signTex(); if (sMap) track(sMap);
  const mSignFace = track(new THREE.MeshBasicMaterial({ map: sMap, color: golden ? '#ffe7c4' : '#ffffff', fog: true }));
  addBox(11.6, 2.2, 0.36, doorCx, 4.35, z0 - 1.95, mTrim, 2, 2);
  const signPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(11.2, 2.02)), mSignFace);
  signPlane.position.set(doorCx, 4.35, z0 - 2.15);
  signPlane.rotation.y = Math.PI;
  group.add(signPlane);
  // «OPEN»-skilt montert rett på ytterveggen ved siden av inngangsdøra (henger aldri i løse luften).
  if (!level.deserted) {
    const oMap = openSignTex(); if (oMap) track(oMap);
    const ox = doorCx + 1.02;
    addBox(0.66, 0.36, 0.05, ox, 1.54, z0 - 0.025, mTrim);
    const openMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.6, 0.3)), track(new THREE.MeshBasicMaterial({ map: oMap, fog: true })));
    openMesh.position.set(ox, 1.54, z0 - 0.053);
    openMesh.rotation.y = Math.PI;
    group.add(openMesh);
  }

  // 4. Teksturert betongfortau, kantstein og ribbet dørmatte foran inngangen.
  addBox(bw + 1.8, 0.06, 2.5, cx, 0.02, z0 - 1.25, mConcrete, 2.2, 2.2);
  addBox(bw + 1.8, 0.1, 0.16, cx, 0.04, z0 - 2.52, mConcrete, 1.8, 1.8);
  const dMap = doormatTex(); if (dMap) track(dMap);
  const mMat = mat({ map: dMap, color: '#d8d5ce' });
  addBox(1.5, 0.022, 0.92, doorCx, 0.056, z0 - 0.56, mMat);

  // 5. Parkeringsstriper og hjulstoppere (relativt til bygget så slutt-butikken også treffer båsene; ingen lyktestolper).
  const lotX0 = x0 - 6.0, lotX1 = x1 + 5.0;
  const drawRow = (rz) => {
    for (let sx = lotX0; sx <= lotX1 + 0.01; sx += 3.0) {
      if (Math.abs(sx - doorCx) < 3.6) continue;
      addBox(0.11, 0.012, 4.9, sx, 0.01, rz, mPaint);
      if (sx + 3.0 <= lotX1 + 0.01 && Math.abs(sx + 1.5 - doorCx) >= 3.2) addBox(1.85, 0.13, 0.18, sx + 1.5, 0.065, rz + 2.35, mConcrete, 1.4, 1.4);
    }
  };
  drawRow(13.6);
  drawRow(4.6);

  // 6. Hvitt forstads-stakittgjerde langs ytterkanten av tomta (med åpen innkjørsel foran mot veien).
  const [W, H] = [level.w, level.h];
  const fX0 = x0 - 12.85, fX1 = W - 1.15;
  const fenceSpan = (xA, zA, xB, zB) => {
    const dx = xB - xA, dz = zB - zA, len = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
    const mx = (xA + xB) / 2, mz = (zA + zB) / 2;
    addBox(0.06, 0.08, len, mx, 0.32, mz, mFence, 1.2, 1.2, ry);
    addBox(0.06, 0.08, len, mx, 0.86, mz, mFence, 1.2, 1.2, ry);
    const steps = Math.max(1, Math.floor(len / 2.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      addBox(0.12, 1.08, 0.12, xA + dx * t, 0.54, zA + dz * t, mFence, 0.5, 1.0);
    }
    const pickets = Math.floor(len / 0.36);
    const pGeo = track(new THREE.BoxGeometry(0.03, 1.02, 0.11));
    const inst = new THREE.InstancedMesh(pGeo, mFence, pickets);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
    const sc = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
    for (let i = 0; i < pickets; i++) {
      const t = (i + 0.5) / pickets;
      m4.compose(pv.set(xA + dx * t, 0.54, zA + dz * t), q, sc);
      inst.setMatrixAt(i, m4);
    }
    group.add(inst);
  };
  fenceSpan(fX0, 1.15, fX0, level.deserted ? z1 - 0.5 : H - 1.15);
  fenceSpan(fX1, 1.15, fX1, H - 1.15);
  fenceSpan(fX0, H - 1.15, fX1, H - 1.15);
  fenceSpan(fX0, 1.15, doorCx - 6.5, 1.15);
  fenceSpan(doorCx + 6.5, 1.15, fX1, 1.15);

  const photoBoard = createStorePhotoBoard(level);
  if (photoBoard) group.add(photoBoard.group);

  return {
    group,
    photoBoard,
    dispose() { photoBoard?.dispose(); group.removeFromParent(); for (const d of owned) d.dispose(); },
  };
}
