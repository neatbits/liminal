// 3D-gjenstander for Byens arkiv (gen/city-archive.js): messingplakett på veggen (cityplaque),
// sammenrullet blåkopi på bord/gulv (cityblueprint) og skjult UV-reaktivt arkitektmerke på veggen (uvmark).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { ARCHIVE_BY_ID, UV_MARKS } from '../gen/city-archive.js';

function canvasTex(w, h, draw) {
  if (typeof document === 'undefined') return null;
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Veggmontert messingplakett fra Meridian Prototype IV (cityplaque:<id>). */
export function cityplaque(key = 'cityplaque:1') {
  const id = Number(key.split(':')[1]) || 1;
  const rec = ARCHIVE_BY_ID.get(id);
  const map = canvasTex(384, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, '#362c1c'); grd.addColorStop(1, '#241d12');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c8a55d'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = 'rgba(200,165,93,0.45)'; g.lineWidth = 2; g.strokeRect(20, 20, w - 40, h - 40);
    for (const [cx, cy] of [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]]) {
      g.fillStyle = '#d4b36a'; g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#e8cf8e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 22px Georgia, serif';
    g.fillText('MERIDIAN PROTOTYPE IV', w / 2, 62);
    g.fillStyle = '#c8a55d'; g.font = '600 16px ui-monospace, monospace';
    g.fillText(`${rec?.code ?? 'M-01'} · SECTOR 0`, w / 2, 100);
    g.fillStyle = '#f2e4bd'; g.font = '700 24px Georgia, serif';
    g.fillText((rec?.title ?? 'Municipal Plaque').slice(0, 24), w / 2, 152);
    g.fillStyle = 'rgba(220,196,136,0.72)'; g.font = '500 15px ui-monospace, monospace';
    g.fillText(rec?.date ?? '1984', w / 2, 204);
  });
  const plate = box(0.76, 0.48, 0.03, 0, 0.24, 0.015);
  const face = new THREE.PlaneGeometry(0.71, 0.43);
  face.translate(0, 0.24, 0.032);
  return parts([
    { color: '#8a6d38', geoms: [plate], finish: 'brass' },
    { color: '#ffffff', map, geoms: [face], unlit: false },
  ]);
}

/** Sammenrullet blåkopi på bord eller gulv (cityblueprint:<id>). */
export function cityblueprint(key = 'cityblueprint:3') {
  const id = Number(key.split(':')[1]) || 3;
  const rec = ARCHIVE_BY_ID.get(id);
  const map = canvasTex(384, 256, (g, w, h) => {
    g.fillStyle = '#183d6b'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(210,235,255,0.22)'; g.lineWidth = 1;
    for (let x = 16; x < w; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 16; y < h; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = 'rgba(235,246,255,0.85)'; g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.strokeRect(36, 40, 140, 110);
    g.strokeRect(190, 40, 150, 74);
    g.beginPath(); g.moveTo(36, 95); g.lineTo(176, 95); g.moveTo(106, 40); g.lineTo(106, 150); g.stroke();
    g.fillStyle = '#eef7ff'; g.font = '700 18px ui-monospace, monospace';
    g.fillText(`${rec?.code ?? 'M-03'} // SECTOR 0`, 36, 188);
    g.font = '500 14px ui-monospace, monospace';
    g.fillText((rec?.title ?? 'BLUEPRINT').toUpperCase().slice(0, 28), 36, 214);
  });
  const sheet = new THREE.PlaneGeometry(0.68, 0.46);
  sheet.rotateX(-Math.PI / 2);
  sheet.translate(0, 0.014, 0);
  const rollL = cylinder(0.024, 0.47, 0, 0, 0, 12);
  rollL.rotateX(Math.PI / 2);
  rollL.translate(-0.34, 0.024, 0);
  const rollR = cylinder(0.024, 0.47, 0, 0, 0, 12);
  rollR.rotateX(Math.PI / 2);
  rollR.translate(0.34, 0.024, 0);
  return parts([
    { color: '#ffffff', map, geoms: [sheet] },
    { color: '#dce9f7', geoms: [rollL, rollR] },
  ]);
}

/** Skjult UV-reaktivt arkitektmerke på veggen (uvmark:<depth>): usynlig i vanlig lys, lyser i UV-lommelykt. */
export function uvmark(key = 'uvmark:0') {
  const depth = Number(key.split(':')[1]) || 0;
  const text = UV_MARKS[depth] ?? 'SECTOR 0 · MERIDIAN';
  const map = canvasTex(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(130, 245, 255, 0.92)';
    g.lineWidth = 4;
    g.strokeRect(16, 18, w - 32, h - 36);
    g.beginPath();
    g.moveTo(28, 30); g.lineTo(54, 30); g.moveTo(28, 30); g.lineTo(28, 56);
    g.moveTo(w - 28, h - 30); g.lineTo(w - 54, h - 30); g.moveTo(w - 28, h - 30); g.lineTo(w - 28, h - 56);
    g.stroke();
    g.fillStyle = '#a8f8ff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n');
    g.font = '700 28px ui-monospace, monospace';
    g.fillText(lines[0] ?? '', w / 2, h * 0.4);
    g.fillStyle = '#d2c2ff';
    g.font = '600 21px ui-monospace, monospace';
    g.fillText(lines[1] ?? '', w / 2, h * 0.67);
  });
  const quad = new THREE.PlaneGeometry(1.35, 0.68);
  quad.translate(0, 0.34, 0.008);
  return parts([{ color: '#ffffff', map, geoms: [quad], uvReactive: true, decal: true }]);
}

