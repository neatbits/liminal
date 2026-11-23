// Tingene brevene i Noclip snakker om (gen/story.js, core/object-catalog-story.js), forsiden mot +z og bunnen i y = 0: krittet
// på veggene (tegnet på et lerret: Surveyorens merker, Ellis' egne), ferskenboksen, teppet, bjella, skuffen fra kjøkkenet,
// barnetegningen, kvitteringen, de hundre brevene i rader og den høye som sitter. Veggting har baksiden mot veggen (z = 0).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { CHALK } from '../gen/story.js';

const PX = 420; // piksler per meter på lerretene
export const HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", "Chalkboard", cursive'; // håndskrift, uten nettfonter

/** Et lerret w × h meter med tegningen draw(g, bredde, høyde) som tekstur. */
export function canvasTexture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * PX);
  canvas.height = Math.round(h * PX);
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * En flat del med tekstur (gjennomsiktig der lerretet er tomt). decal: tegnes foran flaten den ligger på (world/objects.js) –
 * gjenstander settes med bunnen på gulvet, så krittet på gulvet lå i samme plan som det og flimret.
 */
export function decal(geometry, map, alphaTest = 0.35) {
  return { geometry, map, arm: null, color: new THREE.Color(1, 1, 1), alphaTest, side: THREE.FrontSide, unlit: false, overhang: false, decal: true };
}

/** Kritt: hver strek tegnes noen ganger med litt forskyvning, og så hakkes det hull i den, som kritt på en ru vegg. */
function chalkDrawing(spec) {
  return (g, W, H) => {
    const rgb = spec.red ? '196,58,48' : spec.pen ? '38,52,112' : '236,234,224';
    const alpha = spec.faint ? 0.55 : spec.pen ? 0.9 : 0.95;
    let seed = spec.lines.join('').length * 97 + 13;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const lines = spec.lines;
    const longest = Math.max(1, ...lines.map((l) => l.length));
    const px = Math.min(H / Math.max(1.3, lines.length * 1.3 + 0.2), (W * 0.92) / (longest * 0.55));
    g.font = `${spec.pen ? '' : 'bold '}${Math.round(px)}px ${HAND}`;
    g.textBaseline = 'middle';
    const at = (k) => [W * 0.05, px * (0.75 + k * 1.3)];
    // En svak mørk kant under strekene, så krittet løfter seg fra lyse vegger (hvitt på gult tapet).
    g.fillStyle = 'rgba(0,0,0,0.32)';
    lines.forEach((line, k) => g.fillText(line, at(k)[0] + px * 0.04, at(k)[1] + px * 0.05, W * 0.92));
    for (let pass = 0; pass < (spec.pen ? 1 : 3); pass++) {
      g.fillStyle = `rgba(${rgb},${alpha * (pass ? 0.5 : 1)})`;
      lines.forEach((line, k) => g.fillText(line, at(k)[0] + (rand() - 0.5) * 3, at(k)[1] + (rand() - 0.5) * 3, W * 0.92));
    }
    if (spec.square) {
      const s = spec.small ? H * 0.5 : H * 0.42;
      const [x, y] = spec.small ? [W * 0.3, H * 0.25] : [W * 0.62, H * 0.12];
      g.strokeStyle = `rgba(${rgb},${alpha})`;
      g.lineWidth = Math.max(3, s * 0.06);
      g.strokeRect(x, y, s, s);
      if (!spec.small) { g.beginPath(); g.moveTo(x - s * 0.15, y + s * 1.1); g.lineTo(x + s * 1.15, y - s * 0.1); g.stroke(); } // strek over
    }
    if (spec.pen) return;
    g.globalCompositeOperation = 'destination-out'; // ruheten i veggen
    for (let i = 0; i < W * H * 0.004; i++) g.fillRect(rand() * W, rand() * H, 1 + rand() * 2, 1 + rand() * 2);
  };
}

