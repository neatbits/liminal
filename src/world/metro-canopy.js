// Perrongtaket på utestasjons-nivået (Noclip nivå 3, gen/city-metro.js): erstatter de grove by-boksene med et skikkelig
// stasjonstak i korrugert metall/betong med verdensskalerte UV-er, ståldragere, H-bjelkesøyler på betongsokkel og innfelte lysrør.
import * as THREE from 'three';
import { createExtMaterial } from './ext-material.js';

function makeCanvas(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** Korrugert/rillet himling (underside av perrongtak) med skarpe lameller, tverrskjøter og lett værslitasje. */
function soffitTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#c4c9cf';
    g.fillRect(0, 0, w, h);
    const ribs = 16;
    const rw = w / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * rw;
      const grd = g.createLinearGradient(x, 0, x + rw, 0);
      grd.addColorStop(0, '#9ba2aa');
      grd.addColorStop(0.18, '#cfd4da');
      grd.addColorStop(0.55, '#c2c8ce');
      grd.addColorStop(0.84, '#8d949c');
      grd.addColorStop(1, '#798088');
      g.fillStyle = grd;
      g.fillRect(x, 0, rw, h);
    }
    // Tverrskjøt mellom himlingsplater.
    g.fillStyle = 'rgba(42,48,54,0.34)';
    g.fillRect(0, h * 0.5 - 1, w, 2);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, h * 0.5 + 1, w, 1);
    for (let i = 0; i < 2200; i++) {
      const v = (i * 29) & 1 ? 'rgba(255,255,255,0.05)' : 'rgba(35,40,48,0.07)';
      g.fillStyle = v;
      g.fillRect((i * 53) % w, (i * 113 + (i >> 4) * 19) % h, 2, 3);
    }
  });
}

/** Malt konstruksjonsstål til gesims, dragere og H-bjelkesøyler. */
function steelTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#7c858f';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 3) {
      const v = 114 + ((y * 13) % 18);
      g.fillStyle = `rgb(${v},${v + 7},${v + 14})`;
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 2400; i++) {
      const v = (i * 31) & 1 ? 'rgba(230,240,250,0.08)' : 'rgba(28,34,42,0.11)';
      g.fillStyle = v;
      g.fillRect((i * 67) % w, (i * 101 + (i >> 5) * 23) % h, 2, 5);
    }
  });
}

/** Lys arkitektonisk betong til takdekke og søylesokler. */
function concreteTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#b4b2ac';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) {
      const v = 162 + ((i * 23) % 34);
      g.fillStyle = `rgb(${v},${v - 1},${v - 4})`;
      g.fillRect((i * 71) % w, (i * 137 + (i >> 6) * 29) % h, 2, 2);
    }
    g.fillStyle = 'rgba(55,58,62,0.14)';
    g.fillRect(0, 127, w, 2);
    g.fillRect(127, 0, 2, h);
  });
}

/** BoxGeometry med UV-er skalert til meter på hver side så teksturer aldri strekkes. */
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

/** Bygger stasjonstaket over uteperrongen på nivå 3. */
export function createMetroCanopy(spec) {
  if (!spec) return null;
  const group = new THREE.Group();
  group.name = 'metroCanopy';
  const owned = [];
  const track = (x) => (owned.push(x), x);

  const tSoffit = soffitTex(); if (tSoffit) track(tSoffit);
  const tSteel = steelTex(); if (tSteel) track(tSteel);
  const tConc = concreteTex(); if (tConc) track(tConc);

  // Undersiden får mykt reflektert lys fra den lyse fliseperrongen så himlingen og stålet aldri blir sort.
  const mSoffit = track(createExtMaterial({ map: tSoffit, color: '#e4eaf0', emissive: '#343c46' }));
  const mSteel = track(createExtMaterial({ map: tSteel, color: '#d4dce4', emissive: '#1e242c' }));
  const mConc = track(createExtMaterial({ map: tConc, color: '#dcd9d2', emissive: '#181a1e' }));
  const mHousing = track(createExtMaterial({ color: '#505862', emissive: '#14181e' }));
  const mLight = track(new THREE.MeshBasicMaterial({ color: '#f2f7ff', fog: true }));

  const add = (w, h, d, x, y, z, mat, tileU = 1, tileV = tileU) => {
    const mesh = new THREE.Mesh(track(worldBox(w, h, d, tileU, tileV)), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const { x0, x1, z0, z1, floor, roof, pillars, pillarZ } = spec;
  const w = x1 - x0, d = z1 - z0;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  // 1. Korrugert himling (underside) og betongdekke (overside).
  add(w - 0.08, 0.06, d - 0.08, cx, roof + 0.03, cz, mSoffit, 1.2, 1.8);
  add(w - 0.06, 0.22, d - 0.06, cx, roof + 0.17, cz, mConc, 2.2, 2.2);

  // 2. Stålgesims / dryppkant rundt alle fire sider av taket.
  const fH = 0.34, fY = roof + 0.15;
  add(w + 0.08, fH, 0.08, cx, fY, z0 - 0.01, mSteel, 1.6, 0.6);
  add(w + 0.08, fH, 0.08, cx, fY, z1 + 0.01, mSteel, 1.6, 0.6);
  add(0.08, fH, d + 0.08, x0 - 0.01, fY, cz, mSteel, 1.6, 0.6);
  add(0.08, fH, d + 0.08, x1 + 0.01, fY, cz, mSteel, 1.6, 0.6);

  // 3. Langsgående hoveddrager over søylerekken og tverrgående utkragingsribber hver 2. meter (på linje med søylene).
  add(w - 0.24, 0.18, 0.24, cx, roof - 0.09, pillarZ, mSteel, 1.8, 0.6);
  for (let rx = x0 + 2; rx <= x1 - 2; rx += 2) {
    add(0.1, 0.12, d - 0.18, rx, roof - 0.06, cz, mSteel, 1.2, 0.5);
  }

  // 4. Fire innfelte lysrørarmaturer midt i hvert sitt felt mellom ribbene over venteområdet.
  const lampZ = z0 + d * 0.58;
  for (const lx of [x0 + 3, x0 + 7, x0 + 9, x0 + 13]) {
    add(1.5, 0.06, 0.2, lx, roof - 0.03, lampZ, mHousing, 0);
    add(1.4, 0.025, 0.13, lx, roof - 0.065, lampZ, mLight, 0);
  }

  // 5. Tre H-bjelkesøyler i stål med betongsokkel, fotplate og hodebeslag mot drageren.
  const colH = roof - floor - 0.42;
  const colY = floor + 0.28 + colH / 2;
  for (const px of pillars) {
    add(0.4, 0.24, 0.4, px, floor + 0.12, pillarZ, mConc, 0.8, 0.8);
    add(0.34, 0.04, 0.34, px, floor + 0.26, pillarZ, mSteel, 0.6, 0.6);
    // H-bjelke: steg + to flenser.
    add(0.08, colH, 0.26, px, colY, pillarZ, mSteel, 0.8, 1.6);
    add(0.28, colH, 0.06, px, colY, pillarZ - 0.12, mSteel, 0.8, 1.6);
    add(0.28, colH, 0.06, px, colY, pillarZ + 0.12, mSteel, 0.8, 1.6);
    // Toppkrage og konsoll opp i hoveddrageren.
    add(0.34, 0.14, 0.34, px, roof - 0.21, pillarZ, mSteel, 0.8, 0.6);
  }

  return {
    group,
    dispose() {
      group.removeFromParent();
      for (const d of owned) d.dispose();
    },
  };
}
