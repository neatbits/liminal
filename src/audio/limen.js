// Syntetiserte lyder for brettspillet LIMEN: marmor-mot-tre klakk, flipp-klikk,
// dyp liminal summing når Sømmen flytter seg ved slag, sjakk-varsel og seier/tap-akkord.
const TAU = Math.PI * 2;
const decay = (t, tau) => (t < 0 ? 0 : Math.exp(-t / tau));

function makeBuffer(ctx, kind) {
  const rate = ctx.sampleRate;
  const len = kind === 'win' || kind === 'loss' ? 1.5 : kind === 'sense' ? 1.25 : kind === 'phase' ? 0.65 : kind === 'seam' ? 0.55 : kind === 'check' ? 0.45 : 0.16;
  const buf = ctx.createBuffer(1, Math.floor(rate * len), rate);
  const d = buf.getChannelData(0);
  let lp = 0, s = 7331;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);

  for (let i = 0; i < d.length; i++) {
    const t = i / rate;
    const n = rand() * 2 - 1;
    lp += 0.18 * (n - lp);
    if (kind === 'move') {
      // Skarp marmor-brikke som settes ned på valnøttbordet + lite flipp-klikk.
      const knock = (Math.sin(TAU * 280 * t) * 0.55 + Math.sin(TAU * 690 * t) * 0.35 + lp * 0.7) * decay(t, 0.018);
      const flip = t > 0.032 ? Math.sin(TAU * 1350 * (t - 0.032)) * decay(t - 0.032, 0.012) * 0.25 : 0;
      d[i] = (knock + flip) * 0.65;
    } else if (kind === 'seam') {
      // Slag + dyp resonans idet Sømmen rives opp på ny rute.
      const hit = (Math.sin(TAU * 210 * t) * 0.6 + lp * 1.1) * decay(t, 0.025);
      const hum = (Math.sin(TAU * 92 * t) * 0.55 + Math.sin(TAU * 138 * t) * 0.28) * Math.min(1, t / 0.02) * decay(t, 0.22);
      d[i] = (hit + hum) * 0.6;
    } else if (kind === 'swap') {
      // To raske brikker som glir forbi hverandre.
      const a = Math.sin(TAU * 520 * t) * decay(t, 0.022) * 0.4;
      const b = t > 0.055 ? Math.sin(TAU * 660 * (t - 0.055)) * decay(t - 0.055, 0.025) * 0.42 : 0;
      d[i] = (a + b + lp * decay(t, 0.04) * 0.3) * 0.65;
    } else if (kind === 'check') {
      // Lav, klar messingklokke som varsler sjakk.
      d[i] = (Math.sin(TAU * 587.3 * t) * 0.55 + Math.sin(TAU * 880 * t) * 0.22) * Math.min(1, t / 0.008) * decay(t, 0.19) * 0.5;
    } else if (kind === 'sense') {
      // Varm messing-resonans for The Brass Keeper (Seam Sense).
      const env = Math.min(1, t / 0.015) * decay(t, 0.42);
      d[i] = (Math.sin(TAU * 392 * t) * 0.52 + Math.sin(TAU * 587.33 * t) * 0.34 + Math.sin(TAU * 1174.66 * t) * 0.16 * decay(t, 0.22)) * env * 0.48;
    } else if (kind === 'phase') {
      // Gate Step: skarpt, flytende skifte gjennom vegg eller låst dør.
      const sweep = 240 + 520 * Math.exp(-t / 0.14);
      const env = Math.min(1, t / 0.012) * decay(t, 0.19);
      d[i] = (Math.sin(TAU * sweep * t) * 0.5 + Math.sin(TAU * 784 * t) * 0.26 * decay(t, 0.22) + lp * 0.55 * decay(t, 0.09)) * env * 0.52;
    } else if (kind === 'win') {
      const notes = [[0, 392], [0.16, 493.88], [0.34, 587.33], [0.54, 783.99]];
      let v = 0;
      for (const [at, f] of notes) {
        if (t < at) continue;
        const u = t - at;
        v += (Math.sin(TAU * f * u) * 0.7 + Math.sin(TAU * f * 2 * u) * 0.2 * decay(u, 0.25)) * Math.min(1, u / 0.01) * decay(u, 0.55);
      }
      d[i] = v * 0.28;
    } else {
      // Tap: dempet synkende moll-intervall.
      const notes = [[0, 329.63], [0.22, 293.66], [0.46, 246.94]];
      let v = 0;
      for (const [at, f] of notes) {
        if (t < at) continue;
        const u = t - at;
        v += (Math.sin(TAU * f * u) * 0.72 + Math.sin(TAU * f * 1.5 * u) * 0.16) * Math.min(1, u / 0.015) * decay(u, 0.55);
      }
      d[i] = v * 0.28;
    }
  }
  return buf;
}

export function limenSound(engine, kind) {
  if (!engine?.ctx || !engine.graph) return;
  const key = `limen_${kind}`;
  engine[key] ??= makeBuffer(engine.ctx, kind);
  const gain = kind === 'move' ? 0.42 : kind === 'seam' ? 0.48 : 0.4;
  engine._oneShot(engine[key], gain, kind === 'move' ? 0.96 + Math.random() * 0.08 : 1);
}
