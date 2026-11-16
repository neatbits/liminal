// Kartet i Noclip: det man har sett (world/discover.js) i områdene rundt seg, med nord opp og en pil der man står og ser.
// Områdene henger sammen over skjøtene (view3d/zones.js), så kartet gjør det også: skjøtene er stiplede streker med nivået over
// hvert område. Lite og rundt nede til høyre; M (eller Tab, eller et trykk på berøringsskjerm) gjør det stort over nesten hele
// skjermen. Man går og ser seg rundt som vanlig med det store kartet oppe – det følger med. Rullehjulet (to fingre) zoomer, og med
// høyre museknapp holdt nede (én finger) flytter musa kartet i stedet for blikket; går man videre, glir kartet tilbake dit man
// står. Tegningen: view3d/minimap-draw.js.
import { reveal } from '../world/discover.js';
import { cellHeights } from '../world/lighting.js';
import { noclipName } from '../gen/noclip-names.js';
import { drawMap } from './minimap-draw.js';

const SMALL = [168, 4]; // px, px per meter
const BIG_ZOOM = 6; // px per meter når det store kartet åpnes
const ZOOM = [1.5, 18]; // px per meter på det store kartet
const EVERY = 0.2; // s mellom hver gang man ser seg rundt
const REDRAW = 1 / 20; // s mellom hver tegning
const PAN = 400; // m: så langt kan det store kartet flyttes bort fra der man står
const HOME = 3; // per sekund: så fort kartet glir tilbake når man går
const TAP = 8; // px: kortere enn dette er et trykk, ikke et drag

export class Minimap {
  constructor(viewer) {
    this.v = viewer;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'hud-minimap';
    this.canvas.hidden = true;
    this.canvas.setAttribute('aria-hidden', 'true');
    viewer.hud.root.append(this.canvas);
    this.wait = 0;
    this.zoom = BIG_ZOOM;
    this.pan = [0, 0]; // m fra der man står til midten av det store kartet
    this._touch(); // berøring (pekeren er låst på PC)
    viewer.walk.steer = (dt, input) => this.steer(dt, input);
    // Rullehjulet zoomer det store kartet (også med låst peker: hendelsen går til vinduet).
    window.addEventListener('wheel', (e) => {
      if (this.canvas.hidden || !this.big) return;
      e.preventDefault();
      this.zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2);
    }, { passive: false });
    this.setBig(false);
  }

  show(on) {
    this.canvas.hidden = !on;
    if (!on) this.setBig(false);
  }

  setBig(on) {
    this.big = on;
    this.pan = [0, 0]; // åpnes alltid der man står
    this.canvas.classList.toggle('big', on);
    this.redraw = 0;
  }

  /** Stort eller lite. Returnerer false når kartet ikke vises (da betyr M lyden, som ellers). */
  toggle() {
    if (this.canvas.hidden) return false;
    this.setBig(!this.big);
    return true;
  }

  /** Nærmere (f > 1) eller lenger unna på det store kartet. */
  zoomBy(f) {
    this.zoom = Math.min(ZOOM[1], Math.max(ZOOM[0], this.zoom * f));
    this.redraw = 0;
  }

  /** Flytter midten av det store kartet (m). */
  panBy(dx, dz) {
    if (!dx && !dz) return;
    this.pan = [this.pan[0] + dx, this.pan[1] + dz].map((p) => Math.min(PAN, Math.max(-PAN, p)));
    this.redraw = 0;
  }

  /**
   * Hver ramme i gåmodus (view3d/walkmode.js). Man går som vanlig med kartet oppe (false); med høyre museknapp nede tar kartet
   * musa (blikket står stille) og drar kartet med seg. Går man, glir kartet tilbake dit man står.
   */
  steer(dt, input) {
    if (this.canvas.hidden || !this.big) return false;
    if (input.secondary) {
      const [lx, ly] = input.consumeLook();
      this.panBy(-lx / this.zoom, -ly / this.zoom);
    } else if ((input.forward || input.strafe) && (this.pan[0] || this.pan[1])) {
      const keep = Math.exp(-HOME * dt);
      this.pan = this.pan.map((p) => (Math.abs(p * keep) < 0.05 ? 0 : p * keep));
      this.redraw = 0;
    }
    return false;
  }

  /** Berøring: et trykk gjør kartet stort eller lite; på det store drar én finger kartet, og to zoomer. */
  _touch() {
    const c = this.canvas;
    const down = new Map(); // pointerId → { x, y, x0, y0 }
    let moved = false;
    let spread = 0;
    const gap = () => {
      const [a, b] = [...down.values()];
      return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };
    c.addEventListener('pointerdown', (e) => {
      if (!down.size) moved = false;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
      spread = gap();
      c.setPointerCapture?.(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      const p = down.get(e.pointerId);
      if (!p || !this.big) return;
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      Object.assign(p, { x: e.clientX, y: e.clientY });
      if (down.size > 1) {
        const s = gap();
        if (spread && s) this.zoomBy(s / spread);
        spread = s;
        moved = true;
      } else if (moved || Math.hypot(p.x - p.x0, p.y - p.y0) > TAP) {
        moved = true;
        this.panBy(-dx / this.zoom, -dy / this.zoom);
      }
    });
    const up = (e) => {
      if (!down.delete(e.pointerId)) return;
      spread = gap();
      if (!down.size && !moved && e.type === 'pointerup') this.toggle();
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  }

  /** Hver ramme mens man er inne: ser seg rundt (av og til) og tegner. info: { depth, best, distance } */
  update(dt, zones, info = {}) {
    const zone = zones.zone;
    if (!zone) return this.show(false);
    this.show(true);
    const w = this.v.walk.walker;
    zone.seen ??= new Uint8Array(zone.level.w * zone.level.h);
    zone.heights ??= cellHeights(zone.level);
    if ((this.wait -= dt) <= 0) {
      this.wait = EVERY;
      if (reveal(zone.level, zone.seen, w.x, w.z, zone.heights, undefined, w.floorY)) zone.mapDirty = true; // bildet av området tegnes på nytt
    }
    if ((this.redraw = (this.redraw ?? 0) - dt) > 0) return;
    this.redraw = REDRAW;
    this.draw(zones, w, info);
  }

  draw(zones, w, info) {
    // Størrelsen følger stilarket (det store kartet følger vinduet); lerretet i skjermens oppløsning.
    const [W, H] = [this.canvas.clientWidth || SMALL[0], this.canvas.clientHeight || SMALL[0]];
    const k = Math.min(2, window.devicePixelRatio || 1);
    if (this.canvas.width !== Math.round(W * k) || this.canvas.height !== Math.round(H * k)) {
      [this.canvas.width, this.canvas.height] = [Math.round(W * k), Math.round(H * k)];
    }
    const g = this.canvas.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0);
    const name = zones.zone?.store ? null : noclipName(info.depth);
    drawMap(g, {
      W, H, zones, walker: w, big: this.big, touch: !!this.v.walk.session?.touch,
      scale: this.big ? this.zoom : SMALL[1],
      center: this.big ? [w.x + this.pan[0], w.z + this.pan[1]] : [w.x, w.z],
      info: { ...info, name },
    });
  }
}
