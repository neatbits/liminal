// 80-talls kassett-Walkman / lommediktafon for Surveyorens 12 lydlogger (speech/surveyor_01.mp3 – surveyor_12.mp3).
// Gir mekanisk play/stop-klikk, varmt ferrobånd-sus, svak wow/flutter-båndsvaie, varm diktafon-EQ og kompressor.
// Kassetten fortsetter å spille mens spilleren går videre — akkurat som en ekte Walkman i beltet.
import { speechBuffer } from './speech.js';
import { pitchShiftMono } from './pa-speaker.js';
import { startIntroSynth, createTapeReverb } from './intro-synth.js';

const SURVEYOR_VOICE = { pitch: 0.85, tempo: 0.97 }; // litt mørkere, mer sliten felt-stemme for Surveyoren (S-01–S-12)

const normCache = new WeakMap(); // AudioContext → Map<string, AudioBuffer>
let fallbackCtx = null;

/** Filnavnet (uten .mp3) for en kassett: eksplisitt `tape.clip` (intro_tape) eller Surveyor S-01 → 'surveyor_01'. */
export function surveyorClip(tape) {
  if (tape?.clip) return tape.clip;
  const m = String(tape?.code ?? '').match(/(\d+)/);
  return m ? `surveyor_${m[1].padStart(2, '0')}` : null;
}

function resolveCtx(audio) {
  if (audio?.ctx) return audio.ctx;
  const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Ctx) return null;
  fallbackCtx ??= new Ctx();
  return fallbackCtx;
}

function tapeDriveCurve(amount = 1.65) {
  const n = 512;
  const curve = new Float32Array(n);
  const norm = Math.tanh(amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / norm;
  }
  return curve;
}

