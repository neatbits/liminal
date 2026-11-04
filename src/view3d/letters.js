// Brevene i Noclip (gen/letters.js) i gåmodus: E ved et brev på gulvet plukker det opp og viser det som et ark midt på
// skjermen; E igjen (eller et par skritt unna) legger det bort. Hvilke man har plukket opp, lagres med en gang
// (loadRuns().noclip.letters), så telleren («12 letters») gjelder alle forsøk. Den sier ikke hvor mange det er: det får
// man vite av brevene selv, et godt stykke ut i historien. Hvert område spør hvilket brev det skal ha
// (forZone), og brevet blir borte fra gulvet når man har tatt det – også om området bygges på nytt.
import { LETTER, letterText, nextLetter, pickedLetters, withLetter } from '../gen/letters.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { objectPose } from '../core/objects.js';

const CLOSE_AFTER = 2.2; // m man kan gå fra der man leste før arket legges bort

export class Letters {
  constructor(viewer) {
    this.v = viewer;
    this.picked = pickedLetters(loadRuns().noclip);
    this.placed = new Set(); // lagt ut i dette forsøket, ikke plukket opp
    this.zones = new Map(); // områdets nummer → brevet (eller null)
    this.open = null; // { n, x, z } mens man leser
    this.el = document.createElement('div');
    this.el.className = 'hud-letter';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-label', 'Letter');
    this.paper = document.createElement('div');
    this.paper.className = 'hud-letter-paper';
    this.foot = document.createElement('div');
    this.foot.className = 'hud-letter-foot';
    this.el.append(this.paper, this.foot);
    viewer.hud.root.append(this.el);
  }

  get count() {
    return this.picked.size;
  }

  /** Nytt forsøk inn i områdene (gen/zones.js får nye frø): brevene som lå ute, kan legges ut igjen. */
  reset() {
    this.close();
    this.placed.clear();
    this.zones.clear();
  }

  /** Brevet område i skal ha (view3d/zones.js spør én gang per område). */
  forZone(i) {
    if (!this.zones.has(i)) {
      const n = nextLetter(Math.random, { picked: this.picked, placed: this.placed, first: i === 0 });
      if (n !== null) this.placed.add(n);
      this.zones.set(i, n);
    }
    return this.zones.get(i);
  }

  /** Brevet innen rekkevidde i verdenen man går i: { o, index } eller null. */
  _near() {
    const walk = this.v.walk;
    const objects = walk.level?.objects ?? [];
    const { x, z } = walk.walker;
    let best = null;
    objects.forEach((o, index) => {
      if (o.id !== LETTER.ID || o.taken) return;
      const p = objectPose(walk.level, o);
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < LETTER.REACH && (!best || d < best.d)) best = { o, index, d };
    });
    return best;
  }

  prompt() {
    if (this.open) return `${this.v.walk.session.touch ? 'Tap Use to' : 'E –'} put the letter away`;
    return this._near() ? `${this.v.walk.session.touch ? 'Tap Use to' : 'E –'} pick up the letter` : null;
  }

  /** E: legger bort arket man leser, eller plukker opp brevet foran seg. Returnerer true når E ble brukt. */
  use() {
    if (this.open) return this.close(), true;
    const near = this._near();
    if (!near) return false;
    const { o, index } = near;
    o.taken = true;
    const item = this.v.world?.objects?.items[index];
    if (item) item.visible = false;
    this.onTaken?.(o.n); // view3d/noclip.js: borte også om området bygges på nytt
    const isNew = !this.picked.has(o.n);
    this.picked.add(o.n);
    this.placed.delete(o.n);
    if (isNew) {
      const runs = loadRuns();
      saveRuns({ ...runs, noclip: withLetter(runs.noclip, o.n) });
    }
    this.show(o.n);
    return true;
  }

  show(n) {
    const w = this.v.walk.walker;
    this.open = { n, x: w.x, z: w.z };
    this.paper.replaceChildren(...letterText(n).split('\n').map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    }));
    this.foot.textContent = `${this.count} ${this.count === 1 ? 'letter' : 'letters'} ·${this.v.walk.session.touch ? 'Tap Use' : 'E'} to put it away`;
    this.el.hidden = false;
  }

  close() {
    this.open = null;
    this.el.hidden = true;
  }

  /** Hver ramme: arket legges bort når man går fra det. */
  update() {
    if (!this.open) return;
    const w = this.v.walk.walker;
    if (!this.v.walk.active || Math.hypot(w.x - this.open.x, w.z - this.open.z) > CLOSE_AFTER) this.close();
  }
}
