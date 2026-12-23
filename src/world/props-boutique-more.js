// Butikkinnredningen for leketøy, herreklær, varehus og kafé i kjøpesenteret (core/object-catalog-shops.js). Plakatene og
// vindusutstillingene for alle butikktypene: props-boutique-window.js. Forsiden mot +z og bunnen i y = 0.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { plane, rod, seeded } from './props-seam-kit.js';
import { canvasTexture } from './props-story.js';
import { paintbox, pickOf, cabinet, backlight, sphere, cone } from './props-boutique.js';

const TOY = ['#de6f65', '#f3cb70', '#76a8d4', '#86bd86', '#ebaa74', '#ab8bc6'];

/** En sittende bamse, s = høyden i meter. */
export function teddy(p, x, y, z, s, fur = '#a9713f') {
  const at = (r, dx, dy, dz, sy = 1) => sphere(r * s, x + dx * s, y + dy * s, z + dz * s, sy, 10);
  p.add(fur, at(0.26, 0, 0.3, 0, 1.1), at(0.21, 0, 0.75, 0.02), at(0.08, -0.16, 0.92, 0), at(0.08, 0.16, 0.92, 0),
    at(0.1, -0.2, 0.1, 0.22), at(0.1, 0.2, 0.1, 0.22), at(0.09, -0.27, 0.42, 0.1), at(0.09, 0.27, 0.42, 0.1));
  p.add('#e2c094', at(0.1, 0, 0.69, 0.17, 0.8), at(0.16, 0, 0.3, 0.14));
  p.add('#1d1613', at(0.03, 0, 0.72, 0.26), at(0.024, -0.08, 0.81, 0.19), at(0.024, 0.08, 0.81, 0.19));
}

/** Leketøyhyllene: tolv rom i lyse farger med bamser, baller, klosser, roboter og esker. */
export function toywall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(17 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.1, 0.45];
  const ys = cabinet(p, { W, H, D, body: '#8db5da', trim: '#f0b93a', shelf: '#f7f2e4', ys: [0.4, 0.9, 1.4] });
  for (const x of [-0.435, 0, 0.435]) p.add('#f7f2e4', box(0.024, 1.5, D - 0.09, x, 1.13, -0.01));
  ys.forEach((y, row) => [-0.65, -0.217, 0.217, 0.65].forEach((x, col) => {
    const kind = (row * 4 + col + v) % 6;
    if (kind === 0) teddy(p, x, y, 0, 0.38, pickOf(rand, ['#a9713f', '#d9b48a', '#6d4a34']));
    else if (kind === 1) { // esker i bunker
      for (let k = 0; k < 4; k++) {
        const h = 0.07 + rand() * 0.03;
        p.add(pickOf(rand, TOY), box(0.26 + rand() * 0.08, h, 0.24, x, y + 0.05 + k * 0.1, 0, (rand() - 0.5) * 0.2));
      }
    } else if (kind === 2) { // baller
      for (let k = 0; k < 3; k++) p.add(TOY[(k + col) % 6], sphere(0.085, x - 0.1 + k * 0.1, y + 0.085 + (k === 1 ? 0.13 : 0), k === 1 ? 0 : 0.03, 1, 12));
    } else if (kind === 3) { // robot
      p.add('#aeb6ba', box(0.18, 0.17, 0.12, x, y + 0.2, 0), box(0.13, 0.1, 0.11, x, y + 0.345, 0), box(0.045, 0.16, 0.06, x - 0.125, y + 0.2, 0), box(0.045, 0.16, 0.06, x + 0.125, y + 0.2, 0));
      p.add('#d8483f', box(0.06, 0.12, 0.09, x - 0.05, y + 0.06, 0), box(0.06, 0.12, 0.09, x + 0.05, y + 0.06, 0), sphere(0.02, x, y + 0.43, 0, 1, 8));
      p.add('#f0b93a', box(0.08, 0.05, 0.01, x, y + 0.22, 0.064), sphere(0.018, x - 0.032, y + 0.355, 0.056, 1, 8), sphere(0.018, x + 0.032, y + 0.355, 0.056, 1, 8));
    } else if (kind === 4) { // klossetårn
      for (let k = 0; k < 7; k++) p.add(TOY[(k + row) % 6], box(0.095, 0.095, 0.095, x + [-0.11, 0, 0.11, -0.055, 0.055, 0, 0][k], y + 0.048 + [0, 0, 0, 0.096, 0.096, 0.192, 0.288][k], 0.02, (rand() - 0.5) * 0.3));
    } else { // stabelringer
      for (let k = 0; k < 5; k++) p.add(TOY[k], new THREE.TorusGeometry(0.1 - k * 0.014, 0.028, 8, 18).rotateX(Math.PI / 2).translate(x, y + 0.03 + k * 0.052, 0));
      p.add('#f7f2e4', cylinder(0.014, 0.3, x, y + 0.15, 0, 8));
      p.add('#d8483f', sphere(0.034, x, y + 0.32, 0, 1, 10));
    }
  }));
  // Bokstavklosser oppå (under toppkanten), og bakveggen med lys.
  return p.parts(backlight(W, H, D, '#c4b27c'));
}

