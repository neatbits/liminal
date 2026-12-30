// Romlige takhøyttalere / PA-anlegg i Noclip (view3d/noclip-notes.js):
// gir hvert sted (basseng 26, T-bane 10, sykehuspost 41, kopi-butikk 48, Gate 0 på 62) sin egen
// akustiske PA-karakter (høypass, horn-/intercom-resonans, avstandsdempet lavpass, valgfri chime og
// peak-normalisering) sendt gjennom fottrinnbussen så rommets ekte romklang klinger med.
import { speechBuffer } from './speech.js';

const paCache = new WeakMap(); // AudioContext → Map<string, AudioBuffer>

export const PA_PROFILES = Object.freeze({
  ellis: { hp: 300, mid: 1600, q: 1.2, boost: 4.0, lp: 3500, gain: 2.1, every: [14, 26] },
  pa_metro: {
    hp: 480, mid: 2150, q: 1.7, boost: 6.0, lp: 3300, grit: 1.9, gain: 2.0, every: [22, 34],
    pitch: 1.34, tempo: 1.0, // kvinnelig T-bane-stemme gjennom metallisk perronghorn
    chime: [[0.04, 880, 0.24, 9.0], [0.24, 659.25, 0.34, 7.5]], // kjapp 2-toners T-bane-ding
  },
  pa_ward41: {
    hp: 360, mid: 1750, q: 1.3, boost: 5.0, lp: 3500, gain: 1.9, every: [22, 34],
    chime: [[0.05, 587.33, 0.42, 5.5], [0.38, 440, 0.55, 4.5]], // rolig klinisk sykehus-intercom
  },
  pa_closing: {
    hp: 250, mid: 1500, q: 1.1, boost: 4.2, lp: 4100, gain: 2.0, every: [24, 36],
    chime: [[0.06, 659.25, 0.55, 4.2], [0.48, 523.25, 0.72, 3.8]], // varm 2-toners Home & Home-chime
  },
  pa_gate0: {
    hp: 400, mid: 2250, q: 1.1, boost: 4.8, lp: 3850, gain: 2.1, every: [22, 34],
    pitch: 1.38, tempo: 0.97, // løfter grunntone + formanter (~+5,5 halvtoner) til rolig kvinnelig flyplass-stemme
    chime: [[0.05, 523.25, 0.42, 5.0], [0.35, 659.25, 0.42, 5.0], [0.65, 783.99, 0.72, 3.8]], // klassisk 3-toners flyplass-chime
  },
});

/**
 * Fase-låst WSOLA-pitchskifter (bevarer taletempoet uten «ekorn»-fart):
 * strekker først signalet med bølgeform-justert overlapp-add, og resampler deretter med kubisk interpolasjon.
 */
export function pitchShiftMono(src, sr, pitch, tempo = 1) {
  const N = src.length;
  const stretch = pitch / tempo;
  const M = Math.max(2, Math.round(N * stretch));
  const W = Math.round(sr * 0.036) & ~1;
  const Hs = W >> 1;
  const Ha = Hs / stretch;
  const search = Math.round(sr * 0.011);
  const win = new Float32Array(W);
  for (let k = 0; k < W; k++) win[k] = 0.5 * (1 - Math.cos((2 * Math.PI * k) / W));

  const stretched = new Float32Array(M + W);
  const norm = new Float32Array(M + W);
  let prevIn = 0;

  const corr = (cand, ref) => {
    let dot = 0, e1 = 0, e2 = 0;
    for (let k = 0; k < Hs; k += 8) {
      const a = src[cand + k], b = src[ref + k];
      dot += a * b; e1 += a * a; e2 += b * b;
    }
    return dot / Math.sqrt(Math.max(1e-12, e1 * e2));
  };

  for (let outPos = 0; outPos + W <= M; outPos += Hs) {
    const nom = Math.round((outPos / Hs) * Ha);
    let best = Math.max(0, Math.min(N - W, nom));
    const ref = prevIn + Hs;
    if (outPos > 0 && ref + Hs <= N) {
      const lo = Math.max(0, nom - search);
      const hi = Math.min(N - W, nom + search);
      let bestR = -2;
      for (let c = lo; c <= hi; c += 8) {
        const r = corr(c, ref);
        if (r > bestR) { bestR = r; best = c; }
      }
      for (let c = Math.max(lo, best - 6); c <= Math.min(hi, best + 6); c += 2) {
        const r = corr(c, ref);
        if (r > bestR) { bestR = r; best = c; }
      }
    }
    for (let k = 0; k < W; k++) {
      stretched[outPos + k] += src[best + k] * win[k];
      norm[outPos + k] += win[k];
    }
    prevIn = best;
  }
  for (let i = 0; i < M; i++) if (norm[i] > 1e-4) stretched[i] /= norm[i];

  // Kubisk resampling tilbake til ønsket lengde (gir rent tonehøyde- og formantskift).
  const outLen = Math.max(1, Math.round(N / tempo));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * pitch;
    const i1 = Math.floor(pos);
    const f = pos - i1;
    const y0 = stretched[Math.max(0, i1 - 1)];
    const y1 = stretched[Math.min(M - 1, i1)];
    const y2 = stretched[Math.min(M - 1, i1 + 1)];
    const y3 = stretched[Math.min(M - 1, i1 + 2)];
    const a0 = -0.5 * y0 + 1.5 * y1 - 1.5 * y2 + 0.5 * y3;
    const a1 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3;
    const a2 = -0.5 * y0 + 0.5 * y2;
    out[i] = ((a0 * f + a1) * f + a2) * f + y1;
  }
  return out;
}

