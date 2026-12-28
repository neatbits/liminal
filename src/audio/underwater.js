// Dempet undervannslyd for AudioEngine: lavpassfilter på utgangen + lavt, rolig undervannssus og små bobler.
export class UnderwaterAudio {
  constructor(ctx, master, brown) {
    this.ctx = ctx;
    this.on = false;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 22000;
    this.filter.Q.value = 0.7;
    master.disconnect();
    master.connect(this.filter);
    this.filter.connect(ctx.destination);

    // Rolig, dypt undervannsbrus (koblet direkte til master så det følger volum/mute).
    this.bedFilter = ctx.createBiquadFilter();
    this.bedFilter.type = 'bandpass';
    this.bedFilter.frequency.value = 115;
    this.bedFilter.Q.value = 1.4;
    this.bedGain = ctx.createGain();
    this.bedGain.gain.value = 0;
    const src = ctx.createBufferSource();
    src.buffer = brown;
    src.loop = true;
    src.connect(this.bedFilter).connect(this.bedGain).connect(master);
    src.start();
    this._bubbleIn = 0.6;
  }

  set(on) {
    const next = Boolean(on);
    if (next === this.on) return;
    this.on = next;
    const now = this.ctx.currentTime;
    this.filter.frequency.setTargetAtTime(next ? 380 : 22000, now, 0.12);
    this.filter.Q.setTargetAtTime(next ? 1.5 : 0.7, now, 0.12);
    this.bedGain.gain.setTargetAtTime(next ? 0.24 : 0, now, 0.16);
    if (next) this._bubble(0.14);
  }

  tick(dt) {
    if (!this.on) return;
    this._bubbleIn -= dt;
    if (this._bubbleIn > 0) return;
    this._bubbleIn = 0.9 + Math.random() * 2.2;
    this._bubble(0.05 + Math.random() * 0.05);
  }

  _bubble(gain) {
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const f0 = 260 + Math.random() * 260;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * 2.1, now + 0.085);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g).connect(this.filter);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(now);
    osc.stop(now + 0.1);
  }
}
