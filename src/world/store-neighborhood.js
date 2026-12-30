// Landlig forstadsnabolag rundt møbelbutikken «Home & Home» (gen/store-level.js):
// teksturerte grønne åser mot horisonten, stille tofelts landevei med grus-skuldre, asfaltinnkjørsel som
// glir inn i parkeringsplassen, strømstolper/ledninger, veiskilt, eneboliger og ekte GLB-trær (store-trees.js).
import * as THREE from 'three';
import { getTexture } from '../textures/index.js';
import { createExtMaterial } from './ext-material.js';
import { populateStoreTrees } from './store-trees.js';

function makeCanvas(w, h, draw, repeat = null) {
  if (typeof document === 'undefined') return null;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeat) t.repeat.set(...repeat);
  t.anisotropy = 4;
  return t;
}

function meadowHillTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#dce2d2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = 194 + ((i * 29) % 44);
      g.fillStyle = `rgb(${v - 4},${v + 6},${v - 14})`;
      g.fillRect((i * 71) % w, (i * 131 + (i >> 5) * 19) % h, 2 + (i & 3), 2 + ((i >> 2) & 3));
    }
  }, [28, 28]);
}

function clapboardTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#f2eee4'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = 'rgba(70,65,58,0.16)'; g.fillRect(0, y, w, 2);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y + 2, w, 2);
    }
  }, [3, 2]);
}

function shingleTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#7c766e'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) {
      const y = r * 16, off = (r % 2) * 16;
      for (let x = -16; x < w; x += 32) {
        const v = 112 + ((r * 23 + x * 7) & 23);
        g.fillStyle = `rgb(${v},${v - 3},${v - 6})`; g.fillRect(x + off + 1, y + 1, 30, 14);
      }
    }
  }, [3, 2]);
}

function roadTex() {
  return makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#484a4e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) {
      const v = 60 + ((i * 19) % 24);
      g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect((i * 53) % w, (i * 113 + (i >> 5) * 17) % h, 2, 2);
    }
    g.fillStyle = '#dec052'; g.fillRect(14, h / 2 - 4, 108, 8);
    g.fillStyle = '#dedcd4'; g.fillRect(0, 10, w, 5); g.fillRect(0, h - 15, w, 5);
  }, [34, 1]);
}

function poleSignTex() {
  return makeCanvas(512, 256, (g, w, h) => {
    g.fillStyle = '#1b2f35'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8a66c'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = '#f8f0dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 58px Georgia, serif'; g.fillText('HOME & HOME', w / 2, h * 0.42);
    g.fillStyle = '#d7b97f'; g.font = '600 24px "Segoe UI", Arial, sans-serif'; g.fillText('FURNITURE · OPEN', w / 2, h * 0.74);
  });
}

function hillY(x, z, cx, cz, W, H) {
  const dx = Math.max(0, Math.abs(x - cx) - (W * 0.5 + 10));
  const dz = Math.max(0, Math.abs(z - cz) - (H * 0.5 + 10));
  const roadKeep = Math.min(1, Math.max(0, (Math.abs(z + 6) - 10) / 22));
  const d = Math.hypot(dx, dz);
  if (d <= 0) return -0.04;
  const s = Math.min(1, d / 95);
  const w1 = 0.5 + 0.5 * Math.sin(x * 0.021 + 0.8) * Math.cos(z * 0.019 - 0.5);
  const w2 = 0.5 + 0.5 * Math.sin((x * 0.7 - z * 0.6) * 0.012 + 2.1);
  return -0.04 + (s * s * (16 * w1 + 22 * w2)) * roadKeep;
}

const HOUSE_COLORS = ['#f2eadc', '#dae4d0', '#f3e6c2', '#d0dce4', '#e6d8ca', '#decbb9', '#ece7da'];
const ROOF_COLORS = ['#7c746b', '#986a56', '#61717b', '#7f7868'];

