// Interaktiv kasse-rigg for kassaapparatet (`register`, models/cash_register.glb):
// – glødende 7-segments grønn LED-skjerm som viser ønsket tall (f.eks. 0.00 eller 34.00 på nivå 48)
// – mekanisk kassaskuff med skillevegger og tom kvitteringslapp som spretter ut foran ved E (fjærsprett)
import * as THREE from 'three';

const SEG = {
  '0': [1, 1, 1, 1, 1, 1, 0], '1': [0, 1, 1, 0, 0, 0, 0], '2': [1, 1, 0, 1, 1, 0, 1],
  '3': [1, 1, 1, 1, 0, 0, 1], '4': [0, 1, 1, 0, 0, 1, 1], '5': [1, 0, 1, 1, 0, 1, 1],
  '6': [1, 0, 1, 1, 1, 1, 1], '7': [1, 1, 1, 0, 0, 0, 0], '8': [1, 1, 1, 1, 1, 1, 1],
  '9': [1, 1, 1, 1, 0, 1, 1], '-': [0, 0, 0, 0, 0, 0, 1], 'E': [1, 0, 0, 1, 1, 1, 1],
  'r': [0, 0, 0, 0, 1, 0, 1], ' ': [0, 0, 0, 0, 0, 0, 0],
};

function drawDigit(g, x, y, w, h, ch, color) {
  const s = SEG[ch] ?? SEG[' '];
  const t = Math.max(3, Math.round(w * 0.17));
  const mid = y + h * 0.5;
  const segs = [
    [x + t, y, w - 2 * t, t],                     // a (topp)
    [x + w - t, y + t, t, h * 0.5 - 1.5 * t],     // b (øvre høyre)
    [x + w - t, mid + 0.5 * t, t, h * 0.5 - 1.5 * t], // c (nedre høyre)
    [x + t, y + h - t, w - 2 * t, t],             // d (bunn)
    [x, mid + 0.5 * t, t, h * 0.5 - 1.5 * t],     // e (nedre venstre)
    [x, y + t, t, h * 0.5 - 1.5 * t],             // f (øvre venstre)
    [x + t, mid - 0.5 * t, w - 2 * t, t],         // g (midt)
  ];
  g.fillStyle = color;
  for (let i = 0; i < 7; i++) if (s[i]) g.fillRect(...segs[i]);
}

function drawLed(canvas, value) {
  const g = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  g.fillStyle = '#0a0f0c';
  g.fillRect(0, 0, w, h);

  // Ramme rundt displayvinduet.
  g.strokeStyle = '#1b241e';
  g.lineWidth = 4;
  g.strokeRect(2, 2, w - 4, h - 4);

  // Gjør om streng til 6 sifferplasser (høyrejustert) + desimalpunkt.
  const raw = String(value ?? '0.00').trim();
  const slots = [];
  for (const ch of raw) {
    if (ch === '.' && slots.length) slots[slots.length - 1].dot = true;
    else slots.push({ ch, dot: false });
  }
  while (slots.length < 6) slots.unshift({ ch: ' ', dot: false });
  const view = slots.slice(-6);

  const dw = 28, dh = 54, gap = 10;
  const startX = w - 20 - 6 * (dw + gap) + gap;
  const y = (h - dh) / 2;

  // Svake uløste 8-segmenter i bakgrunnen for autentisk VFD/LED-følelse.
  for (let i = 0; i < 6; i++) drawDigit(g, startX + i * (dw + gap), y, dw, dh, '8', 'rgba(70,130,90,0.11)');

  // Aktive glødende grønne segmenter.
  g.save();
  g.shadowColor = '#46ff88';
  g.shadowBlur = 9;
  view.forEach((slot, i) => {
    const x = startX + i * (dw + gap);
    drawDigit(g, x, y, dw, dh, slot.ch, '#6effa0');
    if (slot.dot) {
      g.fillStyle = '#6effa0';
      g.fillRect(x + dw + 2, y + dh - 6, 5, 5);
    }
  });
  g.restore();
}

function initialDisplay(level, obj) {
  if (obj?.display != null) return String(obj.display);
  if (level?.storeExterior) return '34.00';
  return '0.00';
}