/** Togbordet: et lavt bord med gress, skinner i en ring, et lite tog og hus. */
export function toytable() {
  const p = paintbox();
  p.add('#d8483f', ...[-1, 1].flatMap((a) => [-1, 1].map((b) => cylinder(0.04, 0.5, a * 0.66, 0.25, b * 0.42, 12))));
  p.add('#f7f2e4', box(1.5, 0.1, 1, 0, 0.53, 0));
  p.add('#6fb25c', box(1.42, 0.014, 0.92, 0, 0.587, 0));
  const track = (rx, rz) => {
    const n = 40;
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n, t = Math.atan2(rz * Math.cos(a), -rx * Math.sin(a));
      p.add('#a9764a', box(0.022, 0.01, 0.12, Math.cos(a) * rx, 0.599, Math.sin(a) * rz, -t));
    }
    for (const o of [-0.03, 0.03]) for (let k = 0; k < n; k++) {
      const pt = (q) => [Math.cos((q * Math.PI * 2) / n) * (rx + o), 0.609, Math.sin((q * Math.PI * 2) / n) * (rz + o)];
      p.add('#6b6f73', rod(0.006, pt(k), pt(k + 1), 4));
    }
  };
  track(0.58, 0.34);
  // Toget på langsiden foran: lokomotivet og to vogner.
  const car = (x, color, h) => {
    p.add(color, box(0.15, h, 0.08, x, 0.64 + h / 2, 0.34));
    p.add('#1f2022', ...[-0.045, 0.045].flatMap((dx) => [-1, 1].map((s) => new THREE.CylinderGeometry(0.02, 0.02, 0.012, 10).rotateX(Math.PI / 2).translate(x + dx, 0.632, 0.34 + s * 0.04))));
  };
  car(0.12, '#d8483f', 0.05);
  p.add('#d8483f', box(0.06, 0.09, 0.08, 0.075, 0.735, 0.34));
  p.add('#1f2022', cylinder(0.014, 0.06, 0.17, 0.72, 0.34, 8));
  car(-0.06, '#3f86c6', 0.06);
  car(-0.24, '#f0b93a', 0.06);
  for (const [x, z, c] of [[-0.2, -0.05, '#f7f2e4'], [0.05, 0.05, '#f0b93a'], [0.26, -0.08, '#8fc1e2']]) {
    p.add(c, box(0.14, 0.1, 0.12, x, 0.644, z));
    p.add('#b5473d', new THREE.CylinderGeometry(0.001, 0.105, 0.08, 4).rotateY(Math.PI / 4).translate(x, 0.734, z));
  }
  for (const [x, z] of [[-0.36, 0.08], [0.4, 0.05], [0.14, -0.14], [-0.6, -0.38], [0.62, 0.38], [0.62, -0.38]]) {
    p.add('#3f7f3b', cone(0.05, 0.002, 0.13, x, 0.685, z, 9));
    p.add('#6d4a34', cylinder(0.01, 0.03, x, 0.605, z, 6));
  }
  return p.parts();
}

const CLOTH = ['#4d566c', '#6f6862', '#94806a', '#62755f', '#3f434b', '#99948d', '#7d5560'];

/** En jakke på henger, sett fra siden slik den henger i rekken (tynn i x). */
function hung(p, rand, x, y, long) {
  const color = pickOf(rand, CLOTH), h = long ? 1.0 : 0.78, g = new THREE.CylinderGeometry(0.17, 0.21, h, 4, 1).rotateY(Math.PI / 4).scale(0.2, 1, 1.25);
  p.add(color, g.translate(x, y - 0.1 - h / 2, 0.02));
  p.add(pickOf(rand, ['#f2ede2', '#9fb3c4', color]), box(0.022, 0.05, 0.13, x, y - 0.085, 0.02));
  p.add('#b98a4e', rod(0.006, [x, y, 0.02], [x, y - 0.07, 0.02], 5));
}

