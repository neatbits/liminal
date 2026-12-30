// Analog kortbølge-/AM-radiotuner (ui/radio-dialog.js): statisk sus med små knepp, heterodyn-bærebølge mens man skrur
// mot en stasjon, og autentisk 80-talls AM-filtrering (høypass, 1350 Hz tilstedeværelse, dynamisk lavpass etter signalstyrke,
// myk analog metning og kringkastingskompressor) rundt de innspilte stasjonsklippene i speech/radio_*.mp3.
import { speechBuffer } from './speech.js';
import { pitchShiftMono } from './pa-speaker.js';

const loopCache = new WeakMap(); // AudioContext → Map<string, AudioBuffer>

// Egne stemmeprofiler for 96.8, 101.2 og 106.5 MHz slik at alle fire radiostasjonene høres ut som ulike personer.
export const RADIO_VOICES = Object.freeze({
  radio_914:  { pitch: 1.0,  tempo: 1.0,  hp: 380, midFreq: 1350, midGain: 5.5 }, // rolig værmelder (original)
  radio_968:  { pitch: 1.40, tempo: 0.96, hp: 460, midFreq: 2100, midGain: 6.5 }, // kjølig kvinnelig tallstasjon-stemme
  radio_1012: { pitch: 0.80, tempo: 0.98, hp: 260, midFreq: 1050, midGain: 6.0 }, // dyp mannlig T-bane-ekspeditør
  radio_1065: { pitch: 1.24, tempo: 1.03, hp: 320, midFreq: 1650, midGain: 4.5 }, // lysere varehus-PA-vertinne
});

/** Myk analog AM-metningskurve (WaveShaper). */
function amDriveCurve(amount = 2.2) {
  const n = 512;
  const curve = new Float32Array(n);
  const norm = Math.tanh(amount);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * amount) / norm;
  }
  return curve;
}

/** Syntetiserer en varm to-toners varehus-chime (E5 → C5) direkte inn i starten av bufferen for 106.5 MHz. */
function writeStoreChime(ch, sr) {
  const notes = [[0.08, 659.25], [0.54, 523.25]]; // E5, C5
  const total = Math.min(ch.length, Math.floor(1.45 * sr));
  for (let i = 0; i < total; i++) {
    const t = i / sr;
    let s = 0;
    for (const [start, freq] of notes) {
      const dt = t - start;
      if (dt < 0 || dt > 0.9) continue;
      const env = Math.min(1, dt / 0.012) * Math.exp(-dt * 4.2);
      s += (Math.sin(2 * Math.PI * freq * dt)
        + 0.28 * Math.sin(2 * Math.PI * freq * 2 * dt) * Math.exp(-dt * 3)
        + 0.08 * Math.sin(2 * Math.PI * freq * 3 * dt) * Math.exp(-dt * 6)) * env;
    }
    ch[i] += s * 0.34;
  }
}

