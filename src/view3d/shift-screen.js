// Teksten på TV-en i vaktrommet i Night Shift (view3d/shift-run.js): når man har zoomet inn til den (view3d/shift-monitor.js), står
// kameraets navn, REC, tidsstempelet og meldingene på glasset, med linjer over, og hva tastene gjør nederst på skjermen; ellers bare
// klokka i hjørnet. Bare DOM (styles/shift.css).
const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text ?? '' });

export class ShiftScreen {
  /** @param hud view3d/hud.js (elementene legges i hud.root, så de er med i fullskjerm) */
  constructor(hud) {
    this.root = el('div', 'shift-screen');
    this.feed = el('div', 'shift-feed');
    this.label = el('div', 'shift-label');
    this.rec = el('div', 'shift-rec', '● REC');
    this.stamp = el('div', 'shift-stamp');
    this.status = el('div', 'shift-status');
    this.keys = el('div', 'shift-keys');
    this.clock = el('div', 'shift-clock');
    this.feed.append(this.label, this.rec, this.stamp, this.status);
    this.root.append(this.feed, this.keys, this.clock);
    this.root.hidden = true;
    hud.root.append(this.root);
  }

  show(on) {
    this.root.hidden = !on;
  }

  /**
   * @param s { monitor, glass ({ x, y, w, h } i px: glasset på TV-en, når man er inne), cam (navnet), index, time ('02:14 AM'), night,
   *   status (tekst om lyden) }
   */
  update(s) {
    this.root.classList.toggle('on-monitor', s.monitor);
    this.feed.hidden = !s.glass;
    this.keys.hidden = !s.monitor;
    this.clock.textContent = `Night ${s.night} · ${s.time}`;
    if (!s.monitor) return;
    this.keys.textContent = '← → camera · L make a noise there to draw it away · Space back to the room';
    if (!s.glass) return;
    Object.assign(this.feed.style, { left: `${s.glass.x}px`, top: `${s.glass.y}px`, width: `${s.glass.w}px`, height: `${s.glass.h}px`,
      fontSize: `${Math.max(12, Math.round(s.glass.h / 22))}px` });
    this.label.textContent = `CAM ${String(s.index + 1).padStart(2, '0')} · ${s.cam}`;
    this.stamp.textContent = s.time;
    this.status.textContent = s.status ?? '';
  }

  /** Ny kamerastilling: et kort blaff av støy. */
  cut() {
    this.feed.classList.remove('cut');
    void this.feed.offsetWidth;
    this.feed.classList.add('cut');
  }

  dispose() {
    this.root.remove();
  }
}