/** Klesstativet mot veggen: mørk eik med messingstang full av jakker, brettede skjorter over og sko under. */
export function suitrail(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(23 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.25, 0.62];
  p.add('#7a5437', box(W, H, 0.04, 0, H / 2, -D / 2 + 0.02), box(0.05, H, D, -W / 2 + 0.025, H / 2, 0), box(0.05, H, D, W / 2 - 0.025, H / 2, 0),
    box(W, 0.06, D, 0, H - 0.03, 0), box(W - 0.1, 0.12, D - 0.03, 0, 0.06, -0.01), box(W - 0.1, 0.03, D - 0.05, 0, 1.84, -0.01));
  p.add('#c9a05a', new THREE.CylinderGeometry(0.014, 0.014, W - 0.1, 10).rotateZ(Math.PI / 2).translate(0, 1.7, 0.02));
  for (let x = -0.8, k = 0; x < 0.82; x += 0.072 + rand() * 0.03, k++) if (rand() > 0.08) hung(p, rand, x, 1.7, v % 2 === 1 && k > 10);
  for (let x = -0.74; x < 0.8; x += 0.3) {
    const n = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) p.add(pickOf(rand, ['#f2ede2', '#c9d6e2', '#e6cfd0', '#8ea3b8', '#d8cba8']), box(0.24, 0.035, 0.32, x, 1.873 + k * 0.038, 0));
  }
  for (let x = -0.72; x < 0.8; x += 0.24) for (const s of [-0.045, 0.045]) {
    const color = rand() > 0.5 ? '#3a2015' : '#17181a';
    p.add(color, box(0.07, 0.035, 0.25, x + s, 0.138, 0.08), sphere(0.042, x + s, 0.165, 0.02, 0.8, 8));
  }
  return p.parts({ color: '#ffd9a0', unlit: true, geoms: [box(W - 0.2, 0.012, 0.03, 0, 1.822, 0.2)] });
}

/** Overkroppsfiguren på stang: v 0–2 med jakke, skjorte og slips, v 3–5 med kjole. Hodet er en glatt, blank form uten ansikt. */
export function mannequin(key) {
  const v = +key.split(':')[1] || 0, p = paintbox();
  const skin = '#e9dfd0', oval = (r0, r1, h, y, sz = 0.62) => cone(r0, r1, h, 0, 0, 0, 20).scale(1, 1, sz).translate(0, y, 0);
  p.add(skin, sphere(0.09, 0, 1.61, 0, 1.25, 16), cylinder(0.042, 0.1, 0, 1.47, 0, 12));
  p.add('#2b2622', cylinder(0.19, 0.025, 0, 0.0125, 0, 28));
  p.add('#c9a05a', cylinder(0.014, 0.8, 0, 0.42, 0, 10));
  if (v % 6 < 3) {
    const cloth = ['#4d566c', '#94806a', '#62755f'][v % 3];
    p.add(cloth, oval(0.2, 0.235, 0.5, 1.17), sphere(0.235, 0, 1.4, 0, 0.32, 18).scale(1, 1, 0.62), oval(0.23, 0.2, 0.18, 0.84));
    for (const s of [-1, 1]) p.add(cloth, rod(0.056, [s * 0.225, 1.38, 0], [s * 0.245, 0.88, 0.03], 12), sphere(0.058, s * 0.223, 1.38, 0, 1, 10));
    p.add('#f2ede2', box(0.1, 0.24, 0.02, 0, 1.33, 0.142));
    p.add(['#8f2f3a', '#2f4f78', '#b98a3e'][v % 3], box(0.035, 0.23, 0.02, 0, 1.31, 0.15));
    p.add('#1d1b1a', sphere(0.011, 0, 1.13, 0.143, 1, 6), sphere(0.011, 0, 1.04, 0.138, 1, 6));
  } else {
    const cloth = ['#c2687a', '#5f9296', '#e3c884'][v % 3];
    p.add(cloth, oval(0.135, 0.19, 0.36, 1.23), oval(0.3, 0.135, 0.62, 0.74, 0.7), sphere(0.19, 0, 1.4, 0, 0.18, 18).scale(1, 1, 0.62));
    p.add('#c9a05a', oval(0.14, 0.14, 0.035, 1.05));
    for (const s of [-1, 1]) p.add(skin, rod(0.034, [s * 0.18, 1.39, 0], [s * 0.21, 0.95, 0.05], 10));
  }
  return p.parts();
}

