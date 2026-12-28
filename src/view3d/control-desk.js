// Kontrollbordet i Pool Day (controldesk, world/props-poolday.js): ti små skjermer i to rader på den skrå platen, tegnet på ett
// lerret. Man ser på en skjerm og trykker E (eller Use): strålen fra øyet treffer platen, og skjermen der man treffer, er den som
// gjelder. Hva skjermene gjør, bestemmer den som eier bordet (view3d/pool-controls.js): sections = [{ title, show() → { main, sub,
// k, n }, hint() → tekst etter «E –», press() }]. k av n er prikkene nederst (valget blant n), eller ingen når n = 0.
import * as THREE from 'three';
import { PANEL } from '../world/props-poolday.js';

export const DESK = { REACH: 2.2, COLS: 7, ROWS: 2, PX: [1400, 400], MARGIN: 0.04 }; // 7 × 2: ruter uten skjerm er mørke

export class ControlDesk {
  /** @param v viewer; o: gjenstanden ({ x, z, rot }); sections: se toppen */
  constructor(v, o, sections) {
    this.v = v;
    this.o = o;
    this.sections = sections;
    this.screen = null;
    this.aimed = -1;
  }

  /** Skjermene på platen, i verdenen som vises (nye når verdenen bygges om). */
  attach(world) {
    this.detach();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = DESK.PX;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const m = DESK.MARGIN;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(PANEL.w - 2 * m, PANEL.d - 2 * m), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    // Platen er dreid PANEL.tilt mot den som står foran: skjermen ligger rett over den, med toppen av bildet bakerst.
    const [ny, nz] = [Math.cos(PANEL.tilt), Math.sin(PANEL.tilt)];
    mesh.position.set(0, PANEL.top + ny * 0.028, 0.02 + nz * 0.028);
    mesh.rotation.x = PANEL.tilt - Math.PI / 2;
    const group = new THREE.Group();
    group.name = 'controlDesk';
    group.position.set(this.o.x + 0.5, 0, this.o.z + 0.5);
    group.rotation.y = (-this.o.rot * Math.PI) / 2;
    group.add(mesh);
    world.group.add(group);
    this.screen = { group, mesh, canvas, map, drawn: '' };
    this.draw();
  }

  detach() {
    const s = this.screen;
    if (!s) return;
    s.group.removeFromParent();
    s.mesh.geometry.dispose();
    s.mesh.material.dispose();
    s.map.dispose();
    this.screen = null;
  }

  /** Tegner skjermene på nytt når noe de viser, har endret seg (klokka, antallet ender …). */
  draw() {
    const s = this.screen;
    if (!s) return;
    const shown = this.sections.map((sec) => sec.show());
    const key = JSON.stringify([shown, this.aimed]);
    if (key === s.drawn) return;
    s.drawn = key;
    const g = s.canvas.getContext('2d');
    const [W, H] = DESK.PX;
    g.fillStyle = '#0b1114';
    g.fillRect(0, 0, W, H);
    const [cw, ch] = [W / DESK.COLS, H / DESK.ROWS];
    shown.forEach(({ main, sub, k, n }, i) => {
      const [x, y] = [(i % DESK.COLS) * cw + 8, Math.floor(i / DESK.COLS) * ch + 8];
      const [w, h] = [cw - 16, ch - 16];
      const aim = i === this.aimed;
      g.fillStyle = aim ? '#1d3a44' : '#132026';
      g.fillRect(x, y, w, h);
      g.strokeStyle = aim ? '#ffb347' : '#2c4650';
      g.lineWidth = aim ? 4 : 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.textBaseline = 'middle';
      g.fillStyle = '#7fb8c4';
      g.font = 'bold 22px "Segoe UI", Arial, sans-serif';
      g.fillText(this.sections[i].title.toUpperCase(), x + 14, y + 26, w - 28);
      g.fillStyle = '#ffd9a0';
      g.font = 'bold 40px "Segoe UI", Arial, sans-serif';
      g.fillText(main, x + 14, y + h * 0.48, w - 28);
      if (sub) {
        g.fillStyle = '#7fa0aa';
        g.font = '20px "Segoe UI", Arial, sans-serif';
        g.fillText(sub, x + 14, y + h * 0.7, w - 28);
      }
      if (n > 0) {
        const avail = w - 28;
        const step = n === 1 ? 0 : Math.min(30, avail / n);
        const pw = Math.max(4, Math.min(22, n === 1 ? 22 : step - Math.min(8, step * 0.28)));
        const used = pw + (n - 1) * step;
        const x0 = x + 14 + Math.max(0, (avail - used) * 0.5);
        for (let j = 0; j < n; j++) {
          g.fillStyle = j === k ? '#ffb347' : '#2c4650';
          g.fillRect(x0 + j * step, y + h - 26, pw, 10);
        }
      }
    });
    s.map.needsUpdate = true;
  }

  /** Skjermen man ser på (strålen fra kameraet mot platen), eller −1. */
  _aim() {
    const s = this.screen;
    if (!s) return -1;
    const cam = this.v.camera;
    const o = s.group.worldToLocal(cam.getWorldPosition(new THREE.Vector3()));
    if (Math.hypot(o.x, o.z) > DESK.REACH) return -1;
    const d = cam.getWorldDirection(new THREE.Vector3()).applyQuaternion(s.group.getWorldQuaternion(new THREE.Quaternion()).invert());
    const n = new THREE.Vector3(0, Math.cos(PANEL.tilt), Math.sin(PANEL.tilt));
    const p0 = new THREE.Vector3(0, PANEL.top, 0.02);
    const den = d.dot(n);
    if (den >= -1e-4) return -1; // ser ikke mot platen
    const hit = o.clone().addScaledVector(d, p0.clone().sub(o).dot(n) / den).sub(p0);
    const u = hit.x / PANEL.w + 0.5; // 0 til venstre, 1 til høyre
    const v = hit.dot(new THREE.Vector3(0, Math.sin(PANEL.tilt), -Math.cos(PANEL.tilt))) / PANEL.d + 0.5; // 0 nærmest, 1 bakerst
    if (u < 0 || u > 1 || v < 0 || v > 1) return -1;
    return (DESK.ROWS - 1 - Math.min(DESK.ROWS - 1, Math.floor(v * DESK.ROWS))) * DESK.COLS + Math.min(DESK.COLS - 1, Math.floor(u * DESK.COLS));
  }

  /** Hver ramme: hvilken skjerm man ser på (rammen rundt den lyser), og skjermene på nytt om noe er endret. */
  update() {
    this.aimed = this._aim();
    this.draw();
  }

  prompt() {
    const sec = this.sections[this.aimed];
    return sec ? `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} ${sec.hint()}` : null;
  }

  use() {
    const sec = this.sections[this.aimed];
    if (!sec) return false;
    sec.press();
    this.draw();
    if (this.v.walk.sound) this.v.audio.shutter?.(); // klikket i bryteren
    return true;
  }
}
