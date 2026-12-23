// WebAudio-syntese for den generative ambient-musikken (core/harmonic-music.js).
// Én global 10-sekunders taktklokke for hele økten, myk crossfade mellom tema-familier,
// subtil båndsvaj (wow) og varmt stereo-ekko. Styres av Music (audio/music.js).
import { BAR_SECONDS, FAMILIES, familyForTheme, midiToHz, planBar } from '../core/harmonic-music.js';

const MASTER_LEVEL = 0.52;

export class HarmonicMusic {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.enabled = false;
    this.volume = 0.8;
    this.overrideFamily = null;
    this.family = null;
    this.lastBar = -1;
    this.t0 = ctx.currentTime;

    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(destination);

    this.lp = ctx.createBiquadFilter();
    this.lp.type = 'lowpass';
    this.lp.frequency.value = 1000;
    this.lp.Q.value = 0.5;
    this.lp.connect(this.out);

    // Mykt stereo-ekko for romfølelse.
    this.echoSend = ctx.createGain();
    this.echoSend.gain.value = 0.35;
    this.delay = ctx.createDelay(1.5);
    this.delay.delayTime.value = 0.55;
    this.fb = ctx.createGain();
    this.fb.gain.value = 0.38;
    this.echoLp = ctx.createBiquadFilter();
    this.echoLp.type = 'lowpass';
    this.echoLp.frequency.value = 1800;
    this.lp.connect(this.echoSend);
    this.echoSend.connect(this.delay).connect(this.echoLp).connect(this.out);
    this.echoLp.connect(this.fb).connect(this.delay);

    // Langsom båndsvaj (LFO → detune i cents).
    this.wowGain = ctx.createGain();
    this.wowGain.gain.value = 8;
    this.lfo = ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.value = 0.17;
    this.lfo.connect(this.wowGain);
    this.lfo.start();
  }

  setState(on, volume = this.volume, overrideFamily = this.overrideFamily) {
    const wasOn = this.enabled;
    const prevOverride = this.overrideFamily;
    this.enabled = !!on;
    this.volume = Math.max(0, Math.min(1, Number(volume) || 0));
    this.overrideFamily = overrideFamily ?? null;
    // Umiddelbar musikalsk respons når musikken slås på eller når klangfarge byttes på kontrollbordet i Pool Day.
    if (this.enabled && (!wasOn || prevOverride !== this.overrideFamily)) {
      this.lastBar = -1;
      this.t0 = this.ctx.currentTime;
    }
    this._syncGain();
  }

  _syncGain(silent = false) {
    const target = !this.enabled || silent ? 0 : MASTER_LEVEL * this.volume;
    this.out.gain.setTargetAtTime(target, this.ctx.currentTime, 0.9);
  }

  /** Kalles jevnlig fra AudioEngine.update. Planlegger neste takt i forkant. */
  update(themeId, silent = false) {
    this._syncGain(silent);
    if (!this.enabled || silent) return;
    const fam = this.overrideFamily ?? familyForTheme(themeId);
    const now = this.ctx.currentTime;
    if (fam !== this.family) {
      this.family = fam;
      const cfg = FAMILIES[fam] ?? FAMILIES.backrooms;
      this.lp.frequency.setTargetAtTime(cfg.cutoff, now, 1.4);
      this.echoSend.gain.setTargetAtTime(cfg.echo, now, 1.4);
      this.wowGain.gain.setTargetAtTime(cfg.wow, now, 1.4);
    }
    const elapsed = Math.max(0, now - this.t0);
    const bar = Math.floor((elapsed + 0.35) / BAR_SECONDS);
    if (bar <= this.lastBar) return;
    this.lastBar = bar;
    const barStart = this.t0 + bar * BAR_SECONDS;
    const plan = planBar(this.family, bar);
    const cfg = FAMILIES[this.family] ?? FAMILIES.backrooms;
    for (const ev of plan.events) {
      const start = barStart + ev.offset;
      if (start < now - 0.15) continue;
      this._playNote(ev, Math.max(now + 0.02, start), cfg.gain);
    }
  }

  _playNote(ev, start, famGain) {
    const ctx = this.ctx;
    const f = midiToHz(ev.midi);
    const vol = ev.vol * famGain;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = Math.max(-0.85, Math.min(0.85, ev.pan));
      pan.connect(this.lp);
    }
    const dest = pan ?? this.lp;

    const partials = ev.voice === 'pad'
      ? [[0.997, 1, 'triangle'], [1.003, 0.9, 'sine']]
      : ev.voice === 'bell'
        ? [[1, 1, 'sine'], [2, 0.28, 'sine'], [3, 0.09, 'sine']]
        : ev.voice === 'harp'
          ? [[1, 1, 'triangle'], [2, 0.22, 'sine']]
          : [[1, 1, 'sine'], [2, 0.18, 'triangle'], [4, 0.04, 'sine']]; // ep

    const att = ev.voice === 'pad' ? 2.4 : 0.015;
    const rel = ev.voice === 'pad' ? 2.6 : ev.voice === 'bell' ? 2.2 : 1.5;
    const stopAt = start + att + ev.dur + rel;

    for (const [ratio, level, type] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f * ratio;
      this.wowGain.connect(osc.detune);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol * level, start + att);
      g.gain.setTargetAtTime(0.0001, start + att + ev.dur * 0.55, rel * 0.45);
      osc.connect(g).connect(dest);
      osc.onended = () => {
        try { this.wowGain.disconnect(osc.detune); } catch { /* allerede frakoblet */ }
        osc.disconnect();
        g.disconnect();
        if (pan && ratio === partials[0][0]) pan.disconnect();
      };
      osc.start(start);
      osc.stop(stopAt);
    }
  }

  dispose() {
    try { this.lfo.stop(); } catch { /* allerede stoppet */ }
    for (const n of [this.lfo, this.wowGain, this.echoSend, this.delay, this.fb, this.echoLp, this.lp, this.out]) {
      try { n.disconnect(); } catch { /* */ }
    }
  }
}
