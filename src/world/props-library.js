// Biblioteket (core/themes-library.js, gen/library.js): plassholdere til modellene kommer. Hyllereolen er tosidig, i tre, med
// tre fag og seks hyller på hver side; bøkene er malt på et lerret (rygger i dempede farger, noen som lener seg, hull her og der)
// som står litt inn fra hyllekantene, og en liten, hvit hylleetikett sitter på hver ende. Forsiden mot +z, bunnen i y = 0.
import * as THREE from 'three';
import { box, parts } from './props-geo.js';

export const STACK = { L: 2.9, H: 2.1, D: 0.62, SHELVES: 6, PLINTH: 0.1, TOP: 0.04, PX: 200 };
const WOOD = '#8a5a32';
const SPINES = ['#6e2a22', '#8a3b2c', '#2f4a3a', '#3d5a44', '#27344f', '#3e4a6b', '#5b4630', '#7a6a4a', '#b8a27a', '#d6c8a8', '#4a2f3a', '#9a7b3c', '#283c3c', '#5f2f2f'];

/** Et lerret w × h meter (STACK.PX per meter) med tegningen draw(g, W, H, rand). */
function canvasMap(w, h, seed, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * STACK.PX);
  canvas.height = Math.round(h * STACK.PX);
  let s = seed * 7919 + 17;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  draw(canvas.getContext('2d'), canvas.width, canvas.height, rand);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Bøkene på én side av reolen: rader mellom hyllene, med mørk bakgrunn der det er hull. */
function books(g, W, H, rand) {
  const row = H / STACK.SHELVES;
  g.fillStyle = '#1c130c';
  g.fillRect(0, 0, W, H);
  for (let r = 0; r < STACK.SHELVES; r++) {
    const base = H - r * row; // underkanten av raden (lerretets y går nedover)
    let x = 2 + rand() * 6;
    while (x < W - 4) {
      if (rand() < 0.05) { x += 10 + rand() * 30; continue; } // et hull
      const bw = Math.max(3, (0.018 + rand() * 0.035) * STACK.PX);
      const bh = row * (0.62 + rand() * 0.3);
      const color = SPINES[Math.floor(rand() * SPINES.length)];
      const lean = rand() < 0.04 ? (rand() < 0.5 ? -1 : 1) * 0.25 : 0;
      g.save();
      g.translate(x + bw / 2, base - 2);
      g.rotate(lean);
      g.fillStyle = color;
      g.fillRect(-bw / 2, -bh, bw, bh);
      g.fillStyle = 'rgba(0,0,0,0.25)'; // skygge på den ene kanten
      g.fillRect(bw / 2 - Math.max(1, bw * 0.18), -bh, Math.max(1, bw * 0.18), bh);
      g.fillStyle = 'rgba(232,214,160,0.55)'; // tittelfelt og bånd
      if (bw > 5) g.fillRect(-bw / 2 + 1, -bh * 0.78, bw - 2, Math.max(2, bh * 0.08));
      if (rand() < 0.5) g.fillRect(-bw / 2, -bh * 0.12, bw, 1.5);
      g.restore();
      x += bw + (rand() < 0.15 ? 1 + rand() * 3 : 0.5);
    }
  }
}

/** Hylleetiketten på enden: et hvitt kort med signaturene for reolen. */
function label(g, W, H, rand) {
  g.fillStyle = '#efe9dc';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#8b8478';
  g.lineWidth = 2;
  g.strokeRect(1, 1, W - 2, H - 2);
  g.fillStyle = '#2b2b2b';
  g.font = `bold ${Math.round(H * 0.28)}px "Courier New", monospace`;
  const call = (n) => `${String.fromCharCode(65 + Math.floor(rand() * 20))}${String.fromCharCode(65 + Math.floor(rand() * 26))} ${n}`;
  const a = 100 + Math.floor(rand() * 800);
  g.fillText(call(a), W * 0.1, H * 0.42, W * 0.8);
  g.fillText(`– ${call(a + 1 + Math.floor(rand() * 90))}`, W * 0.1, H * 0.8, W * 0.8);
}

/**
 * En åpen bok på gulvet (bokgangen, gen/book-stacks.js: nivåets ting på nivå 50): et lærbind og to sideblokker som bøyer seg litt
 * opp fra midten. Sidene er tomme (brev 50: «I keep finding blank sheets»), bare med en skygge inn mot ryggen.
 */
