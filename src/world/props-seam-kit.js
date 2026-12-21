// Felles for gjenstandene i overgangene med en scene (world/props-seam-a.js, -b.js, -c.js): flater, rør mellom to punkter, buer,
// og teksturene som går igjen (børstet stål, tekst og tall på skilt).
import * as THREE from 'three';
import { box } from './props-geo.js';
import { canvasTexture } from './props-story.js';

/** En flate (forsiden mot +z) med midtpunkt (x, y, z), dreid ry om loddaksen. */
export function plane(w, h, x, y, z, ry = 0) {
  const g = new THREE.PlaneGeometry(w, h);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}

/** Et rør med radius r fra a til b ([x, y, z]). */
export function rod(r, a, b, seg = 8) {
  const [ax, ay, az] = a;
  const d = new THREE.Vector3(b[0] - ax, b[1] - ay, b[2] - az);
  const g = new THREE.CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate(ax + d.x / 2, ay + d.y / 2, az + d.z / 2);
  return g;
}

/** Biter langs en sirkelbue (radius r om origo, fra vinkel a0 til a1, 0 = +x, mot −z): én boks (bredde × h × tykkelse) per bit. */
export function arc(r, a0, a1, n, h, t, y) {
  const out = [];
  const step = (a1 - a0) / n;
  const chord = 2 * r * Math.sin(Math.abs(step) / 2) + 0.004;
  for (let k = 0; k < n; k++) {
    const a = a0 + step * (k + 0.5);
    out.push(box(chord, h, t, Math.cos(a) * r, y, -Math.sin(a) * r, a + Math.PI / 2));
  }
  return out;
}

const cache = new Map();
const once = (key, make) => (cache.has(key) ? cache.get(key) : cache.set(key, make()).get(key));

/** Børstet stål: tynne loddrette striper i grått (heisen, portalen). */
export const brushed = () => once('brushed', () => canvasTexture(1, 2, (g, W, H) => {
  g.fillStyle = '#b4b8bb';
  g.fillRect(0, 0, W, H);
  let seed = 17;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = 0; x < W; x++) {
    g.fillStyle = `rgba(${rand() > 0.5 ? '255,255,255' : '40,44,48'},${0.04 + rand() * 0.08})`;
    g.fillRect(x, 0, 1, H);
  }
}));

/** Tekst på et skilt: linjer [{ text, size (andel av høyden), y (andel), color, font }] på bakgrunnen bg. */
export function label(key, w, h, bg, lines) {
  return once(`label:${key}`, () => canvasTexture(w, h, (g, W, H) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (const l of lines) {
      g.fillStyle = l.color;
      g.font = `${l.weight ?? 'bold'} ${Math.round(H * l.size)}px ${l.font ?? 'Arial, Helvetica, sans-serif'}`;
      g.fillText(l.text, W * (l.x ?? 0.5), H * l.y);
    }
  }));
}

/** Tallene i et lysende segmentdisplay (heisen, etasjeskiltene på sykehusvis): ravgult på svart, med en pil. */
export function digits(n, arrow = '') {
  const text = n ? String(n) : '–';
  return label(`digits:${text}:${arrow}`, 0.36, 0.16, '#060504', [
    { text, size: 0.78, y: 0.55, color: '#ffae2e', font: '"Courier New", monospace', x: arrow ? 0.62 : 0.5 },
    ...(arrow ? [{ text: arrow, size: 0.5, y: 0.52, color: '#ffae2e', x: 0.24 }] : []),
  ]);
}

/** Tilfeldige tall som er like hver gang (frø). */
export function seeded(seed) {
  let s = seed * 9301 + 49297;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