/** Kritt på veggen (key: chalk:v:small) – v er teksten i CHALK. */
export function chalk(key) {
  const [, v, small] = key.split(':');
  const [w, h] = small === '1' ? [0.5, 0.3] : [1.7, 0.95]; // som i katalogen (core/object-catalog-story.js)
  const geometry = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.004);
  return [decal(geometry, canvasTexture(w, h, chalkDrawing(CHALK[+v] ?? CHALK[0])))];
}

/** Kritt på gulvet (key: chalkfloor:v). */
export function chalkfloor(key) {
  const [w, d] = [1.6, 0.8];
  const geometry = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.003, 0);
  return [decal(geometry, canvasTexture(w, d, chalkDrawing(CHALK[+key.split(':')[1]] ?? CHALK[10])))];
}

/** Ferskenboksen: åpnet og tom, med lokket bøyd opp ved siden av. */
export function peachtin() {
  const [r, h] = [0.042, 0.11];
  const body = new THREE.CylinderGeometry(r, r, h, 20, 1, true).translate(-0.03, h / 2, 0);
  const lid = cylinder(r, 0.002, 0, 0, 0, 20).rotateZ(0.5).translate(0.06, 0.02, 0.01);
  return parts([
    { color: '#e2852c', geoms: [body] }, // etiketten
    { color: '#f0c14a', geoms: [new THREE.CylinderGeometry(r + 0.001, r + 0.001, 0.025, 20, 1, true).translate(-0.03, h * 0.55, 0)] },
    { color: '#a7abad', geoms: [cylinder(r, 0.004, -0.03, 0.002, 0, 20), lid] },
  ]);
}

/** Et sammenbrettet teppe, rutete i brunt. */
export function blanket() {
  const stripes = [-0.15, -0.05, 0.05, 0.15].map((x) => box(0.03, 0.082, 0.39, x, 0.04, 0));
  return parts([{ color: '#6f5141', geoms: [box(0.54, 0.08, 0.38, 0, 0.04, 0)] }, { color: '#a5835f', geoms: stripes }]);
}

/** Bjella fra resepsjonen, på et lite rundt bord. */
export function bellstand() {
  const dome = new THREE.SphereGeometry(0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.775, 0);
  return parts([
    { color: '#4a3a2c', geoms: [cylinder(0.25, 0.03, 0, 0.745, 0, 24), cylinder(0.03, 0.72, 0, 0.37, 0), cylinder(0.18, 0.02, 0, 0.01, 0, 20)] },
    { color: '#2c2c2e', geoms: [cylinder(0.052, 0.015, 0, 0.768, 0, 20)] },
    { color: '#c9a24a', geoms: [dome, cylinder(0.008, 0.02, 0, 0.83, 0, 8)] },
  ]);
}

/** Skuffen fra kjøkkenet, satt inn i veggen. */
export function walldrawer() {
  return parts([
    { color: '#2a2622', geoms: [box(0.54, 0.2, 0.01, 0, 0.1, 0.005)] },
    { color: '#cdb58b', geoms: [box(0.5, 0.16, 0.025, 0, 0.1, 0.022)] },
    { color: '#a0a3a6', geoms: [box(0.12, 0.016, 0.02, 0, 0.12, 0.044)] },
  ]);
}