/** Fester LED-display og mekanisk kassaskuff på et `register`-objekt. Returnerer `{ update(dt), open(val), close(), toggle(val), setDisplay(val) }`. */
export function addRegisterRig(item, level, obj, scale, owned) {
  const rig = new THREE.Group();
  rig.name = 'registerRig';
  rig.scale.setScalar(1 / scale); // lokale mål i meter (uavhengig av scale = 0.05)
  item.add(rig);

  // 1. Grønn 7-segments LED-skjerm rett over det mørke skråpanelet.
  let setDisplay = () => {};
  if (typeof document !== 'undefined') {
    const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 104 });
    drawLed(canvas, initialDisplay(level, obj));
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const sGeo = new THREE.PlaneGeometry(0.172, 0.072);
    const sMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: true });
    const screen = new THREE.Mesh(sGeo, sMat);
    screen.name = 'registerDisplay';
    screen.position.set(0.101, 0.164, -0.089);
    screen.rotation.x = -0.945;
    rig.add(screen);
    owned.push(sGeo, sMat, tex);
    setDisplay = (val) => {
      drawLed(canvas, val);
      tex.needsUpdate = true;
    };
  }

  // 2. Kassaskuff inne i bunnen av kassaapparatet: spretter rett ut foran (+Z) ved bruk.
  const drawer = new THREE.Group();
  drawer.name = 'registerDrawer';
  const CLOSED_Z = 0.068;
  const OPEN_DIST = 0.155;
  drawer.position.set(-0.002, 0.024, CLOSED_Z);
  rig.add(drawer);

  const mFront = new THREE.MeshBasicMaterial({ color: '#8f8466', fog: true });
  const mTray = new THREE.MeshBasicMaterial({ color: '#242628', fog: true });
  const mDiv = new THREE.MeshBasicMaterial({ color: '#393c40', fog: true });
  const mLock = new THREE.MeshBasicMaterial({ color: '#c6c9cc', fog: true });
  const mPaper = new THREE.MeshBasicMaterial({ color: '#efe9d8', fog: true });
  owned.push(mFront, mTray, mDiv, mLock, mPaper);

  const box = (w, h, d, x, y, z, mat) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    owned.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    drawer.add(m);
  };
  // Frontplate + nøkkellås + innvendig skuffeboks med 4 seddel-/myntrom og en blank kvitteringslapp.
  box(0.352, 0.044, 0.014, 0, 0, 0.106, mFront);
  box(0.016, 0.016, 0.008, 0, 0.002, 0.114, mLock);
  box(0.336, 0.008, 0.206, 0, -0.018, 0, mTray);       // bunn
  box(0.01, 0.038, 0.206, -0.163, -0.002, 0, mTray);   // venstre vegg
  box(0.01, 0.038, 0.206, 0.163, -0.002, 0, mTray);    // høyre vegg
  box(0.336, 0.038, 0.01, 0, -0.002, -0.098, mTray);   // bakvegg
  for (const dx of [-0.08, 0, 0.08]) box(0.008, 0.032, 0.19, dx, -0.004, 0, mDiv);
  box(0.32, 0.028, 0.008, 0, -0.006, 0.025, mDiv);     // tverrskille mellom mynt og sedler
  box(0.052, 0.004, 0.082, -0.04, -0.011, -0.03, mPaper); // tom kvitteringslapp

  let target = 0; // 0 = lukket, 1 = åpen
  let pos = 0;
  let vel = 0;

  const api = {
    get isOpen() { return target > 0.5; },
    setDisplay,
    open(val) {
      target = 1;
      vel = 7.2; // kjapt mekanisk fjærsprett ut!
      if (val != null) setDisplay(val);
    },
    close() { target = 0; },
    toggle(val) {
      if (target > 0.5) api.close();
      else api.open(val);
      return api.isOpen;
    },
    update(dt) {
      if (Math.abs(target - pos) < 0.0005 && Math.abs(vel) < 0.001) {
        pos = target;
        drawer.position.z = CLOSED_Z + pos * OPEN_DIST;
        return;
      }
      const step = Math.min(dt, 0.05);
      // Dempet fjær: kjapt sprett ut med lite oversving, myk lukking inn.
      const k = target > 0.5 ? 110 : 75;
      const damp = target > 0.5 ? 13 : 16;
      vel += ((target - pos) * k - vel * damp) * step;
      pos = Math.max(0, Math.min(1.08, pos + vel * step));
      drawer.position.z = CLOSED_Z + pos * OPEN_DIST;
    },
  };
  item.userData.registerRig = api;
  return api;
}
