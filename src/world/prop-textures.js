// Felles prosedyrale teksturer for bygde 3D-gjenstander (world/props-*.js):
// børstet stål, gummibånd, støpejern, trykkmåler, kjøleskapskuff, vinyl, sandstein, treverk,
// patinert smijern, trampolineduk, sklisikker topp, pappesker og metallrist. Bufres én gang.
import * as THREE from 'three';

let cache = null;

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function tex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function solidArm(ao, rough, metal) {
  const t = new THREE.DataTexture(new Uint8Array([ao, rough, metal, 255]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
}

/** Returnerer bufrede teksturer og ARM-kart for bygde gjenstander. */
export function propTextures() {
  if (cache) return cache;

  const brushedSteel = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#aeb4b8';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const s = 166 + Math.floor((hash(y * 17) - 0.5) * 32);
      g.fillStyle = `rgb(${s},${s + 3},${s + 5})`;
      g.fillRect(0, y, w, 2);
    }
    g.fillStyle = 'rgba(20,24,28,0.12)';
    for (let i = 0; i < 40; i++) g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 18 + hash(i * 7) * 40, 1);
  });

  const rubberBelt = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#2d3034';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = '#1d1f22';
      g.fillRect(x, 0, 3, h);
      g.fillStyle = '#3b3f44';
      g.fillRect(x + 3, 0, 2, h);
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = hash(i * 11) > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      g.fillRect(hash(i * 7) * w, hash(i * 9) * h, 4, 2);
    }
  }, [6, 2]);

  const castIron = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#68594a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = hash(i * 3) * w, y = hash(i * 5) * h;
      const r = hash(i * 7);
      g.fillStyle = r < 0.35 ? 'rgba(128,66,34,0.32)' : r < 0.7 ? 'rgba(32,28,26,0.35)' : 'rgba(130,122,110,0.22)';
      g.fillRect(x, y, 4 + hash(i * 11) * 10, 4 + hash(i * 13) * 14);
    }
    // Naglebånd og sveiseskjøter.
    g.fillStyle = 'rgba(24,20,18,0.45)';
    g.fillRect(0, 22, w, 3);
    g.fillRect(0, h - 24, w, 3);
    for (let x = 8; x < w; x += 16) {
      g.beginPath(); g.arc(x, 16, 2.5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x, h - 16, 2.5, 0, Math.PI * 2); g.fill();
    }
  });

  const gaugeFace = tex(128, 128, (g, w, h) => {
    const r = w / 2;
    g.fillStyle = '#ece6d4';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a2824';
    g.lineWidth = 4;
    g.beginPath(); g.arc(r, r, r - 6, 0, Math.PI * 2); g.stroke();
    g.translate(r, r);
    for (let i = 0; i < 16; i++) {
      const a = -2.2 + (i / 15) * 4.4;
      g.save(); g.rotate(a);
      g.fillStyle = i > 11 ? '#b82a20' : '#2a2824';
      g.fillRect(-1.5, -r + 12, 3, i % 3 === 0 ? 12 : 7);
      g.restore();
    }
    g.rotate(0.75);
    g.fillStyle = '#b82a20';
    g.fillRect(-2, -r + 18, 4, r - 12);
  });

  const morgueDoor = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#adb4b7';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const s = 166 + Math.floor((hash(y * 13) - 0.5) * 26);
      g.fillStyle = `rgb(${s},${s + 4},${s + 6})`;
      g.fillRect(0, y, w, 2);
    }
    g.strokeStyle = '#5c6366';
    g.lineWidth = 4;
    g.strokeRect(2, 2, w - 4, h - 4);
    // Liten navnekortholder på skuffefronten.
    g.fillStyle = '#484e52';
    g.fillRect(w * 0.34, h * 0.54, w * 0.32, h * 0.16);
    g.fillStyle = '#e8e3d4';
    g.fillRect(w * 0.37, h * 0.57, w * 0.26, h * 0.1);
  });

  const vinylPad = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#c8ccce';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const v = 175 + Math.floor((hash(i * 19) - 0.5) * 44);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(hash(i * 7) * w, hash(i * 11) * h, 3, 3);
    }
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.lineWidth = 2;
    g.strokeRect(5, 5, w - 10, h - 10);
  });

  const sandstone = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#928473';
    g.fillRect(0, 0, w, h);
    // Lagdelte bergstriper + korn og litt mørk fukt/mose.
    for (let y = 0; y < h; y += 3) {
      const v = Math.sin(y * 0.14) * 14 + (hash(y * 7) - 0.5) * 16;
      g.fillStyle = `rgb(${144 + v},${130 + v * 0.9},${114 + v * 0.8})`;
      g.fillRect(0, y, w, 3);
    }
    for (let i = 0; i < 650; i++) {
      const x = hash(i * 3) * w, y = hash(i * 5) * h;
      g.fillStyle = hash(i * 13) < 0.22 ? 'rgba(64,74,56,0.22)' : hash(i * 13) < 0.6 ? 'rgba(42,36,30,0.2)' : 'rgba(210,198,180,0.18)';
      g.fillRect(x, y, 3 + hash(i * 17) * 9, 2 + hash(i * 19) * 5);
    }
  });

  const woodGrain = tex(128, 256, (g, w, h) => {
    g.fillStyle = '#9a7856';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const v = Math.sin(x * 0.22) * 12 + (hash(x * 11) - 0.5) * 18;
      g.fillStyle = `rgb(${152 + v},${118 + v * 0.85},${84 + v * 0.7})`;
      g.fillRect(x, 0, 2, h);
    }
    g.fillStyle = 'rgba(35,24,14,0.26)';
    for (let i = 0; i < 14; i++) g.fillRect(hash(i * 7) * w, hash(i * 9) * h, 2, 30 + hash(i * 13) * 90);
  });

  const patinaIron = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#2c463a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 320; i++) {
      g.fillStyle = hash(i * 7) > 0.5 ? 'rgba(84,126,104,0.25)' : 'rgba(18,28,24,0.32)';
      g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 4 + hash(i * 11) * 8, 4 + hash(i * 13) * 8);
    }
  });

  const trampolineMesh = tex(256, 256, (g, w, h) => {
    g.fillStyle = '#c8c8c8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
    for (let x = 0; x < w; x += 6) g.fillRect(x, 0, 2, h);
    // Hvitt midtkryss på trampolineduken.
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.fillRect(w * 0.48, h * 0.36, w * 0.04, h * 0.28);
    g.fillRect(w * 0.36, h * 0.48, w * 0.28, h * 0.04);
  });

  const gripTop = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#dcded8';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const s = 180 + Math.floor((hash(i * 17) - 0.5) * 65);
      g.fillStyle = `rgb(${s},${s},${s})`;
      g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 2, 2);
    }
  });

  const cardboard = tex(128, 128, (g, w, h) => {
    g.fillStyle = '#b4986c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = hash(i * 7) > 0.5 ? 'rgba(255,244,220,0.08)' : 'rgba(60,42,20,0.12)';
      g.fillRect(hash(i * 3) * w, hash(i * 5) * h, 10, 2);
    }
    // Pakketape langs toppen og liten hvit etikett.
    g.fillStyle = 'rgba(130,104,68,0.6)';
    g.fillRect(0, 0, w, 12);
    g.fillStyle = '#ece8dc';
    g.fillRect(14, 24, 34, 20);
  });

  const floorGrate = tex(128, 64, (g, w, h) => {
    g.fillStyle = '#5c5952';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#181816';
    for (let y = 7; y < h - 6; y += 10) g.fillRect(8, y, w - 16, 5);
  });

  cache = {
    brushedSteel,
    steelArm: solidArm(235, 76, 225),
    ironArm: solidArm(220, 165, 160),
    vinylArm: solidArm(240, 118, 12),
    rubberBelt,
    castIron,
    gaugeFace,
    morgueDoor,
    vinylPad,
    sandstone,
    woodGrain,
    patinaIron,
    trampolineMesh,
    gripTop,
    cardboard,
    floorGrate,
  };
  return cache;
}
