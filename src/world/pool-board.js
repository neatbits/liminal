// Tavla i Pool Day (view3d/pool-keep.js): en bokstavtavle i filt på østveggen over benken, med nedtellingen til neste and, tellerne som
// bare vokser (ender ned sklien, egne turer, soloppganger, timer i hallen), samlingen av ender, øyeblikkene man har funnet og et hint
// om ett man ikke har.
// Tegnet på et lerret; lyset er det samme som der tavla henger (taklyset kan slås av), satt fra lysfeltet.
import * as THREE from 'three';

/** Hvor den henger (ruten på østveggen, over benken, mellom vegglampene), hvor stor den er (m) og lerretet (px). */
export const BOARD = Object.freeze({ X: 35, Z: 20.5, Y: 1.95, W: 2.1, H: 1.3, PX: [1024, 634], FRAME: 0.05 });

const FONT = '"Segoe UI", Arial, sans-serif';
const group3 = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Linjene på tavla fra boardRows (core/pool-keep.js) og hintet. */
export function boardLines(rows, hint) {
  const hours = rows.hours < 10 ? rows.hours.toFixed(1) : group3(rows.hours);
  const s = Math.ceil(rows.next ?? 0);
  return [
    ['NEXT DUCK', rows.next === null ? 'ALL HERE' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`],
    ['DUCKS DOWN THE SLIDE', group3(rows.slid)],
    ['YOUR RIDES', group3(rows.rides)],
    ['SUNRISES', group3(rows.dawns)],
    ['HOURS HERE', hours],
    ['DUCKS COLLECTED', `${rows.ducks[0]} / ${rows.ducks[1]}`],
    ['HIDDEN DUCKS FOUND', `${rows.hidden[0]} / ${rows.hidden[1]}`],
    ['DUCKS FERRIED BY BOAT', group3(rows.ferried)],
    ['MOMENTS FOUND', `${rows.moments[0]} / ${rows.moments[1]}`],
    hint ? ['', hint] : null,
  ].filter(Boolean);
}

function paint(canvas, lines) {
  const g = canvas.getContext('2d');
  const [w, h] = [canvas.width, canvas.height];
  g.fillStyle = '#1d2622'; // filten
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; // sporene bokstavene står i
  g.lineWidth = 2;
  for (let y = 8; y < h; y += 14) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.fillStyle = '#ecebe4';
  g.textBaseline = 'middle';
  g.font = `bold 34px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('P O O L   D A Y', w / 2, 52);
  const row = 50;
  lines.forEach(([label, value], k) => {
    const y = 112 + k * row;
    if (!label) { // hintet, nederst og mindre
      g.font = `italic 32px ${FONT}`;
      g.fillStyle = '#b9c2bb';
      g.textAlign = 'center';
      g.fillText(value, w / 2, y + 10, w - 80);
      return;
    }
    g.font = `bold 36px ${FONT}`;
    g.fillStyle = '#ecebe4';
    g.textAlign = 'left';
    g.fillText(label, 60, y, 620);
    g.textAlign = 'right';
    g.fillText(value, w - 60, y, 300);
  });
}

/** Tavla: { group, draw(lines) (bare når noe er endret), setLight([r, g, b]), dispose() }. */
export function createPoolBoard() {
  const { X, Z, Y, W, H, PX, FRAME } = BOARD;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = PX;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const face = new THREE.MeshBasicMaterial({ map });
  const wood = new THREE.MeshBasicMaterial({ color: '#4a3020' });
  const group = new THREE.Group();
  group.name = 'poolBoard';
  const board = new THREE.Mesh(new THREE.PlaneGeometry(W, H), face);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 2 * FRAME, H + 2 * FRAME, 0.04), wood);
  frame.position.z = -0.021;
  group.add(frame, board);
  group.position.set(X - 0.045, Y, Z);
  group.rotation.y = -Math.PI / 2; // forsiden mot vest, inn i hallen
  let drawn = '';
  const base = new THREE.Color('#4a3020');
  return {
    group,
    draw(lines) {
      const key = JSON.stringify(lines);
      if (key === drawn) return;
      drawn = key;
      paint(canvas, lines);
      map.needsUpdate = true;
    },
    setLight([r, g, b]) {
      face.color.setRGB(Math.min(1.2, r), Math.min(1.2, g), Math.min(1.2, b));
      wood.color.copy(base).multiply(face.color);
    },
    dispose() {
      for (const m of [board, frame]) m.geometry.dispose();
      face.dispose();
      wood.dispose();
      map.dispose();
      group.removeFromParent();
    },
  };
}
