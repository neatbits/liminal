// Fossen i badelandet på Noclip 26 (gen/scene-waterpark.js): en klippe av sammenvokste sandsteinsblokker som står på
// bassengbunnen (sink: basen ligger BASE m under vannflaten), med en buet vannflate som faller fra en hylle øverst og skum
// der den treffer vannet. Vannet er to lag med lyse striper (gjennomsiktig mellom stripene), så det ser ut som rennende strenger.
// Forsiden mot +z. Alt er overhang, så klippen står slik den er bygget (world/objects.js center): y = 0 er bassengbunnen.
import * as THREE from 'three';
import { parts } from './props-geo.js';
import { boulder } from './props-waterpark.js';
import { canvasTexture } from './props-story.js';

export const WATERFALL_BASE = 1.2; // m fra bunnen av klippen opp til vannflaten (catalog: sink)
const LIP = 4.55; // høyden på hylla vannet renner over
const WIDTH = 1.3;

/**
 * Vannet som renner: curtain = et tett teppe (søyle for søyle i ulike turkise og hvite toner, med ujevne kanter der lerretet er
 * tomt), ellers glisne, lyse strenger foran teppet. Hvitere og tettere nederst der vannet skummer.
 */
function streaks(seed, density, curtain) {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return canvasTexture(WIDTH, LIP - WATERFALL_BASE, (g, W, H) => {
    if (curtain) {
      for (let x = 0; x < W; x += 2) {
        const edge = Math.min(x, W - x) / W; // 0 ved kantene
        if (edge < 0.08 && rand() < 0.5) continue; // frynsete kanter
        const l = 150 + rand() * 90;
        g.fillStyle = `rgb(${l - 40},${l},${l - 6})`;
        g.fillRect(x, rand() * H * 0.04, 2, H);
      }
    }
    for (let k = 0; k < density; k++) {
      const x = rand() * W;
      const w = 1 + rand() * 3;
      const top = rand() * H * (curtain ? 0.6 : 0.25);
      const grad = g.createLinearGradient(0, top, 0, H);
      grad.addColorStop(0, `rgba(226,246,244,${0.55 + rand() * 0.4})`);
      grad.addColorStop(1, 'rgba(255,255,255,1)');
      g.fillStyle = grad;
      g.fillRect(x, top, w, H - top);
    }
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fillRect(0, H * 0.9, W, H * 0.1); // skummet der vannet treffer bassenget
  });
}
/** En buet vannflate fra hylla og ned: bøyer ut fra klippen og faller nesten loddrett (z = z0 + bue). */
function sheet(z0, out, width) {
  const h = LIP - WATERFALL_BASE + 0.1;
  const g = new THREE.PlaneGeometry(width, h, 1, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, (p.getY(i) + h / 2) / h)); // 0 nederst, 1 øverst (klemt: sqrt av et lite minus gir NaN)
    p.setXYZ(i, p.getX(i) * (1 + (1 - t) * 0.18), WATERFALL_BASE - 0.05 + t * h, z0 + out * Math.sqrt(1 - t));
  }
  g.computeVertexNormals();
  return g;
}

/** Fossen: klippen, de to vannlagene og skummet ved foten. */
export function waterfall() {
  // Klippen: tre rader med blokker som griper inn i hverandre (bred fot, smalere opp), og hylla øverst der vannet renner over.
  const cliff = [
    boulder(1.25, 1.0, 1.15, 0.8, -1.45, 0.8, -0.3, 2), boulder(1.35, 1.0, 1.15, 0.85, 0, 0.7, -0.45, 4), boulder(1.2, 1.0, 1.15, 0.8, 1.5, 0.8, -0.3, 6),
    boulder(1.05, 1.0, 1.1, 0.8, -1.15, 2.45, -0.45, 5), boulder(1.0, 0.9, 1.15, 0.75, 0, 2.3, -0.75, 7), boulder(1.05, 1.0, 1.15, 0.8, 1.2, 2.55, -0.45, 8),
    boulder(0.9, 1.0, 1.05, 0.8, -0.85, 3.85, -0.55, 11), boulder(0.85, 1.05, 1.05, 0.8, 0.9, 3.95, -0.55, 13),
    boulder(0.75, 1.3, 0.32, 0.95, 0, LIP - 0.2, -0.3, 17), // hylla vannet renner over
  ];
  const ledges = [boulder(0.5, 1.3, 0.6, 1, -1.75, WATERFALL_BASE + 0.15, 0.55, 3), boulder(0.45, 1.2, 0.55, 1, 1.85, WATERFALL_BASE + 0.1, 0.5, 9),
    boulder(0.35, 1.2, 0.7, 1, -1.5, 3.2, 0.25, 19), boulder(0.3, 1.2, 0.7, 1, 1.55, 3.4, 0.25, 23)];
  const foam = [];
  for (let k = 0; k < 7; k++) foam.push(boulder(0.3 + (k % 2) * 0.12, 1.5, 0.14, 1.1, (k - 3) * 0.3, WATERFALL_BASE + 0.01, 1.05 + (k % 3) * 0.14, k));  const out = parts([
    { color: '#9a8470', geoms: cliff, overhang: true },
    { color: '#86735f', geoms: ledges, overhang: true },
    { color: '#d8eeeb', unlit: true, geoms: foam, overhang: true },
    { color: '#ffffff', unlit: true, map: streaks(29, 140, true), geoms: [sheet(0.55, 0.45, WIDTH)], overhang: true },
    { color: '#dff3f1', unlit: true, map: streaks(71, 50, false), geoms: [sheet(0.63, 0.5, WIDTH * 0.85)], overhang: true },
  ]);
  for (const part of out.slice(3)) { // vannlagene: gjennomsiktige der lerretet er tomt
    part.alphaTest = 0.3;
    part.side = THREE.DoubleSide;
  }
  return out;
}
