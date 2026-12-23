// Flyplassterminalen av enkle former (core/object-catalog-airport.js), forsiden mot +z og bunnen i y = 0: avgangstavle på
// stålstolper, bagasjebånd, kø-sperre, innsjekkingsskranke med terminalskjerm og digital bagasjevekt, og bagasjetralle.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { rod } from './props-seam-kit.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture } from './props-story.js';

const STEEL = '#aeb5ba';
const DARK = '#22262b';

const BOARDS = [
  { clock: '02:14', rows: [
    ['02:20', 'LM 104', 'NORTHWAY', 'A04', 'BOARDING'],
    ['02:35', 'SK 418', 'PORT HARBOUR', 'B02', 'ON TIME'],
    ['02:50', 'LM 219', 'WESTFIELD', 'A01', 'DELAYED'],
    ['03:05', 'NO 088', 'LAKEVIEW', 'B07', 'ON TIME'],
    ['03:20', 'LM 302', 'SOUTH GATE', 'A06', 'WAIT'],
    ['03:45', 'SK 512', 'HIGHLAND', 'B03', 'DELAYED'],
    ['04:00', 'LM 009', 'TERMINAL B', 'A02', 'CLOSED'],
  ] },
  { clock: '23:48', rows: [
    ['23:55', 'LM 812', 'CENTRAL', 'B01', 'BOARDING'],
    ['00:10', 'NO 204', 'EASTBAY', 'A05', 'DELAYED'],
    ['00:25', 'LM 410', 'RIVERGATE', 'B04', 'ON TIME'],
    ['00:40', 'SK 119', 'MIDLANDS', 'A03', 'WAIT'],
    ['01:00', 'LM 055', 'NORTHWAY', 'B06', 'DELAYED'],
    ['01:15', 'NO 331', 'HARBOUR', 'A02', 'ON TIME'],
    ['01:30', 'LM 700', 'WESTFIELD', 'B02', 'CLOSED'],
  ] },
  { clock: '04:05', rows: [
    ['04:15', 'SK 014', 'HIGHLAND', 'A02', 'BOARDING'],
    ['04:30', 'LM 188', 'TERMINAL C', 'B05', 'ON TIME'],
    ['04:45', 'NO 402', 'LAKEVIEW', 'A07', 'DELAYED'],
    ['05:00', 'LM 611', 'PORT HARBOUR', 'B01', 'ON TIME'],
    ['05:20', 'SK 290', 'EASTBAY', 'A04', 'WAIT'],
    ['05:35', 'LM 044', 'SOUTH GATE', 'B03', 'DELAYED'],
    ['05:50', 'NO 901', 'CENTRAL', 'A01', 'ON TIME'],
  ] },
];

