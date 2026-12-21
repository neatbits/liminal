// Utendørs lydbilde for den tomme betongbyen (audio/ambient.js):
// - Lav, hul høydevind som suser mellom betongfasadene (åpner seg ute på terrasser/balkonger/gata,
//   dempes bak vindusglass når man står nær et yttervindu).
// - Fjern, dump ventilasjonsdur fra kjøletårn og takmaskineri.
// - Svært sjelden fjern metallklang / vaier som slår mot en fasade (kun når man er ute i lufta).
import { skyCell } from '../core/sky-cells.js';
import { looksOut } from '../world/city-around.js';

/** Hul byvind: myk brun/rosa støy med sakte vindkast. */
function cityWindBuffer(ctx) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 7);
  const b = ctx.createBuffer(1, len, sr);
  const d = b.getChannelData(0);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const white = Math.random() * 2 - 1;
    lp1 += 0.035 * (white - lp1);
    lp2 += 0.14 * (white - lp2);
    const gust = 0.65 + 0.35 * Math.sin((t / 7) * Math.PI * 2) * Math.cos((t / 7) * Math.PI * 4 + 0.8);
    // Myk overgang ved løkkekanten for sømløs avspilling.
    d[i] = (lp1 * 0.72 + (lp2 - lp1) * 0.45) * gust;
  }
  return b;
}

/** Fjern, dump ventilasjons- og kjøletårndur fra takene rundt. */
function hvacBuffer(ctx) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * 5);
  const b = ctx.createBuffer(1, len, sr);
  const d = b.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    lp += 0.015 * (Math.random() * 2 - 1 - lp);
    const hum = Math.sin(2 * Math.PI * 58 * t) * 0.28 + Math.sin(2 * Math.PI * 116 * t + 0.4) * 0.12;
    d[i] = hum + lp * 0.55;
  }
  return b;
}

/** Sjelden fjern metallklang (løs vaier / bjelke mot betongfasade i vinden). */
function playDistantClank(engine, bus) {
  const { ctx } = engine;
  if (!ctx || !bus) return;
  const now = ctx.currentTime;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.042, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
  const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (pan) {
    pan.pan.value = (Math.random() - 0.5) * 1.6;
    gain.connect(pan).connect(bus);
  } else {
    gain.connect(bus);
  }
  const base = 260 + Math.random() * 140;
  for (const [ratio, amp] of [[1, 0.5], [1.74, 0.32], [2.87, 0.18]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base * ratio, now);
    g.gain.value = amp;
    osc.connect(g).connect(gain);
    osc.start(now);
    osc.stop(now + 1.2);
  }
}

export class CityAmbience {
  constructor(ambient) {
    this.a = ambient;
    this.wind = null;
    this.hvac = null;
    this.clankIn = 18 + Math.random() * 22;
  }

  /** Hvor mye man hører byen akkurat her (0 = inne uten by, ~0,25 ved yttervindu, 1 = ute under åpen himmel). */
  _exposure(l) {
    const { level } = l;
    if (!level) return 0;
    const hasCity = Boolean(level.flight) || looksOut(level);
    if (!hasCity) return 0;
    const cx = Math.floor(l.x);
    const cz = Math.floor(l.z);
    if (cx >= 0 && cx < level.w && cz >= 0 && cz < level.h && skyCell(level, cz * level.w + cx)) return 1;
    let dw = Infinity;
    for (const w of l.windows ?? []) dw = Math.min(dw, Math.hypot(w.x + 0.5 - l.x, w.z + 0.5 - l.z));
    return Number.isFinite(dw) && dw < 8 ? 0.26 / (1 + dw * dw * 0.14) : 0;
  }

  update(dt, l, masterLevel) {
    const exp = this._exposure(l);
    if (exp <= 0.01 && !this.wind) return;
    const { ctx } = this.a.e;
    if (!this.wind && exp > 0.01) {
      this.wind = this.a._chain(cityWindBuffer(ctx));
      this.hvac = this.a._chain(hvacBuffer(ctx));
    }
    const now = ctx.currentTime;
    const outdoor = exp > 0.5;
    this.wind.lp.frequency.setTargetAtTime(outdoor ? 1350 : 320, now, 0.6);
    this.wind.gain.gain.setTargetAtTime(exp * masterLevel * 0.17, now, 0.8);
    this.hvac.lp.frequency.setTargetAtTime(outdoor ? 380 : 170, now, 0.8);
    this.hvac.gain.gain.setTargetAtTime(exp * masterLevel * 0.048, now, 1.0);
    if (outdoor && masterLevel > 0.2) {
      this.clankIn -= dt;
      if (this.clankIn <= 0) {
        this.clankIn = 24 + Math.random() * 28;
        playDistantClank(this.a.e, this.a.g.stepBus);
      }
    }
  }
}
