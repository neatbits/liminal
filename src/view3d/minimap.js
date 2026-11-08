// Kartet nede til høyre i Noclip: det man har sett (world/discover.js) i områdene rundt seg, med nord opp og en pil der
// man står og ser. Områdene henger sammen over skjøtene (view3d/zones.js), så kartet gjør det også: skjøtene er stiplede
// streker med nivået over hvert område, og nederst står hvor dypt man er (nivå, meter innover og det dypeste i forsøket).
// Brev man har sett (gen/letters.js), er små hvite ark. M (eller et trykk på kartet på berøringsskjerm) gjør det stort midt
// på skjermen; der zoomer rullehjulet (eller to fingre), og gåtastene, musa eller en finger flytter kartet i stedet for gåeren
// (steer, view3d/walkmode.js). Mellomrom: tilbake dit man står.
import { reveal, seenWall } from '../world/discover.js';
import { cellHeights } from '../world/lighting.js';
import { seamEast } from '../gen/zones.js';
import { LETTER } from '../gen/letters.js';

const SIZES = { small: [168, 4], big: [560, 6] }; // px, px per meter (stort: ca. 90 m på tvers)
const ZOOM = [2, 16]; // px per meter på det store kartet (ca. 280 m til 35 m på tvers)
const EVERY = 0.2; // s mellom hver gang man ser seg rundt
const REDRAW = 1 / 15; // s mellom hver tegning (det store kartet har mange ruter)
const PAN = 400; // m: så langt kan det store kartet flyttes bort fra der man står
const PAN_SPEED = [360, 900]; // px/s med gåtastene (gå, løp)
const TAP = 8; // px: kortere enn dette er et trykk, ikke et drag
const FLOOR = 'rgba(236, 226, 186, 0.78)';
const WALL = 'rgba(150, 132, 88, 0.95)'; // lysere enn bakgrunnen, mørkere enn gulvet
const INK = 'rgba(255, 246, 214, 0.9)';

export class Minimap {
  constructor(viewer) {
    this.v = viewer;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'hud-minimap';
    this.canvas.hidden = true;
    this.canvas.setAttribute('aria-hidden', 'true');
    viewer.hud.root.append(this.canvas);
    this.wait = 0;
    this.zoom = SIZES.big[1];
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
    this.canvas.width = this.canvas.height = SIZES[on ? 'big' : 'small'][0] * Math.min(2, window.devicePixelRatio || 1);
  }

  /** Stort eller lite. Returnerer false når kartet ikke vises (da betyr M lyden, som ellers). */
  toggle() {
    if (this.canvas.hidden) return false;
    this.setBig(!this.big);
    this.redraw = 0; // tegnes med en gang i den nye størrelsen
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
   * Hver ramme i gåmodus (view3d/walkmode.js): med det store kartet oppe flytter gåtastene og musa kartet, og gåeren står stille
   * (true). Musa drar kartet med seg; nord er opp, så framover er −z.
   */
  steer(dt, input) {
    if (this.canvas.hidden || !this.big) return false;
    const [lx, ly] = input.consumeLook();
    const css = SIZES.big[0] / (this.canvas.clientWidth || SIZES.big[0]); // musa i skjermpunkter, kartet i sine
    const speed = PAN_SPEED[input.running ? 1 : 0] * dt;
    this.panBy((input.strafe * speed - lx * css) / this.zoom, (-input.forward * speed - ly * css) / this.zoom);
    if (input.jumping && (this.pan[0] || this.pan[1])) {
      this.pan = [0, 0];
      this.redraw = 0;
    }
    return true;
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
        const css = SIZES.big[0] / (c.clientWidth || SIZES.big[0]);
        this.panBy((-dx * css) / this.zoom, (-dy * css) / this.zoom);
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
      reveal(zone.level, zone.seen, w.x, w.z, zone.heights);
    }
    if ((this.redraw = (this.redraw ?? 0) - dt) > 0) return;
    this.redraw = REDRAW;
    this.draw(zones, w, info);
  }

