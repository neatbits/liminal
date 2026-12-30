// Rolig 80-talls analog synth-bakgrunn (Juno-106 / Vangelis / Cosmos-stemning) og myk romklang for introkassetten
// (speech/intro_tape.mp3). Syntetiseres rent i Web Audio uten ekstra lydfiler, og slås av sammen med kassetten.

// Drømmende 80-talls akkordprogresjon (Am9 → Fmaj7 → Cmaj7 → Em7) i Hz: [bass, akkordtoner…]
const CHORDS = [
  [110.0, 220.0, 261.63, 329.63, 493.88], // Am9
  [87.31, 174.61, 220.0, 261.63, 329.63], // Fmaj7
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj7/9
  [82.41, 196.0, 246.94, 293.66, 329.63], // Em7
];

/** Lager en varm, myk analog hall-romklang (ConvolverNode) til både stemme og 80-talls synth. */
export function createTapeReverb(ctx, seconds = 2.0, decay = 2.8) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const n = (Math.random() * 2 - 1) * env;
      lp += 0.22 * (n - lp); // varm mørk hale
      data[i] = lp * 0.55;
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = buf;
  return conv;
}

/**
 * Starter et varmt 80-talls synth-teppe (detunet Juno-pad + dyp sub + stille arpeggio-puls) som løper bak taleklippet.
 * Returnerer `{ stop() }`.
 */
export function startIntroSynth(ctx, dest, startTime, duration) {
  const total = duration + 3.2;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, startTime);
  master.gain.linearRampToValueAtTime(0.24, startTime + 2.2);
  master.gain.setValueAtTime(0.24, Math.max(startTime + 2.3, startTime + duration - 0.6));
  master.gain.linearRampToValueAtTime(0.0001, startTime + total);

  // Varmt, sakte pustende lavpassfilter (klassisk 80-talls analog pad).
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 780;
  lp.Q.value = 1.4;

  const lfo = ctx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 260;
  lfo.connect(lfoGain).connect(lp.frequency);

  const rev = createTapeReverb(ctx, 2.4, 2.4);
  const revGain = ctx.createGain();
  revGain.gain.value = 0.42;

  lp.connect(master);
  lp.connect(rev);
  rev.connect(revGain).connect(master);
  master.connect(dest);

  const oscs = [lfo];
  const nodes = [master, lp, lfo, lfoGain, rev, revGain];
  const chordDur = 4.5;
  const steps = Math.ceil(total / chordDur) + 1;

  for (let s = 0; s < steps; s++) {
    const t0 = startTime + s * chordDur;
    const t1 = Math.min(startTime + total + 0.2, t0 + chordDur + 0.9);
    if (t0 >= startTime + total) break;
    const [bass, ...notes] = CHORDS[s % CHORDS.length];

    // Varm sub-bass (sine)
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.value = bass;
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.0001, t0);
    subG.gain.linearRampToValueAtTime(0.28, t0 + 0.9);
    subG.gain.setValueAtTime(0.28, Math.max(t0 + 0.95, t1 - 1.1));
    subG.gain.linearRampToValueAtTime(0.0001, t1);
    sub.connect(subG).connect(lp);
    sub.start(t0);
    sub.stop(t1 + 0.05);
    oscs.push(sub);
    nodes.push(sub, subG);

    // Detunet dobbel saw/triangle pad-akkord
    for (const freq of notes) {
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = detune < 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = freq;
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.055, t0 + 1.1);
        g.gain.setValueAtTime(0.055, Math.max(t0 + 1.15, t1 - 1.2));
        g.gain.linearRampToValueAtTime(0.0001, t1);
        o.connect(g).connect(lp);
        o.start(t0);
        o.stop(t1 + 0.05);
        oscs.push(o);
        nodes.push(o, g);
      }
    }

    // Stille, drømmende 80-talls arpeggio-puls i bakgrunnen
    const arpStep = 0.5625;
    for (let k = 0; k < Math.floor(chordDur / arpStep); k++) {
      const at = t0 + k * arpStep;
      if (at >= startTime + total - 0.5) break;
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = notes[k % notes.length] * 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(0.032, at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.48);
      o.connect(g).connect(lp);
      o.start(at);
      o.stop(at + 0.52);
      oscs.push(o);
      nodes.push(o, g);
    }
  }

  lfo.start(startTime);
  lfo.stop(startTime + total + 0.1);

  return {
    stop() {
      for (const o of oscs) { try { o.stop(); } catch { /* ok */ } }
      for (const n of nodes) { try { n.disconnect(); } catch { /* ok */ } }
    },
  };
}
