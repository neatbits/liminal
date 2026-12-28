// WebAudio-syntese for den generative ambient-musikken (core/harmonic-music.js).
// Én global 10-sekunders taktklokke for hele økten, myk crossfade mellom tema-familier,
// ni distinkte klangstemmer (pad, ep, bell, harp, organ, musicbox, synth, glass, drone),
// båndsvaj (wow) og varmt stereo-ekko som tilpasser seg rommets størrelse.
import { BAR_SECONDS, FAMILIES, familyForTheme, midiToHz, planBar } from '../core/harmonic-music.js';

const MASTER_LEVEL = 0.52;

const VOICES = {
  pad: { att: 2.3, rel: 2.6, partials: [[0.997, 1, 'triangle'], [1.003, 0.9, 'sine']] },
  ep: { att: 0.014, rel: 1.6, partials: [[1, 1, 'sine'], [2, 0.18, 'triangle'], [4, 0.04, 'sine']] },
  bell: { att: 0.012, rel: 2.4, partials: [[1, 1, 'sine'], [2, 0.28, 'sine'], [3, 0.09, 'sine']] },
  harp: { att: 0.01, rel: 1.5, partials: [[1, 1, 'triangle'], [2, 0.24, 'sine'], [3, 0.06, 'sine']] },
  organ: { att: 0.35, rel: 1.4, partials: [[1, 0.85, 'sine'], [2, 0.38, 'sine'], [3, 0.14, 'triangle']] },
  musicbox: { att: 0.005, rel: 1.9, partials: [[1, 1, 'sine'], [2.756, 0.22, 'sine'], [5.404, 0.06, 'sine']] },
  synth: { att: 0.06, rel: 1.35, partials: [[0.996, 0.55, 'sawtooth'], [1.004, 0.55, 'triangle'], [2, 0.12, 'sine']] },
  glass: { att: 1.4, rel: 2.8, partials: [[1, 0.9, 'sine'], [1.5, 0.26, 'sine'], [2.003, 0.18, 'sine']] },
  drone: { att: 2.8, rel: 3.2, partials: [[1, 1, 'sine'], [0.5, 0.42, 'sine'], [1.002, 0.3, 'triangle']] },
};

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
    this.lp.Q.value = 0.55;
    this.lp.connect(this.out);

    // Mykt stereo-ekko med romtilpasset forsinkelse og feedback per tema.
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
      this.delay.delayTime.setTargetAtTime(cfg.delay ?? 0.55, now, 1.8);
      this.fb.gain.setTargetAtTime(cfg.fb ?? 0.38, now, 1.4);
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
    const v = VOICES[ev.voice] ?? VOICES.ep;
    const stopAt = start + v.att + ev.dur + v.rel;

    for (const [ratio, level, type] of v.partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f * ratio;
      this.wowGain.connect(osc.detune);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol * level, start + v.att);
      g.gain.setTargetAtTime(0.0001, start + v.att + ev.dur * 0.55, v.rel * 0.45);
      osc.connect(g).connect(dest);
      osc.onended = () => {
        try { this.wowGain.disconnect(osc.detune); } catch { /* allerede frakoblet */ }
        osc.disconnect();
        g.disconnect();
        if (pan && ratio === v.partials[0][0]) pan.disconnect();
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