/** Tom messingramme på veggen i City Archive-rommet for en plakett spilleren ikke har funnet ennå (archiveslot:<id>). */
export function archiveslot(key = 'archiveslot:1') {
  const id = Number(key.split(':')[1]) || 1;
  const rec = ARCHIVE_BY_ID.get(id);
  const map = canvasTex(384, 256, (g, w, h) => {
    g.fillStyle = '#181613'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(180, 152, 96, 0.38)'; g.lineWidth = 4; g.setLineDash([10, 8]);
    g.strokeRect(16, 16, w - 32, h - 32);
    g.setLineDash([]);
    g.fillStyle = 'rgba(185, 166, 126, 0.62)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 22px ui-monospace, monospace';
    g.fillText(`${rec?.code ?? 'M-01'} · LEVEL ${String(rec?.depth ?? 3).padStart(2, '0')}`, w / 2, h * 0.40);
    g.fillStyle = 'rgba(155, 142, 118, 0.5)'; g.font = '500 16px ui-monospace, monospace';
    g.fillText('UNRECOVERED PLAQUE', w / 2, h * 0.64);
  });
  const plate = box(0.76, 0.48, 0.02, 0, 0.24, 0.01);
  const face = new THREE.PlaneGeometry(0.72, 0.44);
  face.translate(0, 0.24, 0.022);
  return parts([
    { color: '#2b251e', geoms: [plate] },
    { color: '#ffffff', map, geoms: [face], unlit: false },
  ]);
}

/** Bærbar 16mm-fremviser på bord (archiveprojector): mørkt metallhus, to filmspoler på armene og kromlinse mot +z. */
export function archiveprojector() {
  const body = [
    box(0.28, 0.17, 0.34, 0, 0.095, 0),
    box(0.32, 0.025, 0.38, 0, 0.012, 0),
    box(0.05, 0.16, 0.04, -0.09, 0.25, -0.06), // bakre spolearm
    box(0.05, 0.18, 0.04, -0.09, 0.26, 0.07),  // fremre spolearm
  ];
  const reels = [
    cylinder(0.11, 0.022, 0, 0, 0, 20).rotateZ(Math.PI / 2).translate(-0.11, 0.33, -0.07),
    cylinder(0.11, 0.022, 0, 0, 0, 20).rotateZ(Math.PI / 2).translate(-0.11, 0.35, 0.08),
  ];
  const chrome = [
    cylinder(0.036, 0.08, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0.03, 0.12, 0.20), // linserør
    cylinder(0.028, 0.03, 0, 0, 0, 14).rotateZ(Math.PI / 2).translate(-0.122, 0.33, -0.07),
    cylinder(0.028, 0.03, 0, 0, 0, 14).rotateZ(Math.PI / 2).translate(-0.122, 0.35, 0.08),
  ];
  const lens = [cylinder(0.028, 0.015, 0, 0, 0, 14).rotateX(Math.PI / 2).translate(0.03, 0.12, 0.242)];
  const sw = [box(0.02, 0.035, 0.02, 0.145, 0.09, 0.06)];
  return parts([
    { color: '#2b2d30', finish: 'steel', geoms: body },
    { color: '#1b1d20', geoms: reels },
    { color: '#cfd4da', finish: 'chrome', geoms: chrome },
    { color: '#222832', geoms: lens },
    { color: '#b53a2e', geoms: sw },
  ]);
}

/** Sammenleggbart lerret på trebeint stativ (tripodscreen): kromføtter, rullekasse og matt lerretsduk mot +z. */
export function tripodscreen() {
  const sw = 2.16, sh = 1.32, yBot = 0.96, yMid = yBot + sh / 2;
  const legs = [];
  for (const ang of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const leg = cylinder(0.016, 0.92, 0, 0, 0, 10);
    leg.rotateZ(0.54);
    leg.rotateY(ang);
    leg.translate(Math.cos(ang) * 0.22, 0.38, Math.sin(ang) * 0.22);
    legs.push(leg);
  }
  const chrome = [
    ...legs,
    cylinder(0.022, yBot + sh + 0.12, 0, (yBot + sh + 0.12) / 2, -0.05, 12), // senterstang
    box(0.28, 0.024, 0.024, 0, yBot + sh + 0.10, -0.02), // toppoppheng
  ];
  const frame = [
    box(sw + 0.14, 0.08, 0.09, 0, yBot - 0.03, 0),       // bunnkassett
    box(sw + 0.12, 0.05, 0.05, 0, yBot + sh + 0.025, 0), // topplist
    box(0.045, sh, 0.03, -sw / 2 - 0.02, yMid, 0),
    box(0.045, sh, 0.03, sw / 2 + 0.02, yMid, 0),
  ];
  const back = [box(sw, sh, 0.014, 0, yMid, -0.012)];
  const canvasFace = new THREE.PlaneGeometry(sw, sh).translate(0, yMid, 0.006);
  return parts([
    { color: '#cfd4da', finish: 'chrome', geoms: chrome },
    { color: '#222225', finish: 'steel', geoms: [...frame, ...back] },
    { color: '#d8d3c8', geoms: [canvasFace] },
  ]);
}