/** Avgangstavle på to børstede stålstolper (key fids:v): ekte skjerm med klokkeslett, fly, gater og status. */
export function fids(key = 'fids:0') {
  const tex = propTextures();
  const [w, h, y] = [1.4, 0.82, 1.85];
  const board = BOARDS[(+key.split(':')[1] || 0) % BOARDS.length];
  const map = canvasTexture(w, h, (g, W, H) => {
    g.fillStyle = '#0a0d12';
    g.fillRect(0, 0, W, H);
    // Toppfelt med overskrift og klokke.
    g.fillStyle = '#152538';
    g.fillRect(0, 0, W, H * 0.145);
    g.fillStyle = '#e8eef5';
    g.font = `bold ${Math.round(H * 0.072)}px sans-serif`;
    g.textBaseline = 'middle';
    g.fillText('DEPARTURES', W * 0.035, H * 0.074);
    g.fillStyle = '#ffcb57';
    g.font = `bold ${Math.round(H * 0.072)}px "Consolas", "Courier New", monospace`;
    g.textAlign = 'right';
    g.fillText(board.clock, W * 0.965, H * 0.074);
    g.textAlign = 'left';
    // Kolonneoverskrifter.
    g.fillStyle = '#7c92aa';
    g.font = `bold ${Math.round(H * 0.044)}px "Consolas", "Courier New", monospace`;
    const hy = H * 0.195;
    g.fillText('TIME', W * 0.035, hy);
    g.fillText('FLIGHT', W * 0.165, hy);
    g.fillText('DESTINATION', W * 0.325, hy);
    g.fillText('GATE', W * 0.67, hy);
    g.fillText('STATUS', W * 0.785, hy);
    // 7 avgangslinjer med vekslende mørke rader.
    g.font = `bold ${Math.round(H * 0.056)}px "Consolas", "Courier New", monospace`;
    board.rows.forEach(([time, flight, dest, gate, status], k) => {
      const ry = H * (0.28 + k * 0.102);
      if (k % 2 === 1) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(0, ry - H * 0.048, W, H * 0.096); }
      g.fillStyle = '#ffcb57'; g.fillText(time, W * 0.035, ry);
      g.fillStyle = '#d4e2ee'; g.fillText(flight, W * 0.165, ry);
      g.fillStyle = '#eef4fa'; g.fillText(dest, W * 0.325, ry, W * 0.32);
      g.fillStyle = '#9fd0ff'; g.fillText(gate, W * 0.67, ry);
      g.fillStyle = status === 'DELAYED' ? '#ff6150' : status === 'BOARDING' || status === 'ON TIME' ? '#72f09a' : status === 'WAIT' ? '#ffcb57' : '#85909c';
      g.fillText(status, W * 0.785, ry, W * 0.19);
    });
    // Svake skannelinjer for skjermfølelse.
    g.fillStyle = 'rgba(0,0,0,0.16)';
    for (let py = 0; py < H; py += 4) g.fillRect(0, py, W, 1);
  });
  const screen = new THREE.PlaneGeometry(w, h).translate(0, y, 0.052);
  return [
    ...parts([
      { color: STEEL, map: tex.brushedSteel, finish: 'steel', geoms: [
        cylinder(0.036, y + h / 2, -0.54, (y + h / 2) / 2, -0.055, 12),
        cylinder(0.036, y + h / 2, 0.54, (y + h / 2) / 2, -0.055, 12),
        box(1.32, 0.038, 0.34, 0, 0.019, -0.055),
        box(1.16, 0.05, 0.04, 0, y - h / 2 - 0.05, -0.055),
      ] },
      { color: DARK, map: tex.brushedSteel, finish: 'steel', geoms: [
        box(w + 0.08, h + 0.08, 0.095, 0, y, 0),
        box(w + 0.02, 0.025, 0.02, 0, y - h / 2 - 0.022, 0.045),
      ] },
      { color: '#52e07a', unlit: true, geoms: [box(0.016, 0.01, 0.008, w / 2 - 0.04, y - h / 2 - 0.022, 0.055)] },
    ]),
    ...parts([{ color: '#ffffff', map, unlit: true, geoms: [screen] }]),
  ];
}

/** Bagasjebånd: en lang løkke med avrundede ender, metallkant og en midtøy – og én koffert som ingen hentet. */
export function carousel() {
  const tex = propTextures();
  const [L, W] = [3.6, 2.4];
  const end = (r, h, y, x) => cylinder(r, h, x, y, 0, 24);
  return parts([
    { color: '#ffffff', map: tex.rubberBelt, geoms: [box(L, 0.42, W, 0, 0.21, 0), end(W / 2, 0.42, 0.21, -L / 2), end(W / 2, 0.42, 0.21, L / 2)] },
    { color: '#ffffff', map: tex.rubberBelt, geoms: [box(L, 0.04, W - 0.1, 0, 0.44, 0), end(W / 2 - 0.05, 0.04, 0.44, -L / 2), end(W / 2 - 0.05, 0.04, 0.44, L / 2)] },
    { color: STEEL, map: tex.brushedSteel, arm: tex.steelArm, geoms: [box(L, 0.3, 0.9, 0, 0.6, 0), end(0.45, 0.3, 0.6, -L / 2), end(0.45, 0.3, 0.6, L / 2)] },
    { color: '#7b2f2a', map: tex.vinylPad, arm: tex.vinylArm, geoms: [box(0.5, 0.26, 0.3, 0.9, 0.59, 0.8)] },
  ]);
}

