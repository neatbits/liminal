// Retro LED-display på sørveggen i Pool Day: viser WATER · AIR · OUT · SAUNA i klassisk
// glødende svømmehall-stil, der verdiene følger døgnet, snøværet, peisen, boblene og badstua.
import * as THREE from 'three';

export const LED_SIGN = Object.freeze({ X: 10.0, Y: 3.15, Z: 26.94, W: 2.35, H: 0.62, PX: [1024, 270] });

/**
 * Beregner dynamiske temperaturer (°C) ut fra tilstanden i hallen. Ren logikk.
 * @param {{ hour?: number, snowDensity?: number, fireAmount?: number, jetsMode?: number, saunaHeat?: number }} s
 */
export function poolTemps({ hour = 13, snowDensity = 0, fireAmount = 0, jetsMode = 0, saunaHeat = 0 } = {}) {
  // Utetemperaturen er mildest midt på dagen (~ -4°C), kaldere om natten (~ -11°C) og faller i snøstorm.
  const diurnal = Math.cos(((hour - 14) / 24) * Math.PI * 2); // +1 kl 14, -1 kl 02
  const out = -7.5 + diurnal * 3.4 - snowDensity * 5.2;
  // Inneluften er varm (~28°C), stiger litt når peisen brenner og synker svakt i snøstorm.
  const air = 27.8 + fireAmount * 1.6 - snowDensity * 0.6;
  // Vannet er alltid lunt (~31°C), litt varmere når bobler/stråler går.
  const water = 30.8 + (jetsMode > 0 ? 0.6 : 0) + (jetsMode === 3 ? 0.3 : 0);
  // Badstua holder 80°C grunnvarme og stiger opptil 94°C når man øser vann på steinene.
  const sauna = 80 + saunaHeat * 14;
  return { water: Math.round(water * 10) / 10, air: Math.round(air * 10) / 10, out: Math.round(out * 10) / 10, sauna: Math.round(sauna) };
}

function drawSign(canvas, temps) {
  const g = canvas.getContext('2d');
  const [W, H] = [canvas.width, canvas.height];
  g.fillStyle = '#0c1012';
  g.fillRect(0, 0, W, H);
  // Svakt rutenett bak LED-diodepunktene for ekte 80/90-talls svømmehall-tavle.
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 10; y < H - 10; y += 8) g.fillRect(14, y, W - 28, 2);
  g.strokeStyle = '#3c454a';
  g.lineWidth = 4;
  g.strokeRect(4, 4, W - 8, H - 8);

  const cols = [
    { label: 'WATER', val: `${temps.water.toFixed(1)}°C`, color: '#4ef2d2', glow: 'rgba(78,242,210,0.45)' },
    { label: 'AIR', val: `${temps.air.toFixed(1)}°C`, color: '#ffb84d', glow: 'rgba(255,184,77,0.45)' },
    { label: 'OUT', val: `${temps.out >= 0 ? '+' : ''}${temps.out.toFixed(1)}°C`, color: '#7cc6ff', glow: 'rgba(124,198,255,0.45)' },
    { label: 'SAUNA', val: `${temps.sauna}°C`, color: '#ff6e4a', glow: 'rgba(255,110,74,0.48)' },
  ];
  const cw = (W - 40) / cols.length;
  cols.forEach((c, i) => {
    const cx = 20 + cw * (i + 0.5);
    if (i > 0) {
      g.strokeStyle = '#222b30';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(20 + cw * i, 26);
      g.lineTo(20 + cw * i, H - 26);
      g.stroke();
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    g.fillStyle = '#8fa4ad';
    g.fillText(c.label, cx, 62);
    g.save();
    g.shadowColor = c.glow;
    g.shadowBlur = 18;
    g.font = 'bold 64px "Consolas", "Courier New", monospace';
    g.fillStyle = c.color;
    g.fillText(c.val, cx, 166, cw - 24);
    g.restore();
  });
}

/** Bygger 3D-skiltet på sørveggen: { group, update(temps), dispose() }. */
export function createPoolLed() {
  const { X, Y, Z, W, H, PX } = LED_SIGN;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = PX;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const group = new THREE.Group();
  group.name = 'poolLedSign';
  const boxMat = new THREE.MeshBasicMaterial({ color: '#272e34' });
  const faceMat = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(W + 0.1, H + 0.1, 0.09), boxMat);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), faceMat);
  face.position.z = 0.048;
  group.add(housing, face);
  // Henger på sørveggen (z = 26,94), vendt mot nord (−z) inn over bassenget.
  group.position.set(X, Y, Z);
  group.rotation.y = Math.PI;

  let drawn = '';
  return {
    group,
    update(temps) {
      const key = `${temps.water}|${temps.air}|${temps.out}|${temps.sauna}`;
      if (key === drawn) return;
      drawn = key;
      drawSign(canvas, temps);
      map.needsUpdate = true;
    },
    dispose() {
      housing.geometry.dispose();
      face.geometry.dispose();
      boxMat.dispose();
      faceMat.dispose();
      map.dispose();
      group.removeFromParent();
    },
  };
}
