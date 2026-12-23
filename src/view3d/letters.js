// Brevene i Noclip (gen/letters.js) i gåmodus: E ved et brev på gulvet plukker det opp og viser det som et ark midt på
// skjermen; E igjen (eller et par skritt unna) legger det bort. Hvilke man har plukket opp, lagres med en gang
// (loadRuns().noclip.letters), så telleren («12 letters») gjelder alle forsøk. Den sier ikke hvor mange det er: det får
// man vite av brevene selv, et godt stykke ut i historien. Brev nr. n hører til nivå n (forZone, gen/noclip-levels.js), og brevet
// blir borte fra veggen når man har tatt det – også om området bygges på nytt – men bare på denne turen: en ny tur (reset)
// henger alle brevene der igjen, så man kan lese dem i rekkefølge.
import { LETTER, LETTERS, letterText, pickedLetters, withLetter } from '../gen/letters.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { posed } from './pose-cache.js';
import { paperRustle } from '../audio/handling.js';

const CLOSE_AFTER = 2.2; // m man kan gå fra der man leste før arket legges bort

export class Letters {
  constructor(viewer) {
    this.v = viewer;
    this.picked = pickedLetters(loadRuns().noclip); // samlingen: alle man har funnet, på alle turer
    this.taken = new Set(); // tatt på denne turen: henger ikke på veggen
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

  /** Brevene man har, fra lagringen igjen (etter en testtur, view3d/noclip.js). */
  reload() {
    this.picked = pickedLetters(loadRuns().noclip);
  }

  get count() {
    return this.picked.size;
  }

  /** Nytt forsøk inn i områdene: brevene henger der igjen. */
  reset() {
    this.close();
    this.taken.clear();
  }

  /** Brevet område i (nivå i + 1) har, og om det er tatt på denne turen (view3d/zones.js, gen/zones.js makeZone). */
  forZone(i) {
    return i < LETTERS.length ? { letter: i, taken: this.taken.has(i) } : { letter: null };
  }

  /** Brevet innen rekkevidde i verdenen man går i: { o, index } eller null. */
  _near() {
    const walk = this.v.walk;
    const objects = walk.level?.objects ?? [];
    const { x, z } = walk.walker;
    let best = null;
    objects.forEach((o, index) => {
      if (o.id !== LETTER.ID || o.taken) return;
      const p = posed(walk.level, o);
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < LETTER.REACH && (!best || d < best.d)) best = { o, index, d };
    });
    return best;
  }

  prompt() {
    const use = this.v.walk.session.touch ? 'Tap Use to' : 'E –';
    if (this.open) return `${use} put the letter away`;
    const near = this._near();
    if (!near) return null;
    return this.picked.has(near.o.n) ? `${use} read again (collected)` : `${use} take the letter`;
  }

  /** E: legger bort arket man leser, eller plukker opp brevet foran seg. Returnerer true når E ble brukt. */
  use() {
    if (this.open) return this._rustle(false), this.close(), true;
    const near = this._near();
    if (!near) return false;
    const { o, index } = near;
    o.taken = true;
    const item = this.v.world?.objects?.items[index];
    if (item) item.visible = false;
    this.onTaken?.(o.n); // view3d/noclip.js: borte også om området bygges på nytt
    this.taken.add(o.n);
    const isNew = !this.picked.has(o.n);
    this.picked.add(o.n);
    if (isNew && !this.noSave) { // noSave: testtur (app/#noclip=57)
      const runs = loadRuns();
      saveRuns({ ...runs, noclip: withLetter(runs.noclip, o.n) });
    }
    this.show(o.n, isNew);
    this._rustle(true);
    return true;
  }

  /** Papirlyden når brevet foldes ut eller legges bort (audio/handling.js). */
  _rustle(open) {
    if (this.v.walk.sound && this.v.audio) paperRustle(this.v.audio, open);
  }

  show(n, isNew = true) {
    const w = this.v.walk.walker;
    this.open = { n, x: w.x, z: w.z };
    this.paper.replaceChildren(...letterText(n).split('\n').map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    }));
    const tag = isNew ? '' : ' · ✓ read before';
    this.foot.textContent = `${this.count} ${this.count === 1 ? 'letter' : 'letters'}${tag} · ${this.v.walk.session.touch ? 'Tap Use' : 'E'} to put it away`;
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
