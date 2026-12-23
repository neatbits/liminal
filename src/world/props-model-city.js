// Arkitektmodellen av betongbyen i Noclip 38 (gen/city-model.js): ett bord på 4 × 4 m (citymodel) med en bit av byen i omtrent
// 1:100 – kvartaler med fortau, slanke tårn og lave lameller med vindusbånd, gårdsrom med et tre, en park, et lite kjøletårn, og gater
// med midtstriper som går videre inn i bordet ved siden av (halve gater langs kanten). o.v velger biten (frø); v ≥ 1000: tomta midt på
// bordet står tom, bare omrisset av tårnet som mangler. Bygget av enkle former; vinduene er en tegnet tekstur med UV i meter.
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { propTextures } from './prop-textures.js';
import { canvasTexture, rng } from './props-kiosk-wear.js';

export const MODEL_TABLE = Object.freeze({
  SIZE: 4, // m: bordet (fotavtrykket i katalogen)
  HEIGHT: 0.8, // m: bordplata
  BLOCKS: 3, // kvartaler langs hver side
  STREET: 0.26, // m: gatebredden i modellen (halv langs kanten)
  FACADE: 0.36, // m modell per tekstur: 4 × 4 vinduer (etasjer på 9 cm)
  TALL: 1.25, // m: det høyeste tårnet over plata
});

/** Fasaden: skarp 256 px betongfasade med panelfuger, innfelte vindusrammer og enkelte opplyste kontorvinduer. */
function facadeTexture(seed) {
  const rand = rng(seed);
  const t = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d4cfc5';
    ctx.fillRect(0, 0, w, h);
    const n = 4, cw = w / n, ch = h / n;
    for (let j = 0; j < n; j++) {
      ctx.fillStyle = 'rgba(84,80,74,0.38)';
      ctx.fillRect(0, j * ch + ch - 4, w, 3);
      ctx.fillStyle = 'rgba(255,252,245,0.28)';
      ctx.fillRect(0, j * ch + 1, w, 2);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = 'rgba(70,66,60,0.16)';
        ctx.fillRect(i * cw, j * ch, 1, ch);
        const lit = rand() < 0.07;
        const wx = i * cw + cw * 0.16, wy = j * ch + ch * 0.2, ww = cw * 0.68, wh = ch * 0.48;
        ctx.fillStyle = '#5c5a54';
        ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
        ctx.fillStyle = lit ? '#e5b162' : rand() < 0.5 ? '#353b42' : '#292f35';
        ctx.fillRect(wx, wy, ww, wh);
        if (!lit) { ctx.fillStyle = 'rgba(200,218,232,0.14)'; ctx.fillRect(wx, wy, ww, wh * 0.42); }
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** UV-ene i meter langs flaten delt på FACADE, så vinduene får samme størrelse på alle tårn (texture.repeat virker ikke her). */
function facadeBox(w, h, d, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i);
    const up = Math.abs(n.getY(i)) > 0.7 ? 0 : p.getY(i);
    uv.setXY(i, side / MODEL_TABLE.FACADE, up / MODEL_TABLE.FACADE);
  }
  return g;
}

/** Boks delt i biter på omtrent 0,5 m, så det bakte lyset (world/objects.js) får punkter over den store sokkelen. */
function fine(w, h, d, x, y, z) {
  const seg = (v) => Math.max(1, Math.round(v / 0.5));
  return new THREE.BoxGeometry(w, h, d, seg(w), seg(h), seg(d)).translate(x, y, z);
}

function tree(o, x, y, z, r) {
  o.trunks.push(cylinder(r * 0.16, r * 1.1, x, y + r * 0.55, z, 6));
  const g = new THREE.SphereGeometry(r, 8, 6);
  g.translate(x, y + r * 1.45, z);
  o.trees.push(g);
}

/** Ett kvartal (midt i x, z, sidene b) etter typen: tårn, to tårn, gårdsrom, park eller kjøletårn. */
function block(o, x, z, b, top, rand) {
  const t = rand();
  const tall = (k) => (0.35 + rand() * (MODEL_TABLE.TALL - 0.35)) * k;
  const towerAt = (tx, tz, w, d, h) => {
    o.walls.push(facadeBox(w, h, d, tx, top + h / 2, tz));
    o.roofs.push(box(w + 0.012, 0.012, d + 0.012, tx, top + h + 0.006, tz));
    if (rand() < 0.6) o.roofs.push(box(w * 0.35, 0.035, d * 0.4, tx + w * 0.15, top + h + 0.03, tz)); // takoppbygget
  };
  if (t < 0.34) { // ett høyt tårn på en lav sokkel
    o.walls.push(facadeBox(b * 0.8, 0.06, b * 0.8, x, top + 0.03, z));
    o.roofs.push(box(b * 0.8 + 0.01, 0.01, b * 0.8 + 0.01, x, top + 0.065, z));
    towerAt(x + (rand() - 0.5) * b * 0.2, z + (rand() - 0.5) * b * 0.2, 0.22 + rand() * 0.16, 0.18 + rand() * 0.12, tall(1));
  } else if (t < 0.58) { // to skiver
    for (const s of [-1, 1]) towerAt(x + s * b * 0.24, z - s * b * 0.12, 0.2 + rand() * 0.08, b * 0.55, tall(0.8));
  } else if (t < 0.8) { // lave lameller rundt et gårdsrom med et tre
    const h = 0.12 + rand() * 0.16, th = 0.16;
    for (const s of [-1, 1]) {
      o.walls.push(facadeBox(b * 0.9, h, th, x, top + h / 2, z + s * (b * 0.45 - th / 2)));
      o.walls.push(facadeBox(th, h, b * 0.9 - 2 * th, x + s * (b * 0.45 - th / 2), top + h / 2, z));
      o.roofs.push(box(b * 0.9 + 0.01, 0.01, th + 0.01, x, top + h + 0.005, z + s * (b * 0.45 - th / 2)));
      o.roofs.push(box(th + 0.01, 0.01, b * 0.9 - 2 * th, x + s * (b * 0.45 - th / 2), top + h + 0.005, z));
    }
    tree(o, x, top, z, 0.07);
  } else if (t < 0.9) { // en park: plen og trær
    o.lawn.push(box(b * 0.92, 0.008, b * 0.92, x, top + 0.004, z));
    for (let i = 0; i < 5; i++) tree(o, x + (rand() - 0.5) * b * 0.7, top, z + (rand() - 0.5) * b * 0.7, 0.04 + rand() * 0.03);
  } else { // et lite kjøletårn
    const g = new THREE.CylinderGeometry(b * 0.22, b * 0.34, 0.55 + rand() * 0.2, 24, 1, true);
    g.translate(x, top + g.parameters.height / 2, z);
    o.cool.push(g);
  }
}

