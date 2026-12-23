// Flere ting fra brevene i Noclip (gen/story-more.js, core/object-catalog-story.js), forsiden mot +z og bunnen i y = 0: skoene noen
// satte pent, pennen fra butikken, lappene fra andre, utklippstavlene på sengene, prislappen, avgangstavlen med gate 0 og
// høyttaleren i taket. Tekst tegnes på lerreter (som krittet, world/props-story.js); lappene leses med E (view3d/noclip-notes.js).
import * as THREE from 'three';
import { box, cylinder, parts } from './props-geo.js';
import { canvasTexture, decal, HAND } from './props-story.js';
import { NOTES, BOX_NAMES } from '../gen/story-more.js';

/** Et par sko, satt pent ved siden av hverandre med tærne samme vei. */
export function shoes() {
  const shoe = (x) => [box(0.095, 0.06, 0.27, x, 0.03, 0), box(0.09, 0.05, 0.1, x, 0.075, -0.08), box(0.1, 0.012, 0.28, x, 0.006, 0)];
  return parts([
    { color: '#2b211b', geoms: [...shoe(-0.06), ...shoe(0.06)].filter((_, k) => k % 3 !== 2) }, // skinnet
    { color: '#15110e', geoms: [...shoe(-0.06), ...shoe(0.06)].filter((_, k) => k % 3 === 2) }, // sålene
  ]);
}

/** Kulepennen fra butikken: hvit med blå hette, og skriften langs siden (for liten til å lese – men den står i brevet). */
export function pen() {
  const body = new THREE.CylinderGeometry(0.0045, 0.0045, 0.12, 10).rotateZ(Math.PI / 2).translate(-0.01, 0.005, 0);
  const cap = new THREE.CylinderGeometry(0.005, 0.005, 0.035, 10).rotateZ(Math.PI / 2).translate(0.06, 0.005, 0);
  return parts([{ color: '#ecebe6', geoms: [body] }, { color: '#2a4a9a', geoms: [cap, box(0.03, 0.002, 0.004, 0.06, 0.011, 0)] }]);
}

/**
 * Krittbiten på gulvet ved firkanten i lageret (gen/noclip.js): en tykk, hvit krittstang som på fortauet, slitt i den ene enden, og
 * en bit som har brukket av – stor nok til å se fra en meter unna.
 */
export function chalkstick() {
  const r = 0.011;
  const body = new THREE.CylinderGeometry(r, r, 0.085, 12).rotateZ(Math.PI / 2).translate(-0.01, r, -0.012);
  const tip = new THREE.CylinderGeometry(0.006, r, 0.016, 12).rotateZ(-Math.PI / 2).translate(0.041, r, -0.012);
  const bit = new THREE.CylinderGeometry(r, r, 0.03, 12).rotateZ(Math.PI / 2).rotateY(0.7).translate(0.02, r, 0.016);
  return parts([{ color: '#f1eee6', geoms: [body, tip, bit] }]);
}

/** Håndskrevne linjer på et lerret (lappene og utklippstavlen): ord man ser er skrift, i fargen og hånden til den som skrev. */
function handwriting(lines, { ink = '#2b2f4a', size = 0.08, slant = 0, round = false } = {}) {
  return (g, W, H) => {
    g.fillStyle = '#f2efe4';
    g.fillRect(0, 0, W, H);
    g.fillStyle = ink;
    g.font = `${round ? '' : 'italic '}${Math.round(H * size)}px ${HAND}`;
    g.textBaseline = 'middle';
    g.setTransform(1, slant, 0, 1, 0, 0);
    lines.forEach((line, k) => g.fillText(line, W * 0.08, H * (0.14 + k * size * 1.6), W * 0.86));
  };
}

/** Ordene på en linje fordelt på linjer av omtrent n tegn. */
function wrap(text, n) {
  const out = [''];
  for (const word of text.split(' ')) {
    if ((out[out.length - 1] + ' ' + word).trim().length > n) out.push(word);
    else out[out.length - 1] = `${out[out.length - 1]} ${word}`.trim();
  }
  return out;
}

/** En lapp fra en annen (key note:v): et ark på gulvet, brettet én gang, med teksten i NOTES i den hånden som skrev den. */
export function note(key) {
  const spec = NOTES[+key.split(':')[1]] ?? NOTES[0];
  const [w, d] = [0.15, 0.2];
  const look = spec.hand === 'round' ? { ink: '#3b3b3b', round: true } : spec.hand === 'ellis' ? { ink: '#22305e' } : { ink: '#4a2a22', slant: -0.06 };
  const map = canvasTexture(w, d, handwriting(wrap(spec.text, 18), { ...look, size: 0.075 }));
  const a = new THREE.PlaneGeometry(w, d / 2).rotateX(-Math.PI / 2).translate(0, 0.002, -d / 4);
  const b = new THREE.PlaneGeometry(w, d / 2).rotateX(-Math.PI / 2 + 0.1).translate(0, 0.006, d / 4); // brettet: den ene halvdelen løfter seg
  const uv = (g, v0) => { const p = g.attributes.uv; for (let i = 0; i < p.count; i++) p.setY(i, v0 + p.getY(i) * 0.5); return g; };
  return [decal(uv(a, 0.5), map, 0), decal(uv(b, 0), map, 0)];
}