export function openbook() {
  const map = canvasMap(0.4, 0.28, 50, (g, W, H) => {
    g.fillStyle = '#e9e1cc';
    g.fillRect(0, 0, W, H);
    const gutter = g.createLinearGradient(W / 2 - W * 0.12, 0, W / 2 + W * 0.12, 0);
    gutter.addColorStop(0, 'rgba(90,70,40,0)');
    gutter.addColorStop(0.5, 'rgba(90,70,40,0.45)');
    gutter.addColorStop(1, 'rgba(90,70,40,0)');
    g.fillStyle = gutter;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,100,70,0.25)';
    g.strokeRect(2, 2, W - 4, H - 4);
  });
  const page = (s) => {
    const g = new THREE.PlaneGeometry(0.2, 0.28).rotateX(-Math.PI / 2).rotateZ(-s * 0.12).translate(s * 0.1, 0.034, 0);
    const uv = g.attributes.uv; // venstre og høyre halvdel av lerretet
    for (let i = 0; i < uv.count; i++) uv.setX(i, (s < 0 ? 0 : 0.5) + uv.getX(i) * 0.5);
    return { geometry: g, map, arm: null, color: new THREE.Color(1, 1, 1), alphaTest: 0, side: THREE.FrontSide, unlit: false, overhang: false };
  };
  return [
    ...parts([
      { color: '#4a1f1a', geoms: [box(0.42, 0.012, 0.3, 0, 0.006, 0)] }, // bindet
      { color: '#ddd3ba', geoms: [box(0.19, 0.02, 0.27, -0.1, 0.022, 0, 0), box(0.19, 0.02, 0.27, 0.1, 0.022, 0, 0)] }, // sideblokkene
    ]),
    page(-1),
    page(1),
  ];
}

/** Den tosidige reolen (key librarystack:v, v = bøkenes oppstilling). */
export function librarystack(key) {
  const v = Number(key.split(':')[1] ?? 0);
  const { L, H, D, SHELVES, PLINTH, TOP } = STACK;
  const inner = H - PLINTH - TOP;
  const carcass = [
    box(0.04, H, D, -L / 2 + 0.02, H / 2, 0), box(0.04, H, D, L / 2 - 0.02, H / 2, 0), // endene
    box(L, TOP, D, 0, H - TOP / 2, 0), box(L - 0.02, PLINTH, D - 0.04, 0, PLINTH / 2, 0), // toppen og sokkelen
    box(L - 0.08, inner, 0.02, 0, PLINTH + inner / 2, 0), // ryggen i midten
    ...[-L / 6, L / 6].map((x) => box(0.025, inner, D - 0.02, x, PLINTH + inner / 2, 0)), // fagene
    ...Array.from({ length: SHELVES - 1 }, (_, k) => box(L - 0.08, 0.022, D - 0.02, 0, PLINTH + ((k + 1) * inner) / SHELVES, 0)),
  ];
  const side = (sign) => {
    const map = canvasMap(L - 0.08, inner, v * 2 + (sign > 0 ? 1 : 0), books);
    const g = new THREE.PlaneGeometry(L - 0.08, inner);
    if (sign < 0) g.rotateY(Math.PI);
    g.translate(0, PLINTH + inner / 2, sign * (D / 2 - 0.07)); // bøkene står litt inn fra hyllekanten
    return { geometry: g, map, arm: null, color: new THREE.Color(1, 1, 1), alphaTest: 0, side: THREE.FrontSide, unlit: false, overhang: false };
  };
  const tag = (sign) => {
    const map = canvasMap(0.16, 0.07, v * 5 + (sign > 0 ? 3 : 4), label);
    const g = new THREE.PlaneGeometry(0.16, 0.07).rotateY((sign * Math.PI) / 2).translate(sign * (L / 2 + 0.002), 1.45, 0);
    return { geometry: g, map, arm: null, color: new THREE.Color(1, 1, 1), alphaTest: 0, side: THREE.FrontSide, unlit: false, overhang: false };
  };
  return [...parts([{ color: WOOD, geoms: carcass }]), side(1), side(-1), tag(1), tag(-1)];
}
