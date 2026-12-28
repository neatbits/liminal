// Syntetiserte lyder for minigolfparken (view3d/minigolf-putter.js):
// rent metall/tre-tikk fra putteren, hul kopp-klonk når ballen går i hullet og varm 80-tallsklang ved hole-in-one / birdie.

function puttBuffer(ctx) {
  const rate = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.floor(rate * 0.11), rate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const click = (Math.random() * 2 - 1) * Math.exp(-t / 0.004) * 0.45;
    const body = Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-t / 0.012) * 0.55;
    const low = Math.sin(2 * Math.PI * 380 * t) * Math.exp(-t / 0.022) * 0.35;
    d[i] = Math.tanh((click + body + low) * 1.4) * 0.55;
  }
  return b;
}

function cupBuffer(ctx) {
  const rate = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.floor(rate * 0.42), rate);
  const d = b.getChannelData(0);
  const hits = [[0, 620, 0.7], [0.065, 510, 0.55], [0.14, 440, 0.4], [0.22, 390, 0.25]];
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    let v = 0;
    for (const [at, f, g] of hits) {
      if (t < at) continue;
      const u = t - at;
      v += (Math.sin(2 * Math.PI * f * u) * 0.65 + Math.sin(2 * Math.PI * f * 2.15 * u) * 0.25) * Math.exp(-u / 0.024) * g;
    }
    d[i] = Math.tanh(v * 1.1) * 0.6;
  }
  return b;
}

function chimeBuffer(ctx) {
  const rate = ctx.sampleRate;
  const b = ctx.createBuffer(1, Math.floor(rate * 0.9), rate);
  const d = b.getChannelData(0);
  const notes = [[0, 523.25], [0.11, 659.25], [0.22, 783.99], [0.33, 987.77]]; // Cmaj7 varm 80-talls feriepark-klang
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    let v = 0;
    for (const [at, f] of notes) {
      if (t < at) continue;
      const u = t - at;
      v += (Math.sin(2 * Math.PI * f * u) + 0.25 * Math.sin(2 * Math.PI * f * 2 * u)) * Math.exp(-u / 0.22) * 0.28;
    }
    d[i] = v;
  }
  return b;
}

/** Tikk fra putteren (power 0..1). */
export function playPutt(engine, power = 0.5) {
  if (!engine?.ctx || !engine.graph) return;
  engine._puttBuf ??= puttBuffer(engine.ctx);
  engine._oneShot(engine._puttBuf, 0.25 + 0.45 * Math.min(1, power), 0.92 + power * 0.18);
}

/** Hul kopp-klonk når ballen synker; celebr = true legger til en varm klang ved hole-in-one / birdie. */
export function playCup(engine, celebr = false) {
  if (!engine?.ctx || !engine.graph) return;
  engine._cupBuf ??= cupBuffer(engine.ctx);
  engine._oneShot(engine._cupBuf, 0.55, 0.96 + Math.random() * 0.08);
  if (celebr) {
    engine._golfChime ??= chimeBuffer(engine.ctx);
    engine._oneShot(engine._golfChime, 0.35, 1.0);
  }
}