/** Barnetegningen: en gul boks med en strekfigur inni og en dør tegnet på utsiden – og en voksen hånd under. */
export function drawing() {
  const [w, h] = [0.3, 0.22];
  const map = canvasTexture(w, h, (g, W, H) => {
    g.fillStyle = '#f7f4ec';
    g.fillRect(0, 0, W, H);
    g.lineWidth = 5;
    g.strokeStyle = '#d9b21f';
    g.fillStyle = 'rgba(240, 214, 90, 0.55)';
    g.fillRect(W * 0.18, H * 0.12, W * 0.42, H * 0.5);
    g.strokeRect(W * 0.18, H * 0.12, W * 0.42, H * 0.5);
    g.strokeStyle = '#2b2b2b'; // strekfiguren
    g.lineWidth = 4;
    g.beginPath(); g.arc(W * 0.39, H * 0.25, H * 0.05, 0, Math.PI * 2);
    g.moveTo(W * 0.39, H * 0.3); g.lineTo(W * 0.39, H * 0.46); g.moveTo(W * 0.33, H * 0.36); g.lineTo(W * 0.45, H * 0.36);
    g.moveTo(W * 0.39, H * 0.46); g.lineTo(W * 0.35, H * 0.57); g.moveTo(W * 0.39, H * 0.46); g.lineTo(W * 0.43, H * 0.57);
    g.stroke();
    g.fillStyle = '#9a5b2a'; // døren på utsiden
    g.fillRect(W * 0.66, H * 0.3, W * 0.1, H * 0.32);
    g.fillStyle = '#3c4258';
    g.font = `italic ${Math.round(H * 0.075)}px Georgia, serif`;
    g.fillText('she found the way out.', W * 0.1, H * 0.78, W * 0.85);
    g.fillText('it was on the outside.', W * 0.1, H * 0.9, W * 0.85);
  });
  const tape = [-1, 1].map((sx) => new THREE.BoxGeometry(0.05, 0.018, 0.002).rotateZ(sx * 0.4).translate(sx * (w / 2 - 0.01), h - 0.004, 0.006));
  return [decal(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.004), map, 0), ...parts([{ color: '#d8d6c8', geoms: tape }])];
}

/** Kvitteringen under det siste brevet: blank, litt krøllet. */
export function receipt() {
  const a = box(0.075, 0.002, 0.1, 0, 0.002, -0.045);
  const b = new THREE.BoxGeometry(0.075, 0.002, 0.09).rotateX(-0.12).translate(0, 0.008, 0.05); // enden krøller seg opp
  return parts([{ color: '#f3f1ea', geoms: [a, b] }]);
}

/** Hundre brev i rader på gulvet, brettet: noen gulnet, noen ennå ikke skrevet (sprø og hvite). */
export function letterrows() {
  const [white, yellow] = [[], []];
  for (let row = 0; row < 10; row++) {
    for (let col = 0; col < 10; col++) {
      const g = box(0.11, 0.012, 0.15, -0.9 + col * 0.2, 0.006, -1.35 + row * 0.3, ((row * 7 + col * 3) % 5 - 2) * 0.03);
      ((row * 13 + col * 7) % 10 < 3 ? yellow : white).push(g);
    }
  }
  return parts([{ color: '#f1eee6', geoms: white }, { color: '#dccb9b', geoms: yellow }]);
}

/** Nøkkelen til den låste døren i Noclip (gen/noclip-things.js): messing, en ring og et skaft med tagger, flat på underlaget. */
export function doorkey() {
  const ring = new THREE.TorusGeometry(0.014, 0.004, 6, 14).rotateX(Math.PI / 2).translate(-0.03, 0.004, 0);
  // unlit: messingen glimter litt av seg selv, så den kan finnes i et mørkt rom (den er bare 8 cm).
  return parts([{ color: '#a07c30', unlit: true, geoms: [ring, box(0.05, 0.004, 0.007, 0.0, 0.002, 0), box(0.006, 0.004, 0.012, 0.021, 0.002, 0.008), box(0.006, 0.004, 0.009, 0.011, 0.002, 0.006)] }]);
}

/**
 * Radioen i Noclip (gen/noclip-events.js): en gammel bordradio i tre med høyttalerduk, en skala som lyser svakt (unlit, så den
 * synes i mørket og man finner den etter lyden) og en antenne. Lyden kommer fra audio/placed-sources.js.
 */
export function radio() {
  return parts([
    { color: '#6b4a2e', geoms: [box(0.34, 0.2, 0.12, 0, 0.1, 0)] },
    { color: '#2c2621', geoms: [box(0.15, 0.13, 0.006, -0.07, 0.105, 0.061)] }, // høyttalerduken
    { color: '#e9c77a', unlit: true, geoms: [box(0.11, 0.035, 0.006, 0.085, 0.14, 0.061)] }, // skalaen
    { color: '#1d1a17', geoms: [box(0.026, 0.026, 0.016, 0.06, 0.07, 0.066), box(0.026, 0.026, 0.016, 0.11, 0.07, 0.066), box(0.006, 0.32, 0.006, 0.14, 0.36, -0.04)] },
  ]);
}