/** Bygger og bufrer et mono, peak-normalisert loop-opptak (med stemmeprofil, valgfri chime foran og 2.2 s pause etterpå). */
function stationLoopBuffer(ctx, key, raw, chime = false) {
  let map = loopCache.get(ctx);
  if (!map) loopCache.set(ctx, (map = new Map()));
  if (map.has(key)) return map.get(key);

  const sr = raw.sampleRate;
  const nCh = raw.numberOfChannels;
  let mono = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    let sum = 0;
    for (let c = 0; c < nCh; c++) sum += raw.getChannelData(c)[i];
    mono[i] = sum / nCh;
  }
  const voice = RADIO_VOICES[key];
  if (voice && (voice.pitch !== 1 || voice.tempo !== 1)) {
    mono = pitchShiftMono(mono, sr, voice.pitch, voice.tempo);
  }

  let peak = 0;
  for (let i = 0; i < mono.length; i++) {
    const a = Math.abs(mono[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.01 ? 0.84 / peak : 1;

  const lead = chime ? 1.25 : 0.25;
  const tail = 2.2;
  const leadSamples = Math.floor(lead * sr);
  const out = ctx.createBuffer(1, leadSamples + mono.length + Math.floor(tail * sr), sr);
  const dst = out.getChannelData(0);
  for (let i = 0; i < mono.length; i++) dst[leadSamples + i] = mono[i] * scale;
  if (chime) writeStoreChime(dst, sr);

  map.set(key, out);
  return out;
}

/** Starter live Web Audio-kortbølgeradio for de angitte stasjonene. Returnerer `{ update(clarity, station), stop() }`. */
export function createRadioTuner(audio, stations) {
  const ctx = audio?.ctx;
  if (!ctx || audio.enabled === false) return null;
  try {
    ctx.resume?.().catch(() => {});

    // Felles utgang som følger hovedvolumet i spillet.
    const out = ctx.createGain();
    out.gain.value = Math.max(0, Math.min(1, audio.volume ?? 0.8));
    out.connect(ctx.destination);

    // 1. Analog statisk støy med små, tilfeldige radioknepp.
    const nLen = Math.floor(ctx.sampleRate * 2.5);
    const nBuf = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const ch = nBuf.getChannelData(0);
    let pop = 0;
    for (let i = 0; i < nLen; i++) {
      if (Math.random() < 0.00045) pop = (Math.random() - 0.5) * 1.9;
      pop *= 0.86;
      ch[i] = (Math.random() * 2 - 1) * 0.28 + pop * 0.45;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = nBuf;
    noise.loop = true;
    const nBand = ctx.createBiquadFilter();
    nBand.type = 'bandpass';
    nBand.frequency.value = 1450;
    nBand.Q.value = 1.1;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.075;
    noise.connect(nBand).connect(nGain).connect(out);
    noise.start();

    // 2. Heterodyn-bærebølge: svak pipetone som glir ned mot null-beat idet man skrur inn på en stasjon.
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 520;
    const oGain = ctx.createGain();
    oGain.gain.value = 0;
    osc.connect(oGain).connect(out);
    osc.start();

    // 3. Autentisk 80-talls AM-stemmekjede: høypass → 1350 Hz tilstedeværelse → dynamisk lavpass → metning → kompressor.
    const voiceIn = ctx.createGain();
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 380;
    const mid = ctx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1350;
    mid.Q.value = 1.5;
    mid.gain.value = 5.5;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    const drive = ctx.createWaveShaper();
    drive.curve = amDriveCurve(2.2);
    drive.oversample = '2x';
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.008;
    comp.release.value = 0.16;
    const vGain = ctx.createGain();
    vGain.gain.value = 0;
    voiceIn.connect(hp).connect(mid).connect(lp).connect(drive).connect(comp).connect(vGain).connect(out);

    let stopped = false;
    let activeKey = null;
    let activeSrc = null;
    const loops = new Map();

    const stopVoice = () => {
      if (!activeSrc) return;
      try { activeSrc.stop(); activeSrc.disconnect(); } catch { /* allerede stoppet */ }
      activeSrc = null;
    };

    const startVoice = (key) => {
      if (stopped || activeKey !== key) return;
      const buf = loops.get(key);
      if (!buf) return;
      stopVoice();
      const v = RADIO_VOICES[key] ?? RADIO_VOICES.radio_914;
      const now = ctx.currentTime;
      hp.frequency.setTargetAtTime(v.hp, now, 0.02);
      mid.frequency.setTargetAtTime(v.midFreq, now, 0.02);
      mid.gain.setTargetAtTime(v.midGain, now, 0.02);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.connect(voiceIn);
      src.start();
      activeSrc = src;
    };

    // Last og dekod alle stasjonsopptakene i bakgrunnen så de er klare så snart man treffer frekvensen.
    for (const st of stations) {
      if (!st.clip) continue;
      speechBuffer(ctx, st.clip).then((raw) => {
        if (stopped || !raw) return;
        loops.set(st.clip, stationLoopBuffer(ctx, st.clip, raw, Boolean(st.chime)));
        if (activeKey === st.clip && !activeSrc) startVoice(st.clip);
      });
    }

    return {
      update(clarity, station) {
        if (stopped) return;
        const now = ctx.currentTime;
        const c = Math.max(0, Math.min(1, clarity || 0));
        out.gain.setTargetAtTime(audio.enabled === false ? 0 : Math.max(0, Math.min(1, audio.volume ?? 0.8)), now, 0.05);
        nGain.gain.setTargetAtTime(0.078 * (1 - c * 0.84), now, 0.06);

        // Heterodyn-sus: merkbar når man nærmer seg (0.12..0.88), forsvinner når stasjonen låser seg rent inn.
        const tone = station?.tone ?? 440;
        osc.frequency.setTargetAtTime(tone + (1 - c) * 420, now, 0.04);
        const approach = c > 0.12 && c < 0.9 ? Math.sin(((c - 0.12) / 0.78) * Math.PI) : 0;
        oGain.gain.setTargetAtTime(0.015 * approach, now, 0.06);

        // AM-stemmen åpner lavpassfilteret og stiger ut av suset etter hvert som signalet blir tydelig.
        lp.frequency.setTargetAtTime(1050 + c * 2050, now, 0.06);
        const key = station?.clip && c >= 0.16 ? station.clip : null;
        if (key !== activeKey) {
          activeKey = key;
          if (key) startVoice(key);
          else if (c < 0.1) stopVoice();
        } else if (!key && c < 0.1 && activeSrc) {
          stopVoice();
        }
        vGain.gain.setTargetAtTime(key ? Math.pow(c, 1.2) * 0.72 : 0, now, 0.07);
      },
      stop() {
        if (stopped) return;
        stopped = true;
        stopVoice();
        for (const n of [noise, osc]) {
          try { n.stop(); } catch { /* allerede stoppet */ }
        }
        for (const n of [noise, nBand, nGain, osc, oGain, voiceIn, hp, mid, lp, drive, comp, vGain, out]) {
          try { n.disconnect(); } catch { /* allerede frakoblet */ }
        }
      },
    };
  } catch {
    return null;
  }
}