  draw(zones, w, info) {
    const SIZE = SIZES[this.big ? 'big' : 'small'][0];
    const SCALE = this.big ? this.zoom : SIZES.small[1];
    const g = this.canvas.getContext('2d');
    const k = this.canvas.width / SIZE;
    const half = SIZE / 2;
    const reach = half / SCALE + 1;
    const [cx, cz] = this.big ? [w.x + this.pan[0], w.z + this.pan[1]] : [w.x, w.z]; // midten av kartet
    const sx = (x) => half + (x - cx) * SCALE, sz = (z) => half + (z - cz) * SCALE;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, SIZE, SIZE);
    zones.list.forEach((zone) => {
      if (!zone?.seen || !zone.offset) return;
      const { level, seen } = zone;
      const [ox, oz] = zone.offset;
      const x0 = Math.max(0, Math.floor(cx - ox - reach)), x1 = Math.min(level.w - 1, Math.ceil(cx - ox + reach));
      const z0 = Math.max(0, Math.floor(cz - oz - reach)), z1 = Math.min(level.h - 1, Math.ceil(cz - oz + reach));
      for (let z = z0; z <= z1; z++) {
        for (let x = x0; x <= x1; x++) {
          const open = seen[z * level.w + x];
          if (!open && !seenWall(level, seen, x, z)) continue;
          g.fillStyle = open ? FLOOR : WALL;
          g.fillRect(sx(ox + x), sz(oz + z), SCALE + 0.5, SCALE + 0.5);
        }
      }
      // Brev man har sett: et lite hvitt ark med mørk kant.
      for (const o of level.objects) {
        if (o.id !== LETTER.ID || o.taken || !seen[o.z * level.w + o.x]) continue;
        const s = Math.max(4, SCALE * 0.9);
        g.fillStyle = '#fbfaf5';
        g.strokeStyle = 'rgba(40, 34, 20, 0.9)';
        g.lineWidth = 1;
        g.fillRect(sx(ox + o.x + 0.5) - s / 2, sz(oz + o.z + 0.5) - s * 0.65, s, s * 1.3);
        g.strokeRect(sx(ox + o.x + 0.5) - s / 2, sz(oz + o.z + 0.5) - s * 0.65, s, s * 1.3);
      }
    });
    this._depth(g, zones, SIZE, sx, info);
    // Pilen der man står: blikket er (−sin yaw, −cos yaw) i x/z. Er kartet flyttet så langt at man er utenfor, står den i kanten.
    let [px, pz] = [sx(w.x) - half, sz(w.z) - half];
    const far = Math.hypot(px, pz) / (half - 12);
    if (far > 1) [px, pz] = [px / far, pz / far];
    g.translate(half + px, half + pz);
    g.rotate(-w.yaw);
    g.fillStyle = '#c0392b';
    g.beginPath();
    g.moveTo(0, -7);
    g.lineTo(5, 5);
    g.lineTo(0, 2.5);
    g.lineTo(-5, 5);
    g.closePath();
    g.fill();
  }

  /** Skjøtene (stiplet), nivået over hvert område og hvor dypt man er, nederst. */
  _depth(g, zones, SIZE, sx, info) {
    g.save();
    g.font = `600 ${this.big ? 12 : 10}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.fillStyle = INK;
    g.strokeStyle = 'rgba(255, 246, 214, 0.45)';
    g.setLineDash([4, 4]);
    zones.list.forEach((zone, i) => {
      if (!zone?.offset) return;
      const east = sx(zone.offset[0] + seamEast(zone.level));
      if (east > 0 && east < SIZE && zones.list[i + 1]) {
        g.beginPath();
        g.moveTo(east, 0);
        g.lineTo(east, SIZE);
        g.stroke();
      }
      if (!this.big) return;
      // Kartet er rundt: nivåene står et stykke ned, der sirkelen er bred nok.
      const mid = Math.min(SIZE / 2 + 145, Math.max(SIZE / 2 - 145, sx(zone.offset[0] + zone.level.w / 2)));
      if (sx(zone.offset[0]) < SIZE && east > 0) g.fillText(`LEVEL ${i + 1}`, mid, 64);
    });
    g.setLineDash([]);
    const m = Math.round(info.distance ?? 0);
    const text = this.big ? `LEVEL ${info.depth} · ${m} m in · deepest: LEVEL ${info.best}` : `LEVEL ${info.depth} · ${m} m`;
    const y = SIZE - (this.big ? 58 : 24);
    g.fillStyle = 'rgba(10, 9, 6, 0.6)';
    const tw = g.measureText(text).width + 14;
    g.fillRect(SIZE / 2 - tw / 2, y - (this.big ? 14 : 12), tw, this.big ? 20 : 16);
    g.fillStyle = INK;
    g.fillText(text, SIZE / 2, y);
    if (this.big) {
      g.font = '500 11px system-ui, sans-serif';
      g.fillStyle = 'rgba(255, 246, 214, 0.55)';
      // To korte linjer: kartet er rundt og smalt nederst.
      const [a, b] = this.v.walk.session?.touch
        ? ['Drag to move · Pinch to zoom', 'Tap to close']
        : ['WASD or mouse to move · Scroll to zoom', 'Space: back to you · M to close'];
      g.fillText(a, SIZE / 2, SIZE - 38);
      g.fillText(b, SIZE / 2, SIZE - 24);
    }
    g.restore();
  }
}