/** Veskemonteren i varehuset: smale rom i krem og messing med håndvesker og hatter. */
export function handbagwall(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(41 + v), p = paintbox();
  const [W, H, D] = [1.84, 2.25, 0.4];
  const ys = cabinet(p, { W, H, D, body: '#e6dcc6', trim: '#b08d4e', shelf: '#f7f0de', ys: [0.42, 0.86, 1.3, 1.7] });
  const leather = ['#a5664f', '#45494c', '#cfa46c', '#b35c66', '#e6d8bb', '#5f9296'];
  ys.forEach((y, row) => [-0.66, -0.22, 0.22, 0.66].forEach((x, col) => {
    if (rand() < 0.1) return;
    const color = leather[(row * 3 + col + v) % leather.length];
    if ((row + col + v) % 4 === 3) { // hatt med bånd
      p.add(color, cylinder(0.15, 0.012, x, y + 0.01, 0.01, 24), cone(0.09, 0.075, 0.1, x, y + 0.065, 0.01, 20));
      p.add('#c9a05a', cylinder(0.0925, 0.022, x, y + 0.028, 0.01, 20));
      return;
    }
    const w = 0.24 + rand() * 0.06, h = 0.15 + rand() * 0.04;
    p.add(color, cone(w * 0.7, w * 0.58, h, 0, 0, 0, 4).rotateY(Math.PI / 4).scale(1, 1, 0.42).translate(x, y + h / 2, 0.01));
    p.add(color, new THREE.TorusGeometry(0.06, 0.009, 6, 14, Math.PI).translate(x, y + h, 0.01));
    p.add('#c9a05a', box(0.035, 0.022, 0.012, x, y + h * 0.66, w * 0.24));
  }));
  return p.parts(backlight(W, H, D, '#c2ad88'));
}

/** Kakedisken i kafeen: krem og burgunder, tre hyller med kaker under skrått glass. */
export function cakecase(key) {
  const v = +key.split(':')[1] || 0, rand = seeded(61 + v), p = paintbox();
  p.add('#a5707a', box(1.7, 0.6, 0.66, 0, 0.36, 0));
  p.add('#2b2622', box(1.62, 0.06, 0.6, 0, 0.03, 0));
  p.add('#f3e8d2', box(1.7, 0.03, 0.72, 0, 0.675, 0), box(1.7, 0.03, 0.4, 0, 1.285, -0.14), box(1.7, 0.62, 0.03, 0, 0.98, -0.33));
  p.add('#c9a05a', box(1.7, 0.02, 0.012, 0, 0.62, 0.336), box(0.02, 0.6, 0.02, -0.84, 0.98, 0.05), box(0.02, 0.6, 0.02, 0.84, 0.98, 0.05));
  p.add('#dfe5e4', box(1.62, 0.012, 0.4, 0, 0.98, -0.1));
  const cake = (x, y, z) => {
    const kind = Math.floor(rand() * 4), icing = pickOf(rand, ['#f7e7d3', '#5b3423', '#eba5b4', '#f5d36c']);
    if (kind < 2) { // rund kake på fat, kanskje med bær
      p.add('#fdfaf4', cylinder(0.125, 0.012, x, y + 0.006, z, 22));
      p.add('#d9a868', cylinder(0.1, 0.06, x, y + 0.042, z, 20));
      p.add(icing, cylinder(0.104, 0.025, x, y + 0.083, z, 20));
      for (let k = 0; k < 6; k++) p.add('#c23a48', sphere(0.014, x + Math.cos(k * 1.047) * 0.075, y + 0.105, z + Math.sin(k * 1.047) * 0.075, 1, 7));
    } else for (let k = 0; k < 4; k++) { // muffins
      const [cx, cz] = [x - 0.055 + (k % 2) * 0.11, z - 0.05 + Math.floor(k / 2) * 0.1];
      p.add('#b67c46', cone(0.03, 0.042, 0.05, cx, y + 0.025, cz, 10));
      p.add(icing, sphere(0.044, cx, y + 0.055, cz, 0.75, 9));
    }
  };
  for (const [y, z] of [[0.69, 0.02], [0.986, -0.1]]) for (let x = -0.66; x < 0.7; x += 0.33) if (rand() > 0.12) cake(x, y, z);
  // Glasset: skrå front og sidene.
  const front = plane(1.66, 0.66, 0, 0, 0).rotateX(-0.42).translate(0, 0.985, 0.2);
  return [...p.parts({ color: '#ffe6bd', unlit: true, geoms: [box(1.6, 0.01, 0.03, 0, 1.264, 0.02)] }), ...parts([{ color: '#dfeeee', glass: 0.16, geoms: [front] }])];
}

