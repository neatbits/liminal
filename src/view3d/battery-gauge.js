// Batterimåleren i The Descent: alltid nede til venstre mens man går, med streker, prosent og om lykten er på. Gul når det
// begynner å bli lite, rød og blinkende når det nesten er tomt, og et blink når man finner et batteri. Hva den viser, regnes ut
// i gen/descent.js (batteryGauge); stilen i styles/hud-battery.css.
import { GAUGE, batteryGauge } from '../gen/descent.js';

export class BatteryGauge {
  /** @param hud view3d/hud.js: måleren legges under overgangene (svart, tittel), så den forsvinner med bildet. */
  constructor(hud) {
    this.el = document.createElement('div');
    this.el.className = 'hud-battery';
    this.el.hidden = true;
    this.el.setAttribute('aria-hidden', 'true');
    const cell = document.createElement('div');
    cell.className = 'hud-battery-cell';
    this.bars = Array.from({ length: GAUGE.BARS }, () => cell.appendChild(document.createElement('i')));
    this.text = document.createElement('span');
    this.text.className = 'hud-battery-text';
    const beam = document.createElement('b');
    beam.className = 'hud-battery-beam'; // lykten på eller av
    this.el.append(beam, cell, this.text);
    hud.root.insertBefore(this.el, hud.black);
    this.shown = null;
  }

  /** Hver ramme: batteriet (0–1) og om lykten er på. Endrer bare siden når noe faktisk har endret seg. */
  show(battery, on) {
    const g = batteryGauge(battery);
    const key = `${g.percent}|${g.bars}|${g.state}|${on}`;
    if (key === this.shown) return;
    this.shown = key;
    this.el.hidden = false;
    this.bars.forEach((bar, k) => bar.classList.toggle('gone', k >= g.bars));
    this.text.textContent = `${g.percent}%`;
    for (const s of ['ok', 'low', 'critical', 'empty']) this.el.classList.toggle(s, s === g.state);
    this.el.classList.toggle('on', on);
  }

  /** Et batteri er funnet: måleren blinker opp. */
  charged() {
    this.el.classList.remove('charged');
    void this.el.offsetWidth;
    this.el.classList.add('charged');
  }

  hide() {
    this.el.hidden = true;
    this.shown = null;
  }
}
