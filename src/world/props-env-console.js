// 3D-gjenstanden `envconsole`: kommunalt kontrollbord ved stien på nivå 12 med 3 fysiske slidere
// som styres direkte med musen rett på konsollen (uten popup). Live 3D-avlesning + klikkbar RESET-knapp.
import * as THREE from 'three';
import { box, parts } from './props-geo.js';

const HEAD_Y = 0.94;
const HEAD_Z = 0.02;
const HEAD_TILT = 0.56; // ~32° skråning mot spilleren (+z)
const TRACK_Z0 = 0.128; // bunn av spalte (0 %)
const TRACK_Z1 = -0.044; // topp av spalte (100 % – under de digitale verdiene så knappene aldri dekker teksten)
const KNOB_XS = [-0.245, 0, 0.245];

function drawFaceplate(ctx, W, H, labels = ['DAY', '35%', '+0%'], hover = -1) {
  ctx.fillStyle = '#23272a';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#5a636c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  // Klikkbar RESET-knapp oppe til venstre
  ctx.fillStyle = hover === 3 ? '#d95448' : '#96372f';
  ctx.fillRect(22, 18, 86, 30);
  ctx.strokeStyle = '#e8968a';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 18, 86, 30);
  ctx.fillStyle = '#fff3ee';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('RESET', 65, 38);

  // Topptekst
  ctx.fillStyle = '#e0be6a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('SECTOR 12 · ATMOSPHERE', W * 0.54, 34);
  ctx.fillStyle = '#8b95a0';
  ctx.font = '12px monospace';
  ctx.fillText('DRAG SLIDERS DIRECTLY · LOCAL ONLY', W * 0.54, 52);

  // 3 spalter med live digital verdi over hver slider
  const cols = [
    { x: W * 0.215, title: 'TIME', val: labels[0], col: '#f2c762' },
    { x: W * 0.5, title: 'FOG', val: labels[1], col: '#7ed8ec' },
    { x: W * 0.785, title: 'WARMTH', val: labels[2], col: '#f29462' },
  ];
  cols.forEach((col, idx) => {
    // Lite digitalt vindu over spalten
    ctx.fillStyle = '#0c1012';
    ctx.fillRect(col.x - 56, 62, 112, 24);
    ctx.strokeStyle = hover === idx ? col.col : '#3a4248';
    ctx.lineWidth = hover === idx ? 2.5 : 1.5;
    ctx.strokeRect(col.x - 56, 62, 112, 24);
    ctx.fillStyle = col.col;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(col.val, col.x, 79);

    // Selve spalten + skala-merker
    ctx.fillStyle = '#0d0f11';
    ctx.fillRect(col.x - 8, 94, 16, 114);
    ctx.strokeStyle = '#737d87';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 6; i++) {
      const y = 98 + i * 17.5;
      const len = i % 3 === 0 ? 15 : 8;
      ctx.beginPath(); ctx.moveTo(col.x - 14 - len, y); ctx.lineTo(col.x - 14, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(col.x + 14, y); ctx.lineTo(col.x + 14 + len, y); ctx.stroke();
    }
    ctx.fillStyle = '#eee8da';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(col.title, col.x, 232);
  });
}

/** Statisk kropp for `envconsole` (brukes av world/props.js → center()). */
export function envconsole() {
  const head = box(0.92, 0.12, 0.48, 0, 0, 0);
  head.rotateX(HEAD_TILT);
  head.translate(0, HEAD_Y, HEAD_Z);

  const trim = box(0.95, 0.03, 0.51, 0, 0.06, 0);
  trim.rotateX(HEAD_TILT);
  trim.translate(0, HEAD_Y, HEAD_Z);

  const vents = [];
  for (let i = 0; i < 4; i++) vents.push(box(0.46, 0.018, 0.02, 0, 0.32 + i * 0.06, 0.155));

  return parts([
    { geoms: [box(0.86, 0.08, 0.5, 0, 0.04, 0)], color: '#64625c' },
    { geoms: [box(0.68, 0.78, 0.34, 0, 0.47, -0.02), head], color: '#454a4f', finish: 'steel' },
    { geoms: [box(0.74, 0.05, 0.38, 0, 0.12, -0.02), ...vents], color: '#222528', finish: 'steel' },
    { geoms: [trim], color: '#788088', finish: 'steel' },
  ]);
}

