// Ekstra lydeffekter for Pool Day: bølgemaskin-pling (to-toners hallklokke), badstuefres
// (vann på varme steiner), svikt i stupebrettet og plaststrimlene i svømmekanalen.
const TAU = Math.PI * 2;
const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));

/** Nostalgisk to-toners PA-pling (G4 → B4) med myk overtone og hallklang når bølgene slås på. */
export function waveChimeBuffer(ctx) {
  const rate = ctx.sampleRate;
  const len = 2.1;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  const notes = [
    { at: 0.0, f: 392.0, tau: 0.65, amp: 0.55 },
    { at: 0.36, f: 493.88, tau: 0.95, amp: 0.68 },
  ];
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    let v = 0;
    for (const n of notes) {
      if (t < n.at) continue;
      const u = t - n.at;
      const env = Math.min(1, u / 0.012) * decay(u, n.tau);
      // Varm klokketone: grunntone + myk oktav og svak tredje overtone for svømmehall-PA-følelse.
      v += (
        Math.sin(TAU * n.f * u) * 0.72 +
        Math.sin(TAU * n.f * 2 * u) * 0.20 * decay(u, n.tau * 0.45) +
        Math.sin(TAU * n.f * 3 * u) * 0.08 * decay(u, n.tau * 0.2)
      ) * env * n.amp;
    }
    d[i] = v * 0.65;
  }
  return buf;
}

/** Vann som øses på varme badstusteiner: skarpt damp-fres som dempes over ca. 3 sekunder + svak knitring. */
export function saunaHissBuffer(ctx) {
  const rate = ctx.sampleRate;
  const len = 3.2;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  let lp1 = 0, lp2 = 0, prev = 0;
  let s = 1337;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const n = rand() * 2 - 1;
    lp1 += 0.24 * (n - lp1);
    lp2 += 0.045 * (n - lp2);
    const hp = n - prev;
    prev = n;
    const burst = Math.min(1, t / 0.06) * decay(t, 0.85);
    const tail = Math.min(1, t / 0.25) * decay(t, 1.35);
    const crackle = rand() < 0.0025 * decay(t, 1.2) ? (rand() * 2 - 1) * 0.85 : 0;
    const hiss = (hp * 0.45 + (lp1 - lp2) * 1.6) * burst + (lp1 - lp2) * 0.65 * tail;
    d[i] = Math.max(-0.95, Math.min(0.95, (hiss + crackle) * 0.55));
  }
  return buf;
}

/** Svikt i stupebrettet: dyp, spenstig glassfiber-fjærlyd når man satser fra tuppen. */
export function springTwangBuffer(ctx) {
  const rate = ctx.sampleRate;
  const len = 0.72;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const f = 58 + 26 * Math.exp(-t / 0.14);
    phase += (TAU * f) / rate;
    const thump = Math.sin(TAU * 92 * t) * decay(t, 0.045) * 0.55;
    const boing = (Math.sin(phase) * 0.75 + Math.sin(phase * 2.02) * 0.25) * decay(t, 0.24);
    d[i] = (thump + boing) * 0.5;
  }
  return buf;
}

/** Mykt plaststrimmel-sus når man svømmer gjennom slusen til utebassenget. */
export function curtainBrushBuffer(ctx) {
  const rate = ctx.sampleRate;
  const len = 0.48;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  let lp = 0;
  let s = 9001;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const n = rand() * 2 - 1;
    lp += 0.14 * (n - lp);
    const env = Math.sin(Math.PI * (t / len)) ** 1.6;
    d[i] = lp * env * 0.55;
  }
  return buf;
}

export function waveChime(engine) {
  if (!engine?.ctx || !engine.graph) return;
  engine.waveChimeSound ??= waveChimeBuffer(engine.ctx);
  engine._oneShot(engine.waveChimeSound, 0.32, 1);
}

export function saunaHiss(engine) {
  if (!engine?.ctx || !engine.graph) return;
  engine.saunaHissSound ??= saunaHissBuffer(engine.ctx);
  engine._oneShot(engine.saunaHissSound, 0.52, 0.94 + Math.random() * 0.12);
}

export function springTwang(engine) {
  if (!engine?.ctx || !engine.graph) return;
  engine.springTwangSound ??= springTwangBuffer(engine.ctx);
  engine._oneShot(engine.springTwangSound, 0.42, 0.95 + Math.random() * 0.1);
}

export function curtainBrush(engine) {
  if (!engine?.ctx || !engine.graph) return;
  engine.curtainBrushSound ??= curtainBrushBuffer(engine.ctx);
  engine._oneShot(engine.curtainBrushSound, 0.24, 0.9 + Math.random() * 0.2);
}