/** Utklippstavlen på en seng (key clipboard:v): masonitt, en klemme og et ark – blankt, eller (v 1) «ELLIS – waiting». */
export function clipboard(key) {
  const named = key.split(':')[1] === '1';
  const [w, d] = [0.2, 0.27];
  const map = canvasTexture(w, d, (g, W, H) => {
    g.fillStyle = '#f7f6f1';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(80,90,110,0.35)'; // de trykte linjene på skjemaet
    g.lineWidth = 1;
    for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(W * 0.08, H * (0.3 + k * 0.075)); g.lineTo(W * 0.92, H * (0.3 + k * 0.075)); g.stroke(); }
    if (!named) return;
    g.fillStyle = '#1f2a4d';
    g.font = `bold ${Math.round(H * 0.09)}px ${HAND}`;
    g.fillText('ELLIS – waiting', W * 0.08, H * 0.2, W * 0.86);
  });
  const sheet = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, 0.013, 0.01);
  return [
    ...parts([{ color: '#7a5634', geoms: [box(0.23, 0.01, 0.32, 0, 0.005, 0)] }, { color: '#a9adb0', geoms: [box(0.08, 0.012, 0.03, 0, 0.016, -0.135)] }]),
    decal(sheet, map, 0),
  ];
}

/** Prislappen på lampen (48): et lite hvitt kort i en tråd, med prisen skrevet for hånd. */
export function pricetag() {
  const map = canvasTexture(0.04, 0.06, (g, W, H) => {
    g.fillStyle = '#fbfaf3';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#b8352c';
    g.font = `bold ${Math.round(H * 0.32)}px ${HAND}`;
    g.fillText('$34', W * 0.12, H * 0.62, W * 0.8);
  });
  const card = new THREE.PlaneGeometry(0.04, 0.06).translate(0, 0.03, 0.002);
  return [...parts([{ color: '#d8d2c0', geoms: [box(0.002, 0.04, 0.002, 0, 0.08, 0)] }]), decal(card, map, 0)];
}

/** Navnet på en eske i bodene (key boxname:v): en stripe maskeringstape med navnet i BOX_NAMES skrevet med tusj, eller tom. */
export function boxname(key) {
  const name = BOX_NAMES[+key.split(':')[1]] ?? '';
  const [w, h] = [0.08 + Math.min(14, Math.max(4, name.length)) * 0.019, 0.085]; // høyst 0,35 m: esken er 0,44 m bred
  const map = canvasTexture(w, h, (g, W, H) => {
    g.fillStyle = '#d9cba3';
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(120,100,60,0.18)'; // de revne endene
    for (const x of [0, W - 3]) g.fillRect(x, 0, 3, H);
    if (!name) return;
    g.fillStyle = '#16161a';
    g.font = `bold ${Math.round(H * 0.58)}px ${HAND}`;
    g.textBaseline = 'middle';
    g.fillText(name, W * 0.07, H * 0.54, W * 0.86);
  });
  return [decal(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0.001), map, 0)];
}

/** Avgangstavlen på nivå 62: DELAYED på alle linjene – utenom én: BOARDING – gate 0, uten reisemål. */
export function fidsgate0() {
  const [w, h, y] = [1.4, 0.82, 1.85];
  const map = canvasTexture(w, h, (g, W, H) => {
    g.fillStyle = '#0b0c0e';
    g.fillRect(0, 0, W, H);
    g.font = `bold ${Math.round(H * 0.075)}px "Consolas", "Courier New", monospace`;
    g.textBaseline = 'middle';
    const rows = [['0712', '', 'DELAYED'], ['0730', '', 'DELAYED'], ['0745', '', 'DELAYED'], ['----', '', 'BOARDING  GATE 0'], ['0810', '', 'DELAYED'], ['0825', '', 'DELAYED'], ['0840', '', 'DELAYED']];
    rows.forEach(([time, , state], k) => {
      const y0 = H * (0.12 + k * 0.125);
      const boarding = state.startsWith('BOARDING');
      g.fillStyle = boarding ? '#7dff9a' : '#ffbe4a';
      g.fillText(time, W * 0.04, y0);
      g.fillText(boarding ? '' : '. . . . . . .', W * 0.22, y0);
      g.fillStyle = boarding ? '#7dff9a' : '#ff5a46';
      g.fillText(state, W * (boarding ? 0.22 : 0.62), y0);
    });
  });
  const screen = { geometry: new THREE.PlaneGeometry(w, h).translate(0, y, 0.052), map, arm: null, color: new THREE.Color(1, 1, 1), alphaTest: 0, side: THREE.FrontSide, unlit: true, overhang: false };
  return [
    ...parts([
      { color: '#aeb5ba', finish: 'steel', geoms: [cylinder(0.036, y + h / 2, -0.54, (y + h / 2) / 2, -0.055, 12), cylinder(0.036, y + h / 2, 0.54, (y + h / 2) / 2, -0.055, 12), box(1.32, 0.038, 0.34, 0, 0.019, -0.055)] },
      { color: '#22262b', finish: 'steel', geoms: [box(w + 0.08, h + 0.08, 0.095, 0, y, 0)] },
    ]),
    screen,
  ];
}

/** Høyttaleren i taket (26): en rund, hvit grill med en kant, flat mot himlingen (bunnen er undersiden). */
export function speaker() {
  return parts([
    { color: '#dcdcd6', geoms: [cylinder(0.16, 0.02, 0, 0.07, 0, 24)] },
    { color: '#6d6f70', geoms: [cylinder(0.12, 0.012, 0, 0.056, 0, 24)] }, // grillen
    { color: '#c9c9c3', geoms: [cylinder(0.08, 0.05, 0, 0.085, 0, 16)] },
  ]);
}
