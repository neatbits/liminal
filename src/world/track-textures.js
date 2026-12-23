// Prosedyrale teksturer for T-baneskinnene (world/props-subway.js): knust pukk med oljespor,
// kreosot-tresviller, slitt/blankt stål på skinnehodet (med metallisk ARM-kart for glans) og gul taktil stripe.
import * as THREE from 'three';

let cache = null;

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** Returnerer bufrede teksturer for pukk, sviller, skinner (farge + ARM) og taktil perrongkant. */
export function trackTextures() {
  if (cache) return cache;

  // 1. Pukk / ballast: lagvis knust granitt + mørkt oljespor i midten.
  const ballast = makeCanvas(256, 256, (g, w, h) => {
    g.fillStyle = '#222528';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const x = hash(i * 3 + 1) * w;
      const y = hash(i * 3 + 2) * h;
      const r = 2 + hash(i * 3 + 3) * 5.5;
      const shade = 26 + Math.floor(hash(i * 5 + 7) * 46);
      const warm = Math.floor(hash(i * 7 + 11) * 8);
      g.fillStyle = `rgb(${shade + warm},${shade + 2},${shade})`;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.55 + hash(i * 9) * 0.45), hash(i * 11) * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    // Mørkt olje-/bremsestøv-spor langs midten av sporet.
    const oil = g.createLinearGradient(0, 0, 0, h);
    oil.addColorStop(0, 'rgba(10,10,12,0)');
    oil.addColorStop(0.5, 'rgba(12,10,9,0.42)');
    oil.addColorStop(1, 'rgba(10,10,12,0)');
    g.fillStyle = oil;
    g.fillRect(0, 0, w, h);
  });
  ballast.repeat.set(2, 1);

  // 2. Kreosot-tresviller: mørkt værbitt treverk med langsgående fiber og sprekker.
  const sleeper = makeCanvas(128, 256, (g, w, h) => {
    g.fillStyle = '#3a2f25';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const v = (hash(x * 13 + 3) - 0.5) * 20;
      g.fillStyle = `rgb(${58 + v},${46 + v * 0.85},${36 + v * 0.7})`;
      g.fillRect(x, 0, 2, h);
    }
    g.strokeStyle = 'rgba(16,12,9,0.55)';
    for (let i = 0; i < 18; i++) {
      const x = hash(i * 17) * w;
      g.lineWidth = 1 + hash(i * 19) * 1.4;
      g.beginPath();
      g.moveTo(x, hash(i * 23) * h * 0.3);
      g.lineTo(x + (hash(i * 29) - 0.5) * 4, h * (0.6 + hash(i * 31) * 0.4));
      g.stroke();
    }
  });

  // 3. Blankt, hjulslitt stål på skinnehodet + metallisk ARM-kart (R=AO, G=ruhet, B=metall).
  const railTop = makeCanvas(256, 64, (g, w, h) => {
    g.fillStyle = '#b4bcc0';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const s = 158 + Math.floor((hash(y * 19) - 0.5) * 44);
      g.fillStyle = `rgb(${s},${s + 4},${s + 7})`;
      g.fillRect(0, y, w, 2);
    }
    // Svak rustkant helt ytterst på skinnehodet.
    g.fillStyle = 'rgba(98,58,34,0.45)';
    g.fillRect(0, 0, w, 6);
    g.fillRect(0, h - 6, w, 6);
  });

  // Rustent stål til skinnefot og festeplater.
  const railWeb = makeCanvas(128, 64, (g, w, h) => {
    g.fillStyle = '#4e3c32';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      const x = hash(i * 7) * w, y = hash(i * 11) * h;
      g.fillStyle = hash(i * 13) > 0.5 ? 'rgba(110,64,36,0.45)' : 'rgba(42,46,48,0.45)';
      g.fillRect(x, y, 6 + hash(i * 17) * 14, 2 + hash(i * 23) * 4);
    }
  });

  // ARM-tekstur for blankt skinnehode (AO=0.95, ruhet=0.22, metall=0.92).
  const armData = new Uint8Array([242, 56, 235, 255]);
  const railArm = new THREE.DataTexture(armData, 1, 1, THREE.RGBAFormat);
  railArm.needsUpdate = true;

  // 4. Gul taktil sikkerhetsstripe med runde knopper og litt smuss.
  const tactile = makeCanvas(256, 64, (g, w, h) => {
    g.fillStyle = '#cfa322';
    g.fillRect(0, 0, w, h);
    for (let y = 8; y < h; y += 16) {
      for (let x = 8; x < w; x += 16) {
        g.fillStyle = '#9e7810';
        g.beginPath(); g.arc(x + 1, y + 1, 5.2, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e6be3a';
        g.beginPath(); g.arc(x, y, 4.6, 0, Math.PI * 2); g.fill();
      }
    }
  });
  tactile.repeat.set(4, 1);

  cache = { ballast, sleeper, railTop, railWeb, railArm, tactile };
  return cache;
}