/** Bygger hele det landlige nabolaget utenfor tomta (hus, vei, strømstolper, GLB-trær og rullende åser). */
export function createStoreNeighborhood(level) {
  const ext = level.storeExterior;
  if (!ext) return null;
  const group = new THREE.Group();
  group.name = 'groundFar';
  const owned = [];
  const track = (x) => (owned.push(x), x);
  const golden = level.sky === 'golden';
  const mat = (opts) => track(createExtMaterial({ ...opts, golden }));

  const [W, H] = [level.w, level.h];
  const cx = W * 0.5, cz = H * 0.5;
  const doorCx = ext.doorX + 0.5;

  // 1. Rullende, teksturert gresslandskap rundt hele tomta (ut til 360 m).
  const gGeo = track(new THREE.PlaneGeometry(660, 660, 64, 64).rotateX(-Math.PI / 2));
  const pos = gGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cLo = new THREE.Color(golden ? '#859150' : '#739552');
  const cHi = new THREE.Color(golden ? '#a3a25c' : '#8faa65');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + cx, wz = pos.getZ(i) + cz;
    const wy = hillY(wx, wz, cx, cz, W, H);
    pos.setXYZ(i, wx, wy, wz);
    const n = 0.5 + 0.5 * Math.sin(wx * 0.045) * Math.cos(wz * 0.041);
    tmp.copy(cLo).lerp(cHi, n * 0.7 + Math.min(0.3, Math.max(0, wy / 30)));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  gGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gGeo.computeVertexNormals();
  const hTex = meadowHillTex(); if (hTex) track(hTex);
  group.add(new THREE.Mesh(gGeo, mat({ map: hTex, vertexColors: true })));

  // 2. Stille tofelts landevei øst–vest + grusskuldre + teksturert asfaltinnkjørsel (samme asfalt som parkeringen!).
  const rMap = roadTex(); if (rMap) track(rMap);
  const road = new THREE.Mesh(track(new THREE.PlaneGeometry(520, 8.6).rotateX(-Math.PI / 2)), mat({ map: rMap, color: '#eae8e2' }));
  road.position.set(cx, 0.01, -6.2);
  group.add(road);
  const gravelMap = typeof document !== 'undefined' ? getTexture('meadowGravel', 4) : null;
  const asphaltMap = typeof document !== 'undefined' ? getTexture('asphalt', 4) : null;
  const mShoulder = mat({ map: gravelMap, repeat: [170, 0.9], color: '#b4aca0' });
  for (const sz of [-11.3, -1.1]) {
    const sh = new THREE.Mesh(track(new THREE.PlaneGeometry(520, 1.8).rotateX(-Math.PI / 2)), mShoulder);
    sh.position.set(cx, -0.005, sz);
    group.add(sh);
  }
  // Innkjørselen slutter ved z = 1.0 der tomta starter og bruker samme 3 m-asfalttekstur som FINISH.ASPHALT.
  const apron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(13.0, 3.1).rotateX(-Math.PI / 2)),
    mat({ map: asphaltMap, repeat: [13.0 / 3, 3.1 / 3], color: '#d5d3cd' }),
  );
  apron.position.set(doorCx, 0.008, -0.5);
  group.add(apron);

  const mPole = mat({ color: '#785e44' });
  const mTrim = mat({ color: '#31444a' });
  const psMap = poleSignTex(); if (psMap) track(psMap);
  const sx = doorCx - 8.2, sz = -0.8;
  for (const dx of [-1.25, 1.25]) {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 3.6, 0.16)), mPole);
    post.position.set(sx + dx, 1.8, sz); group.add(post);
  }
  const sBox = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.6, 0.22)), mTrim);
  sBox.position.set(sx, 2.75, sz); group.add(sBox);
  const sFaceMat = track(new THREE.MeshBasicMaterial({ map: psMap, color: golden ? '#ffe7c4' : '#ffffff', fog: true }));
  for (const side of [-1, 1]) {
    const f = new THREE.Mesh(track(new THREE.PlaneGeometry(3.04, 1.44)), sFaceMat);
    f.position.set(sx, 2.75, sz + side * 0.12); if (side < 0) f.rotation.y = Math.PI; group.add(f);
  }

  // 3. Strømstolper og ledninger langs landeveien.
  const poleGeo = track(new THREE.CylinderGeometry(0.11, 0.15, 7.6, 8));
  const armGeo = track(new THREE.BoxGeometry(0.12, 0.12, 1.8));
  const wireMat = track(new THREE.LineBasicMaterial({ color: '#2f2d2a', fog: true }));
  const poleXs = [];
  for (let px = cx - 140; px <= cx + 140; px += 28) {
    poleXs.push(px);
    const pole = new THREE.Mesh(poleGeo, mPole); pole.position.set(px, 3.8, -12.0); group.add(pole);
    const arm = new THREE.Mesh(armGeo, mPole); arm.position.set(px, 7.1, -12.0); group.add(arm);
  }
  for (const oz of [-0.7, 0.7]) {
    const pts = [];
    for (let i = 0; i + 1 < poleXs.length; i++) {
      const a = poleXs[i], b = poleXs[i + 1];
      for (let k = 0; k <= 6; k++) {
        const t = k / 6;
        pts.push(new THREE.Vector3(a + (b - a) * t, 7.15 - Math.sin(t * Math.PI) * 0.55, -12.0 + oz));
      }
    }
    group.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(pts)), wireMat));
  }

  // 4. Detaljerte 3D-eneboliger rundt tomta.
  const clap = clapboardTex(); if (clap) track(clap);
  const shing = shingleTex(); if (shing) track(shing);
  const mGlass = mat({ color: golden ? '#5d5250' : '#405a6e', emissive: golden ? '#35220e' : '#0a1622' });
  const mFrame = mat({ color: '#f7f4ed' });
  const mDoor = mat({ color: '#7a4234' });
  const mChimney = mat({ color: '#9c5f4c' });
  const mDrive = mat({ map: gravelMap, repeat: [1.5, 3.2], color: '#bdb7aa' });
  const mHedge = mat({ color: '#456a39' });

  const buildHouse = (hx, hz, ry, w, d, storeys, ci, ri) => {
    const hGrp = new THREE.Group();
    const gy = hillY(hx, hz, cx, cz, W, H);
    hGrp.position.set(hx, gy, hz);
    hGrp.rotation.y = ry;
    const wallH = storeys > 1 ? 5.6 : 3.2;
    const mWall = mat({ map: clap, color: HOUSE_COLORS[ci % HOUSE_COLORS.length] });
    const mRoof = mat({ map: shing, color: ROOF_COLORS[ri % ROOF_COLORS.length] });
    const add = (geo, m, x, y, z, rx = 0, rz = 0) => {
      const o = new THREE.Mesh(track(geo), m);
      o.position.set(x, y, z);
      if (rx) o.rotation.x = rx;
      if (rz) o.rotation.z = rz;
      hGrp.add(o);
    };
    add(new THREE.BoxGeometry(w + 0.16, 0.55, d + 0.16), mDrive, 0, 0.2, 0);
    add(new THREE.BoxGeometry(w, wallH, d), mWall, 0, 0.45 + wallH / 2, 0);
    const rise = Math.max(1.8, d * 0.28), halfD = d / 2 + 0.55, slopeLen = Math.hypot(halfD, rise), ang = Math.atan2(rise, halfD);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(w + 0.9, 0.14, slopeLen), mRoof, 0, 0.45 + wallH + rise / 2 - 0.04, s * halfD / 2, s * ang);
      add(new THREE.BoxGeometry(w + 0.92, 0.16, 0.06), mFrame, 0, 0.45 + wallH - 0.04, s * (d / 2 + 0.52));
    }
    const gGeo = track(new THREE.ShapeGeometry(new THREE.Shape().moveTo(-d / 2, 0).lineTo(d / 2, 0).lineTo(0, rise).closePath()));
    for (const sx2 of [-1, 1]) {
      const gb = new THREE.Mesh(gGeo, mWall);
      gb.position.set(sx2 * (w / 2 + 0.01), 0.45 + wallH, 0);
      gb.rotation.y = sx2 > 0 ? Math.PI / 2 : -Math.PI / 2;
      hGrp.add(gb);
    }
    add(new THREE.BoxGeometry(0.68, rise + 1.3, 0.68), mChimney, w * 0.24, 0.45 + wallH + (rise + 1.3) / 2 - 0.2, -d * 0.18);
    const pw = Math.min(w * 0.55, 5.2);
    add(new THREE.BoxGeometry(pw, 0.38, 2.0), mDrive, 0, 0.24, d / 2 + 1.0);
    add(new THREE.BoxGeometry(pw + 0.3, 0.14, 2.2), mRoof, 0, 3.05, d / 2 + 1.05, 0.14);
    for (const px2 of [-pw / 2 + 0.18, pw / 2 - 0.18]) add(new THREE.BoxGeometry(0.14, 2.65, 0.14), mFrame, px2, 1.72, d / 2 + 1.9);
    add(new THREE.BoxGeometry(1.05, 2.15, 0.08), mDoor, 0, 1.5, d / 2 + 0.03);
    add(new THREE.BoxGeometry(1.22, 2.26, 0.04), mFrame, 0, 1.52, d / 2 + 0.01);
    for (const hx2 of [-w * 0.36, w * 0.36]) add(new THREE.BoxGeometry(2.1, 0.78, 0.75), mHedge, hx2, 0.4, d / 2 + 0.65);
    const winYs = storeys > 1 ? [1.95, 4.55] : [1.95];
    for (const wy of winYs) {
      for (const wx of [-w * 0.33, w * 0.33]) {
        add(new THREE.BoxGeometry(1.36, 1.46, 0.06), mFrame, wx, wy, d / 2 + 0.02);
        add(new THREE.BoxGeometry(1.16, 1.26, 0.08), mGlass, wx, wy, d / 2 + 0.03);
        add(new THREE.BoxGeometry(1.16, 0.06, 0.1), mFrame, wx, wy, d / 2 + 0.03);
      }
      for (const sx2 of [-1, 1]) {
        add(new THREE.BoxGeometry(0.06, 1.4, 1.3), mFrame, sx2 * (w / 2 + 0.02), wy, 0);
        add(new THREE.BoxGeometry(0.08, 1.2, 1.1), mGlass, sx2 * (w / 2 + 0.03), wy, 0);
      }
    }
    add(new THREE.BoxGeometry(3.2, 0.04, 7.5), mDrive, w * 0.35, 0.03, d / 2 + 3.8);
    add(new THREE.BoxGeometry(0.08, 1.05, 0.08), mPole, -w * 0.32, 0.52, d / 2 + 4.8);
    add(new THREE.BoxGeometry(0.24, 0.22, 0.44), mTrim, -w * 0.32, 1.06, d / 2 + 4.8);
    group.add(hGrp);
  };

  const HOUSES = [
    [-22, -26, 0, 11, 8, 2, 0, 0], [6, -28, 0.05, 10, 7.5, 1, 1, 1], [30, -29, -0.04, 12, 8.5, 2, 2, 2],
    [56, -27, 0.03, 10.5, 8, 1, 3, 0], [82, -26, -0.05, 11.5, 8, 2, 4, 3],
    [-22, 14, Math.PI / 2, 10, 7.5, 1, 5, 1], [-24, 42, Math.PI / 2 - 0.08, 11, 8, 2, 6, 2],
    [84, 16, -Math.PI / 2, 10.5, 8, 2, 0, 3], [86, 44, -Math.PI / 2 + 0.06, 11, 7.5, 1, 2, 0],
    [-4, 76, Math.PI, 10.5, 8, 1, 1, 2], [24, 79, Math.PI + 0.05, 12, 8.5, 2, 3, 1],
    [50, 77, Math.PI - 0.06, 10, 7.5, 1, 4, 0], [74, 78, Math.PI + 0.03, 11, 8, 2, 5, 3],
    [-48, -24, 0.08, 10, 8, 1, 6, 1], [108, -25, -0.06, 11, 8, 2, 1, 0], [34, -56, 0.1, 11, 8, 1, 0, 2],
  ];
  for (const h of HOUSES) buildHouse(...h);

  // 5. Ekte GLB-trær (3 sommerfuruer + løvtre) instansiert over åsene og rundt husene (store-trees.js).
  const treeSpots = [];
  let s = 1337;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 165; i++) {
    const a = rnd() * Math.PI * 2, rad = 36 + rnd() * 115;
    const tx = cx + Math.cos(a) * rad, tz = cz + Math.sin(a) * rad;
    if (tx > -2 && tx < W + 2 && tz > -2 && tz < H + 2) continue;
    if (Math.abs(tz + 6.2) < 8.8) continue;
    if (HOUSES.some(([hx, hz, , hw, hd]) => Math.abs(tx - hx) < hw * 0.7 + 4.5 && Math.abs(tz - hz) < hd * 0.7 + 5.5)) continue;
    const kind = rnd() < 0.58 ? Math.floor(rnd() * 3) : 3;
    treeSpots.push([tx, hillY(tx, tz, cx, cz, W, H), tz, 0.78 + rnd() * 0.62, kind, rnd() * Math.PI * 2]);
  }
  const trees = populateStoreTrees(group, treeSpots, { golden });

  return {
    group,
    ready: trees.ready,
    dispose() { trees.dispose(); group.removeFromParent(); for (const d of owned) d.dispose(); },
  };
}