/** Kø-sperre: to stolper med fot og et blått bånd imellom. */
export function stanchion() {
  const posts = [-0.45, 0.45].flatMap((x, k) => [cylinder(0.025 + k * 0.002, 0.95 + k * 0.004, x, 0.475 + k * 0.002, 0, 10),
    cylinder(0.15 + k * 0.003, 0.03 + k * 0.004, x, 0.015 + k * 0.002, 0, 16)]);
  return parts([
    { color: STEEL, finish: 'chrome', geoms: posts },
    { color: '#2a4f9a', geoms: [box(0.88, 0.05, 0.012, 0, 0.9, 0)] },
  ]);
}

/** Innsjekkingsskranke (key checkin:v): børstet disk med nummerert skiltbånd, terminalskjerm, tastatur og bagasjevekt med LED-display. */
export function checkin(key = 'checkin:0') {
  const tex = propTextures();
  const num = String(((+key.split(':')[1] || 0) % 6) + 1).padStart(2, '0');
  const fascia = canvasTexture(1.8, 0.2, (g, W, H) => {
    g.fillStyle = '#2d4d70';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e0b34c';
    g.fillRect(0, H - 10, W, 10);
    g.fillStyle = '#f2f6fa';
    g.font = `bold ${Math.round(H * 0.52)}px sans-serif`;
    g.textBaseline = 'middle';
    g.fillText(`CHECK-IN  ${num}`, W * 0.05, H * 0.46);
    g.fillStyle = '#b9d1e8';
    g.font = `${Math.round(H * 0.28)}px sans-serif`;
    g.textAlign = 'right';
    g.fillText('BAGGAGE DROP', W * 0.95, H * 0.48);
  });
  const crt = canvasTexture(0.36, 0.24, (g, W, H) => {
    g.fillStyle = '#0d1a1c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#6fe2b4';
    g.font = `bold ${Math.round(H * 0.13)}px "Consolas", monospace`;
    ['TERM ' + num + ' · READY', 'FLT  LM-204', 'GATE  A04', 'SEAT  14A', 'BAG   00.0 KG', '> _'].forEach((t, i) => g.fillText(t, W * 0.07, H * (0.16 + i * 0.145)));
  });
  const scaleLcd = canvasTexture(0.28, 0.12, (g, W, H) => {
    g.fillStyle = '#120f10';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff5442';
    g.font = `bold ${Math.round(H * 0.62)}px "Consolas", monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('00.0 KG', W / 2, H * 0.54);
  });
  return [
    ...parts([
      { color: '#dfe3e6', map: tex.brushedSteel, geoms: [box(1.8, 0.97, 0.8, -0.4, 0.565, 0)] },
      { color: '#b4bcc2', map: tex.brushedSteel, finish: 'steel', geoms: [
        box(1.86, 0.045, 0.88, -0.4, 1.072, 0),
        box(0.8, 0.04, 0.94, 0.9, 0.21, 0),
        cylinder(0.016, 0.52, 1.24, 0.48, -0.34, 10),
      ] },
      { color: STEEL, finish: 'chrome', geoms: [
        rod(0.014, [0.54, 0.3, -0.42], [0.54, 0.3, 0.42], 8),
        rod(0.014, [1.26, 0.3, -0.42], [1.26, 0.3, 0.42], 8),
      ] },
      { color: DARK, finish: 'steel', geoms: [
        box(1.74, 0.08, 0.74, -0.4, 0.04, 0),
        box(0.42, 0.3, 0.05, -0.42, 1.29, -0.2),
        box(0.08, 0.14, 0.08, -0.42, 1.15, -0.22),
        box(0.34, 0.02, 0.13, -0.42, 1.105, -0.02), // tastatur
        box(0.24, 0.12, 0.18, 0.06, 1.155, -0.14), // boardingkort-skriver
        box(0.76, 0.19, 0.9, 0.9, 0.095, 0),
        box(0.32, 0.15, 0.06, 1.24, 0.78, -0.34), // vektdisplay-hus
      ] },
      { color: '#ffffff', map: tex.rubberBelt, geoms: [box(0.7, 0.03, 0.86, 0.9, 0.245, 0)] },
    ]),
    ...parts([
      { color: '#ffffff', map: fascia, geoms: [new THREE.PlaneGeometry(1.8, 0.2).translate(-0.4, 0.85, 0.404)] },
      { color: '#ffffff', map: crt, unlit: true, geoms: [new THREE.PlaneGeometry(0.36, 0.24).translate(-0.42, 1.29, -0.172)] },
      { color: '#ffffff', map: scaleLcd, unlit: true, geoms: [new THREE.PlaneGeometry(0.28, 0.12).translate(1.24, 0.78, -0.307)] },
    ]),
  ];
}

/** Bagasjetralle: forkrommet rørramme, børstet lasteplate, kurv med flyplasskilt, gummistøtfanger og hjul med nav. */
export function luggagecart() {
  const tex = propTextures();
  const sign = canvasTexture(0.44, 0.18, (g, W, H) => {
    g.fillStyle = '#1f3b5c';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#e5b94c';
    g.fillRect(0, H - 6, W, 6);
    g.fillStyle = '#f2f6fa';
    g.font = `bold ${Math.round(H * 0.34)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TERMINAL A', W / 2, H * 0.38);
    g.fillStyle = '#b9d1e8';
    g.font = `${Math.round(H * 0.22)}px sans-serif`;
    g.fillText('LUGGAGE TROLLEY', W / 2, H * 0.7);
  });
  return [
    ...parts([
      { color: '#cfd6dc', finish: 'chrome', geoms: [
        rod(0.016, [-0.27, 0.08, -0.42], [-0.27, 0.95, -0.42], 10),
        rod(0.016, [0.27, 0.08, -0.42], [0.27, 0.95, -0.42], 10),
        rod(0.015, [-0.27, 0.18, -0.44], [-0.27, 0.18, 0.45], 10),
        rod(0.015, [0.27, 0.18, -0.44], [0.27, 0.18, 0.45], 10),
        rod(0.014, [-0.27, 0.18, 0.45], [0.27, 0.18, 0.45], 10),
        // Liten håndbagasjekurv øverst bak.
        rod(0.008, [-0.25, 0.66, -0.41], [0.25, 0.66, -0.41], 6),
        rod(0.008, [-0.25, 0.66, -0.24], [0.25, 0.66, -0.24], 6),
        rod(0.008, [-0.25, 0.66, -0.41], [-0.25, 0.66, -0.24], 6),
        rod(0.008, [0.25, 0.66, -0.41], [0.25, 0.66, -0.24], 6),
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => cylinder(0.025, 0.044, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(x * 0.25, 0.06, z * 0.37))),
      ] },
      { color: '#9ca4aa', map: tex.brushedSteel, finish: 'steel', geoms: [
        box(0.54, 0.022, 0.84, 0, 0.195, 0.01),
        box(0.46, 0.2, 0.018, 0, 0.78, -0.42),
      ] },
      { color: DARK, geoms: [
        rod(0.022, [-0.28, 0.94, -0.42], [0.28, 0.94, -0.42], 12), // gummihåndtak
        box(0.58, 0.04, 0.03, 0, 0.19, 0.45), // støtfanger foran
        ...[-1, 1].flatMap((x) => [-1, 1].map((z) => cylinder(0.06, 0.036, 0, 0, 0, 12).rotateZ(Math.PI / 2).translate(x * 0.25, 0.06, z * 0.37))),
      ] },
    ]),
    ...parts([{ color: '#ffffff', map: sign, geoms: [new THREE.PlaneGeometry(0.44, 0.18).translate(0, 0.78, -0.409), new THREE.PlaneGeometry(0.44, 0.18).rotateY(Math.PI).translate(0, 0.78, -0.431)] }]),
  ];
}