/** Bordet med modellen: plate og sokkel, asfalt, kvartalene, midtstriper, trær langs gatene. key: citymodel:v. */
export function citymodel(key) {
  const v = Number(key.split(':')[1]) || 0;
  const gone = v >= 1000;
  const rand = rng((v % 1000) * 7919 + 13);
  const { SIZE, HEIGHT, BLOCKS, STREET } = MODEL_TABLE;
  const half = SIZE / 2, top = HEIGHT + 0.02, b = (SIZE - STREET * BLOCKS) / BLOCKS;
  const o = { walls: [], roofs: [], trees: [], trunks: [], lawn: [], cool: [], pads: [], marks: [], gone: [] };
  for (let j = 0; j < BLOCKS; j++) for (let i = 0; i < BLOCKS; i++) {
    const [x, z] = [-half + STREET / 2 + b / 2 + i * (b + STREET), -half + STREET / 2 + b / 2 + j * (b + STREET)];
    o.pads.push(box(b + 0.04, 0.012, b + 0.04, x, top + 0.006, z)); // fortauet rundt kvartalet
    if (gone && i === 1 && j === 1) { // tomta der tårnet mangler: bare et mørkere omriss der det sto
      o.gone.push(box(0.3, 0.002, 0.24, x, top + 0.013, z));
      continue;
    }
    block(o, x, z, b, top + 0.012, rand);
  }
  // Midtstriper i gatene mellom kvartalene, og trær langs noen av dem.
  for (let k = 1; k < BLOCKS; k++) {
    const c = -half + k * (b + STREET);
    for (let s = -half + 0.1; s < half - 0.05; s += 0.16) {
      o.marks.push(box(0.07, 0.003, 0.008, s, top + 0.002, c), box(0.008, 0.003, 0.07, c, top + 0.002, s));
    }
    if (rand() < 0.5) for (let s = -half + 0.3; s < half; s += 0.45) tree(o, s, top, c + STREET * 0.36, 0.03);
  }
  const tex = propTextures();
  return parts([
    { color: '#efebe4', finish: 'paint', geoms: [fine(SIZE, HEIGHT - 0.08, SIZE, 0, 0.08 + (HEIGHT - 0.08) / 2, 0)] }, // utstillingssokkel
    { color: '#2b2a28', geoms: [box(SIZE - 0.12, 0.08, SIZE - 0.12, 0, 0.04, 0)] }, // sparkelisten, mørk
    { color: '#b49450', finish: 'brass', geoms: [box(SIZE + 0.015, 0.025, SIZE + 0.015, 0, HEIGHT - 0.005, 0)] }, // messinglist rundt bordkanten
    { color: '#585c60', map: tex.gripTop, geoms: [fine(SIZE, 0.02, SIZE, 0, HEIGHT + 0.01, 0)] }, // kornete asfaltplate
    { color: '#b4b0a7', geoms: o.pads },
    { color: '#8d8a84', geoms: o.gone.length ? o.gone : [box(0.001, 0.001, 0.001, 0, top, 0)] },
    { color: '#ffffff', map: facadeTexture(v), geoms: o.walls },
    { color: '#c4bfb5', geoms: o.roofs },
    { color: '#d5d0c6', geoms: o.cool.length ? o.cool : [box(0.001, 0.001, 0.001, 0, top, 0)] },
    { color: '#6e8a58', geoms: o.trees.length ? o.trees : [box(0.001, 0.001, 0.001, 0, top, 0)] },
    { color: '#644a34', geoms: o.trunks.length ? o.trunks : [box(0.001, 0.001, 0.001, 0, top, 0)] },
    { color: '#7e9a64', geoms: o.lawn.length ? o.lawn : [box(0.001, 0.001, 0.001, 0, top, 0)] },
    { color: '#e9e7e0', geoms: o.marks },
  ]);
}

/** Tårnet som mangler i modellen: står på gulvet ved bordet, som om noen tok det ut. */
export function modeltower() {
  const walls = [facadeBox(0.3, 1.1, 0.24, 0, 0.55, 0)];
  return parts([
    { color: '#ffffff', map: facadeTexture(1000), geoms: walls },
    { color: '#c4bfb5', geoms: [box(0.312, 0.012, 0.252, 0, 1.106, 0), box(0.1, 0.035, 0.1, 0.05, 1.13, 0)] },
  ]);
}