/** Festes på 3D-instansen i world/objects.js: live canvas-panel, strøm-LED, 3 bevegelige 3D-knapper og klikkflate. */
export function addEnvConsoleRig(item, owned) {
  const rig = new THREE.Group();
  rig.position.set(0, HEAD_Y, HEAD_Z);
  rig.rotation.x = HEAD_TILT;

  // Dynamisk frontplate med live verdier + klikkbar RESET-knapp
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  drawFaceplate(ctx, 512, 256);
  const faceTex = new THREE.CanvasTexture(canvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceGeo = new THREE.PlaneGeometry(0.86, 0.43);
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, toneMapped: false });
  const planeMesh = new THREE.Mesh(faceGeo, faceMat);
  planeMesh.rotation.x = -Math.PI / 2;
  planeMesh.position.set(0, 0.078, 0);
  rig.add(planeMesh);
  owned.push(faceGeo, faceMat, faceTex);

  // Grønn strøm-LED
  const ledGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.016, 12);
  const ledMat = new THREE.MeshBasicMaterial({ color: '#64f096' });
  const led = new THREE.Mesh(ledGeo, ledMat);
  led.position.set(0.38, 0.084, -0.165);
  rig.add(led);
  owned.push(ledGeo, ledMat);

  // 3 tydelige, taktile 3D-faderknapper
  const baseCols = [0xe8b84e, 0x6ecae0, 0xe88352];
  const hiCols = [0xffe08a, 0xa8ecff, 0xffb286];
  const capGeo = new THREE.BoxGeometry(0.072, 0.042, 0.046);
  const lineGeo = new THREE.BoxGeometry(0.074, 0.008, 0.009);
  const darkMat = new THREE.MeshBasicMaterial({ color: '#141618' });
  owned.push(capGeo, lineGeo, darkMat);

  const mats = [];
  const knobs = KNOB_XS.map((x, idx) => {
    const k = new THREE.Group();
    k.position.set(x, 0.082, 0.02);
    const mat = new THREE.MeshBasicMaterial({ color: baseCols[idx] });
    mats.push(mat);
    owned.push(mat);
    const cap = new THREE.Mesh(capGeo, mat);
    cap.position.y = 0.021;
    const line = new THREE.Mesh(lineGeo, darkMat);
    line.position.y = 0.043;
    k.add(cap, line);
    rig.add(k);
    return k;
  });

  item.add(rig);
  let curLabels = ['DAY', '35%', '+0%'];
  let curHover = -1;
  const redraw = () => {
    drawFaceplate(ctx, 512, 256, curLabels, curHover);
    faceTex.needsUpdate = true;
  };
  const setKnob = (knob, norm) => {
    const n = Math.max(0, Math.min(1, norm));
    knob.position.z = TRACK_Z0 + n * (TRACK_Z1 - TRACK_Z0);
  };
  setKnob(knobs[0], 0);
  setKnob(knobs[1], 0.35);
  setKnob(knobs[2], 0.5);

  item.userData.envRig = {
    rig,
    planeMesh,
    trackZ: [TRACK_Z0, TRACK_Z1],
    knobXs: KNOB_XS,
    setSliders(timeNorm, fogNorm, warmNorm, labels = curLabels) {
      setKnob(knobs[0], timeNorm);
      setKnob(knobs[1], fogNorm);
      setKnob(knobs[2], warmNorm);
      curLabels = labels;
      redraw();
    },
    setHover(idx) {
      if (idx === curHover) return;
      curHover = idx;
      mats.forEach((m, i) => m.color.setHex(i === idx ? hiCols[i] : baseCols[i]));
      redraw();
    },
  };
}
