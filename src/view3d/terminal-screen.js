// Levende 3D CRT-skjerm for DOS-terminalene på `pc` (retro_pc_with_screen.glb) og `laptop` (classic_laptop.glb):
// tegner en glødende fosfor-skjerm (768 × 640 CanvasTexture) millimeter-nøyaktig rett på modellens egen skjermflate,
// uten noen popup-dialog. Målene er målt direkte fra BakedScreen og classic_laptop_screen.
import * as THREE from 'three';
import { COLS, ROWS, PHOSPHOR } from '../core/terminal-dos.js';

/** Skjermflaten i gjenstandens lokale koordinater (m, forsiden mot +z, y fra modellens bunn): posisjon, mål, helling og øyeavstand. */
export const PC_SCREENS = Object.freeze({
  pc:     { x: 0.0555, y: 0.2600, z: 0.0916, w: 0.236, h: 0.206, tilt: 0.075, eyeOut: 0.255, eyeUp: 0.012 },
  laptop: { x: 0.0000, y: 0.1652, z: -0.1014, w: 0.214, h: 0.174, tilt: 0.000, eyeOut: 0.230, eyeUp: 0.006 },
});

const CW = 768;
const CH = 640;

export class TerminalScreen {
  /** @param id 'pc' | 'laptop' @param pose core/object-pose.js @param scale o.scale */
  constructor(id, pose, scale = 1) {
    this.spec = PC_SCREENS[id] ?? PC_SCREENS.pc;
    this.canvas = document.createElement('canvas');
    this.canvas.width = CW;
    this.canvas.height = CH;
    this.ctx = this.canvas.getContext('2d');
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.map.anisotropy = 4;

    const { x, y, z, w, h, tilt } = this.spec;
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this.map, toneMapped: false, fog: false }),
    );
    this.mesh.position.set(x, y, z);
    this.mesh.rotation.x = -tilt;

    this.group = new THREE.Group();
    this.group.name = 'terminalScreen';
    this.group.position.set(pose.x, pose.y, pose.z);
    this.group.rotation.y = (-pose.rot * Math.PI) / 2 + (pose.yaw ?? 0);
    this.group.scale.setScalar(scale);
    this.group.add(this.mesh);
    this._lastSig = '';
  }

  /** Øyepunkt og siktepunkt i verdensrommet for myk kamera-innzooming rett foran 3D-skjermen. */
  eyeAndTarget() {
    this.group.updateWorldMatrix(true, true);
    const { x, y, z, eyeOut, eyeUp } = this.spec;
    const target = this.group.localToWorld(new THREE.Vector3(x, y, z));
    const eye = this.group.localToWorld(new THREE.Vector3(x, y + eyeUp, z + eyeOut));
    return { eye, target };
  }

  /** Tegner DOS-økten (eller aktivt DOS-minispill) inn på 3D CRT-skjermen. */
  draw(session, time, power = 1) {
    const blink = Math.floor(time * 2.2) % 2 === 0;
    const view = session.viewLines();
    const sig = view.mode === 'app'
      ? `${session.color}|${view.sig}`
      : `${session.color}|${blink ? 1 : 0}|${view.scrolled ? 1 : 0}|${view.prompt}|${view.lines.length}|${view.lines.at(-1) ?? ''}|${session.scroll}`;
    this.mesh.material.color.setScalar(power);
    if (sig === this._lastSig) return;
    this._lastSig = sig;

    const g = this.ctx;
    const pal = PHOSPHOR[session.color] ?? PHOSPHOR.green;
    g.fillStyle = pal.bg;
    g.fillRect(0, 0, CW, CH);

    // Myk fosfor-glød i midten av bilderøret.
    const rad = g.createRadialGradient(CW * 0.5, CH * 0.5, 40, CW * 0.5, CH * 0.5, CW * 0.62);
    rad.addColorStop(0, pal.glow);
    rad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
    g.fillStyle = rad;
    g.fillRect(0, 0, CW, CH);

    // Topplinje på skjermen.
    g.fillStyle = pal.dim;
    g.fillRect(16, 14, CW - 32, 30);
    g.fillStyle = pal.bg;
    g.font = '700 18px Consolas, "Courier New", monospace';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(view.mode === 'app' ? view.title : 'MERIDIAN DOS v2.4 // SECTOR 0', 26, 29);
    g.textAlign = 'right';
    g.fillText(view.mode === 'app' ? view.right : (view.scrolled ? 'SCROLLED (PgDn)' : 'HELP · MANUAL · ESC'), CW - 26, 29);

    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.font = '600 20px Consolas, "Courier New", monospace';
    const x0 = 24, y0 = 56, lh = 25;

    if (view.mode === 'app') {
      const cw = g.measureText('M').width;
      const colorFor = (t) => (t === 'hi' ? pal.hi : t === 'dim' ? pal.dim : pal.fg);
      const ax0 = Math.max(24, Math.floor((CW - 58 * cw) * 0.5));
      view.rows.forEach((row, i) => {
        const y = y0 + i * lh;
        if (!row.spans?.length && !row.text.startsWith('|')) {
          g.fillStyle = colorFor(row.tone);
          g.fillText(row.text, ax0, y);
          return;
        }
        // Tegn tegn-for-tegn i eksakt rutenett så Unicode-ikoner (◆, ★, ►, ═) aldri forskyver rammen!
        const hiMap = row.spans?.length ? new Map(row.spans.map(([col, , tone]) => [col, tone])) : null;
        const chars = [...row.text];
        for (let c = 0; c < chars.length; c++) {
          const ch = chars[c];
          if (ch === ' ') continue;
          g.fillStyle = colorFor(hiMap?.get(c) ?? row.tone);
          g.fillText(ch, ax0 + c * cw, y);
        }
      });
    } else {
      view.lines.forEach((line, i) => {
        g.fillStyle = line.startsWith('***') || line.startsWith('MERIDIAN') ? pal.hi : line.startsWith('C:\\') ? pal.dim : pal.fg;
        g.fillText(line.slice(0, COLS + 2), x0, y0 + i * lh);
      });
      const py = y0 + Math.min(ROWS - 1, view.lines.length) * lh + 4;
      g.fillStyle = pal.hi;
      g.fillText(`${view.prompt}${blink ? '█' : ''}`, x0, py);
    }

    // Diskrete CRT-skannelinjer og mørk rammeskygge ytterst mot glasskanten.
    g.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < CH; y += 4) g.fillRect(0, y, CW, 1);
    g.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    g.lineWidth = 14;
    g.strokeRect(4, 4, CW - 8, CH - 8);

    this.map.needsUpdate = true;
  }

  dispose() {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.map.dispose();
  }
}