function hornCurve(amount) {
  const n = 256;
  const curve = new Float32Array(n);
  const norm = Math.tanh(amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / norm;
  }
  return curve;
}

function writeChime(ch, sr, notes) {
  for (const [start, freq, dur, decay] of notes) {
    const i0 = Math.floor(start * sr);
    const i1 = Math.min(ch.length, Math.floor((start + dur) * sr));
    for (let i = i0; i < i1; i++) {
      const dt = (i - i0) / sr;
      const env = Math.min(1, dt / 0.01) * Math.exp(-dt * decay);
      ch[i] += (Math.sin(2 * Math.PI * freq * dt)
        + 0.25 * Math.sin(2 * Math.PI * freq * 2 * dt) * Math.exp(-dt * 3)
        + 0.07 * Math.sin(2 * Math.PI * freq * 3 * dt) * Math.exp(-dt * 6)) * env * 0.34;
    }
  }
}

function buildPaBuffer(ctx, name, raw, profile) {
  let map = paCache.get(ctx);
  if (!map) paCache.set(ctx, (map = new Map()));
  if (map.has(name)) return map.get(name);

  const sr = raw.sampleRate;
  const nCh = raw.numberOfChannels;
  let mono = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    let sum = 0;
    for (let c = 0; c < nCh; c++) sum += raw.getChannelData(c)[i];
    mono[i] = sum / nCh;
  }
  if (profile.pitch && profile.pitch !== 1) {
    mono = pitchShiftMono(mono, sr, profile.pitch, profile.tempo ?? 1);
  }

  let peak = 0;
  for (let i = 0; i < mono.length; i++) {
    const a = Math.abs(mono[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.01 ? 0.84 / peak : 1;

  const notes = profile.chime ?? null;
  const lead = notes ? Math.max(...notes.map(([s, , d]) => s + d * 0.75)) + 0.14 : 0;
  const leadSamples = Math.floor(lead * sr);
  const out = ctx.createBuffer(1, leadSamples + mono.length, sr);
  const dst = out.getChannelData(0);
  for (let i = 0; i < mono.length; i++) dst[leadSamples + i] = mono[i] * scale;
  if (notes) writeChime(dst, sr, notes);

  map.set(name, out);
  return out;
}

/** Henter (og normaliserer/bygger chime på) PA-bufferen for et klipp. */
export async function paBuffer(ctx, name) {
  const raw = await speechBuffer(ctx, name);
  if (!raw || !ctx) return null;
  const profile = PA_PROFILES[name] ?? PA_PROFILES.ellis;
  return buildPaBuffer(ctx, name, raw, profile);
}

/** Spiller en PA-høyttaler romlig gjennom fottrinnbussen (med romklang, avstandsdemping og PA-filter). */
export function playPaSpeaker(engine, name, buffer, pan, closeness) {
  const { ctx, graph } = engine;
  if (!buffer || !ctx || !graph || !engine.enabled || !engine.playing) return false;
  const p = PA_PROFILES[name] ?? PA_PROFILES.ellis;
  const near = Math.max(0, Math.min(1, closeness));
  if (near <= 0.01) return false;

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = p.hp;
  const mid = ctx.createBiquadFilter();
  mid.type = 'peaking';
  mid.frequency.value = p.mid;
  mid.Q.value = p.q;
  mid.gain.value = p.boost;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = p.lp * (0.52 + 0.48 * near);

  let head = src.connect(hp).connect(mid).connect(lp);
  let drive = null;
  if (p.grit) {
    drive = ctx.createWaveShaper();
    drive.curve = hornCurve(p.grit);
    head = head.connect(drive);
  }
  const g = ctx.createGain();
  g.gain.value = p.gain * near;
  const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panner) panner.pan.value = Math.max(-1, Math.min(1, pan));
  const out = head.connect(g);
  (panner ? out.connect(panner) : out).connect(graph.stepBus);

  src.onended = () => {
    for (const n of [src, hp, mid, lp, drive, g, panner]) {
      try { n?.disconnect(); } catch { /* ok */ }
    }
  };
  src.start();
  return true;
}