/** Varebordet (v 0 varehus: gaveesker og skjerf, 1 herreklær: skjorter, belter og sko, 2 leketøy: esker, baller og klosser). */
export function goodstable(key) {
  const v = (+key.split(':')[1] || 0) % 3, rand = seeded(83 + v), p = paintbox();
  const wood = ['#e6dcc6', '#7a5437', '#f7f2e4'][v], edge = ['#b08d4e', '#c9a05a', '#de6f65'][v];
  p.add(wood, box(1.3, 0.05, 0.9, 0, 0.725, 0), box(1.1, 0.04, 0.7, 0, 0.24, 0), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => box(0.06, 0.7, 0.06, a * 0.58, 0.35, b * 0.38))));
  p.add(edge, box(1.302, 0.016, 0.902, 0, 0.7, 0));
  const fold = v === 0 ? ['#c2687a', '#e3c884', '#7fa6a3', '#efe6d2', '#a28bb5'] : ['#f2ede2', '#c9d6e2', '#e6cfd0', '#8ea3b8', '#d8cba8'];
  const pile = (x, y, z, w, d, n, h) => { for (let k = 0; k < n; k++) p.add(pickOf(rand, fold), box(w, h * 0.92, d, x, y + h * (k + 0.5), z, (rand() - 0.5) * 0.06)); };
  const boxes = (x, y, z, n, colors) => {
    let top = y;
    for (let k = 0; k < n; k++) {
      const [w, h] = [0.24 - k * 0.045, 0.08 + rand() * 0.03];
      p.add(pickOf(rand, colors), box(w, h, w * 0.85, x, top + h / 2, z, (rand() - 0.5) * 0.3));
      p.add(edge, box(0.02, h + 0.004, w * 0.86, x, top + h / 2, z));
      top += h;
    }
  };
  for (const [y, x1, step] of [[0.26, 0.42, 0.28], [0.75, 0.5, 0.25]]) for (let x = -x1; x <= x1 + 0.01; x += step) for (const z of [-0.2, 0.2]) {
    const kind = Math.floor(rand() * 3);
    if (v === 2) {
      if (kind === 0) boxes(x, y, z, 2, TOY);
      else if (kind === 1) p.add(pickOf(rand, TOY), sphere(0.095, x, y + 0.095, z, 1, 12));
      else for (let k = 0; k < 4; k++) p.add(TOY[(k + Math.round(x * 9) + 9) % 6], box(0.08, 0.08, 0.08, x + [-0.045, 0.045, 0, 0][k], y + [0.04, 0.04, 0.12, 0.2][k], z, rand() * 0.4));
    } else if (kind === 0 && v === 0) boxes(x, y, z, 2, ['#f2cdd5', '#efe6d2', '#7fa6a3']);
    else if (kind === 0) for (const s of [-0.05, 0.05]) p.add('#5b3a28', box(0.075, 0.035, 0.25, x + s, y + 0.018, z), sphere(0.045, x + s, y + 0.045, z - 0.06, 0.8, 8));
    else pile(x, y, z, 0.21, 0.29, 2 + Math.floor(rand() * 4), 0.036);
  }
  return p.parts();
}

/** Menytavla i kafeen: svart tavle i treramme med priser i kritt. */
export function menuboard() {
  const map = canvasTexture(1.5, 0.7, (g, W, H) => {
    g.fillStyle = '#23282a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#f3e8d2';
    g.textAlign = 'center';
    g.font = `italic ${Math.round(H * 0.15)}px Georgia, serif`;
    g.fillText('Today', W / 2, H * 0.19);
    g.font = `${Math.round(H * 0.085)}px Georgia, serif`;
    [['Coffee', '1.20'], ['Hot chocolate', '1.60'], ['Lemon tart', '2.10'], ['Cherry cake', '2.40'], ['Iced tea', '1.40'], ['Cream soda', '1.30'], ['Cheese toast', '1.90'], ['Yesterday\'s soup', '0.90']].forEach(([a, b], k) => {
      const x = W * (0.06 + 0.48 * Math.floor(k / 4)), y = H * (0.38 + (k % 4) * 0.155);
      g.textAlign = 'left';
      g.fillText(a, x, y);
      g.textAlign = 'right';
      g.fillText(b, x + W * 0.4, y);
    });
  });
  return parts([{ color: '#6d4a34', geoms: [box(1.6, 0.8, 0.04, 0, 0.4, 0)] }, { color: '#ffffff', map, geoms: [plane(1.5, 0.7, 0, 0.4, 0.022)] }]);
}