/** Syntetiserer et mekanisk kassettknapp-klikk (play: todelt plast-klakk + motor-snurr; stop: skarpt smekk). */
function playClack(ctx, dest, kind = 'play') {
  const dur = kind === 'play' ? 0.24 : 0.11;
  const sr = ctx.sampleRate;
  const buf = ctx.createBuffer(1, Math.floor(dur * sr), sr);
  const ch = buf.getChannelData(0);
  let lp = 0;
  for (let i = 0; i < ch.length; i++) {
    const t = i / sr;
    const n = Math.random() * 2 - 1;
    lp += 0.25 * (n - lp);
    if (kind === 'play') {
      const c1 = Math.exp(-t * 95) * (Math.sin(2 * Math.PI * 340 * t) * 0.65 + lp * 0.9);
      const t2 = t - 0.055;
      const c2 = t2 > 0 ? Math.exp(-t2 * 70) * (Math.sin(2 * Math.PI * 210 * t2) * 0.75 + lp * 0.65) : 0;
      const motor = t > 0.07 ? Math.min(1, (t - 0.07) / 0.06) * Math.sin(2 * Math.PI * (82 + 28 * Math.min(1, (t - 0.07) / 0.12)) * t) * 0.08 : 0;
      ch[i] = (c1 + c2) * 0.42 + motor;
    } else {
      const snap = Math.exp(-t * 85) * (Math.sin(2 * Math.PI * 460 * t) * 0.55 + lp * 0.95);
      const thud = Math.exp(-t * 42) * Math.sin(2 * Math.PI * 125 * t) * 0.45;
      ch[i] = (snap + thud) * 0.42;
    }
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(dest);
  src.onended = () => { try { src.disconnect(); } catch { /* ok */ } };
  src.start();
}

/** Normaliserer opptaket til jevn mono-styrke (topp 0.84), med valgfritt stemmeskift, og bufrer per AudioContext. */
function normalizedMono(ctx, key, raw, voice = null) {
  let map = normCache.get(ctx);
  if (!map) normCache.set(ctx, (map = new Map()));
  if (map.has(key)) return map.get(key);
  const mono = new Float32Array(raw.length);
  const nCh = raw.numberOfChannels;
  for (let i = 0; i < raw.length; i++) {
    let sum = 0;
    for (let c = 0; c < nCh; c++) sum += raw.getChannelData(c)[i];
    mono[i] = sum / nCh;
  }
  const shifted = voice ? pitchShiftMono(mono, raw.sampleRate, voice.pitch, voice.tempo) : mono;
  let peak = 0;
  for (let i = 0; i < shifted.length; i++) {
    const a = Math.abs(shifted[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.01 ? 0.84 / peak : 1;
  const out = ctx.createBuffer(1, shifted.length, raw.sampleRate);
  const dst = out.getChannelData(0);
  for (let i = 0; i < shifted.length; i++) dst[i] = shifted[i] * scale;
  map.set(key, out);
  return out;
}

// Aktiv singleton-tilstand så Walkman-UI og 3D-plukking alltid deler én avspiller.
let active = null; // { tape, ctx, startedAt, duration, stop(click) }
const listeners = new Set();
const notify = () => { for (const fn of listeners) fn(getTapeState()); };

/** Abonner på endringer i avspilling (start/stopp/bytte av kassett). Returnerer avmeldingsfunksjon. */
export function onTapeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Gjeldende Walkman-status: `{ playing, tape, elapsed, duration }`. */
export function getTapeState() {
  if (!active) return { playing: false, tape: null, elapsed: 0, duration: 0 };
  const elapsed = Math.max(0, Math.min(active.duration, active.ctx.currentTime - active.startedAt));
  return { playing: true, tape: active.tape, elapsed, duration: active.duration };
}

/** Stopper gjeldende kassettavspilling (valgfritt mekanisk stopp-klikk). */
export function stopTape({ click = true } = {}) {
  if (!active) return;
  const prev = active;
  active = null;
  prev.stop(click);
  notify();
}

/**
 * Spiller en Surveyor-kassett gjennom Walkman-filterkjeden.
 * Returnerer Promise<{ duration, ok }>. Hvis lyd er slått av eller klippet ikke finnes, spiller den ingenting.
 */
export async function playTape(audio, tape, { onStart, onEnd } = {}) {
  stopTape({ click: false });
  if (!tape || audio?.enabled === false) return { duration: 0, ok: false };
  const ctx = resolveCtx(audio);
  const clip = surveyorClip(tape);
  if (!ctx || !clip) return { duration: 0, ok: false };

  const token = {};
  const session = { token, tape, ctx, startedAt: ctx.currentTime, duration: 0, stop: () => {} };
  active = session;
  notify();

  try {
    ctx.resume?.().catch(() => {});
    const out = ctx.createGain();
    out.gain.value = Math.max(0, Math.min(1, audio?.volume ?? 0.8));
    out.connect(ctx.destination);
    playClack(ctx, out, 'play');

    const raw = await speechBuffer(ctx, clip);
    if (active !== session) { try { out.disconnect(); } catch { /* ok */ } return { duration: 0, ok: false }; }
    if (!raw) {
      active = null;
      try { out.disconnect(); } catch { /* ok */ }
      notify();
      return { duration: 0, ok: false };
    }

    const buf = normalizedMono(ctx, clip, raw, tape.synth ? null : SURVEYOR_VOICE);
    const delay = 0.28; // la play-klikk + motor-snurr høres før båndet begynner å snakke

    // 1. Ferrobånd-sus + svak spolemotor-summing.
    const hLen = Math.floor(ctx.sampleRate * 2);
    const hBuf = ctx.createBuffer(1, hLen, ctx.sampleRate);
    const hCh = hBuf.getChannelData(0);
    for (let i = 0; i < hLen; i++) hCh[i] = (Math.random() * 2 - 1) * 0.24;
    const hiss = ctx.createBufferSource();
    hiss.buffer = hBuf;
    hiss.loop = true;
    const hBand = ctx.createBiquadFilter();
    hBand.type = 'bandpass';
    hBand.frequency.value = 2600;
    hBand.Q.value = 0.65;
    const hGain = ctx.createGain();
    hGain.gain.value = 0.032;
    hiss.connect(hBand).connect(hGain).connect(out);

    const motor = ctx.createOscillator();
    motor.type = 'sine';
    motor.frequency.value = 108;
    const mGain = ctx.createGain();
    mGain.gain.value = 0.009;
    motor.connect(mGain).connect(out);

    // 2. Varm 80-talls kassett-EQ + myk båndmetning + ALC-kompressor + subtil wow/flutter.
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const wow = ctx.createOscillator();
    wow.type = 'sine';
    wow.frequency.value = 0.68;
    const wowDepth = ctx.createGain();
    wowDepth.gain.value = 0.0032;
    wow.connect(wowDepth).connect(src.playbackRate);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = tape.synth ? 115 : 190;
    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = tape.synth ? 2350 : 1750;
    mid.Q.value = 1.1;
    mid.gain.value = tape.synth ? 3.0 : 3.8;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = tape.synth ? 5400 : 3800;
    const drive = ctx.createWaveShaper();
    drive.curve = tapeDriveCurve(tape.synth ? 1.45 : 1.85);
    drive.oversample = '2x';
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 14;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.01;
    comp.release.value = 0.18;
    const vGain = ctx.createGain();
    vGain.gain.value = tape.synth ? 0.78 : 0.68;
    src.connect(hp).connect(mid).connect(lp).connect(drive).connect(comp).connect(vGain).connect(out);

    let cleaned = false;
    let endTimer = null;
    const nodes = [src, wow, wowDepth, hp, mid, lp, drive, comp, vGain, hiss, hBand, hGain, motor, mGain];
    // Introkassetten får myk analog romklang på stemmen, rolig 80-talls synth i bakgrunnen og pauser spillmusikken.
    let synth = null;
    const pausedMusic = Boolean(tape.synth && audio?.harmonic && audio?.musicState?.on);
    if (pausedMusic) audio.harmonic.setState(false, audio.musicState.volume, audio.musicState.family);
    if (tape.synth) {
      const vRev = createTapeReverb(ctx, 1.9, 2.7);
      const vRevGain = ctx.createGain();
      vRevGain.gain.value = 0.28;
      comp.connect(vRev).connect(vRevGain).connect(out);
      nodes.push(vRev, vRevGain);
    }

    const teardown = (withClick) => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(endTimer);
      synth?.stop();
      if (pausedMusic && audio?.harmonic && audio?.musicState) {
        audio.harmonic.setState(audio.musicState.on, audio.musicState.volume, audio.musicState.family);
      }
      for (const n of [src, wow, hiss, motor]) { try { n.stop(); } catch { /* ok */ } }
      for (const n of nodes) { try { n.disconnect(); } catch { /* ok */ } }
      if (withClick) {
        playClack(ctx, out, 'stop');
        setTimeout(() => { try { out.disconnect(); } catch { /* ok */ } }, 180);
      } else {
        try { out.disconnect(); } catch { /* ok */ }
      }
    };

    const t0 = ctx.currentTime + delay;
    session.startedAt = t0;
    session.duration = buf.duration;
    session.stop = teardown;

    if (tape.synth) synth = startIntroSynth(ctx, out, Math.max(ctx.currentTime + 0.08, t0 - 0.15), buf.duration);
    hiss.start(ctx.currentTime + 0.12);
    motor.start(ctx.currentTime + 0.12);
    wow.start(t0);
    src.start(t0);

    const tailMs = tape.synth ? 2800 : 350;
    endTimer = setTimeout(() => {
      if (active !== session) return;
      active = null;
      teardown(true);
      notify();
      onEnd?.();
    }, Math.round((delay + buf.duration) * 1000 + tailMs));

    notify();
    onStart?.(buf.duration);
    return { duration: buf.duration, ok: true };
  } catch {
    if (active === session) active = null;
    notify();
    return { duration: 0, ok: false };
  }
}
