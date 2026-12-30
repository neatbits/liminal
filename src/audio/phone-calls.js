// Samtalene når man svarer telefonen i Noclip (view3d/noclip-things.js): hver av de åtte telefonene
// i reisen (PHONE_LEVELS) har sin egen unike beskjed og eget lydbilde i røret, med taktilt rør-klikk,
// ekte telefonrør-båndpass (320–2900 Hz) og tydelig avslutning. Teksten er engelsk (UI).
import { staticBuffer, playPhone } from './phone.js';
import {
  breathBuffer, dialToneBuffer, juneBuffer, murmurBuffer, countingBuffer,
  pickupBuffer, hangupBuffer, chimeSlowBuffer, rotaryBellBuffer, shopBellBuffer,
} from './phone-voice.js';
import { gateBuffer } from './gate.js';
import { speechBuffer, hasSpeech } from './speech.js';
import { PHONE_LEVELS } from '../gen/noclip-things.js';

const RECEIVER = 2900; // Hz: telefonrør-båndbredde
const SPEECH_CALLS = { june: 'phone_june', murmur: 'phone_murmur', counting: 'phone_counting' };
const VOICE_GAIN_BOOST = { june: 1.5, murmur: 1.35, counting: 1.65 }; // kompenserer for stepBus (0.45) og telefonrør-båndpass

/** Åtte unike samtaler – én for hver ringende telefon i Noclip (PHONE_LEVELS: 14, 25, 35, 45, 56, 69, 80, 91). */
export const CALLS = [
  {
    text: '"…June?" Far away, under the crackle. A sharp click, then only the hum of an empty office.',
    sounds: [['pickup', 0, 0.55], ['static', 0.12, 0.28], ['june', 0.9, 0.55], ['hangup', 3.4, 0.5]],
  },
  {
    text: 'An airport departure chime, repeating until the tape slows down and stops.',
    sounds: [['pickup', 0, 0.55], ['chimeSlow', 0.25, 0.5], ['hangup', 5.4, 0.45]],
  },
  {
    text: 'Someone breathing, patiently, as if they have been waiting in the dark for a long time. Then the line goes dead.',
    sounds: [['pickup', 0, 0.55], ['breath', 0.2, 0.6], ['hangup', 6.2, 0.5]],
  },
  {
    text: 'A rotary dial ticking in an empty lobby, then a brass desk bell struck twice. Nobody answers.',
    sounds: [['pickup', 0, 0.55], ['rotaryBell', 0.2, 0.55], ['hangup', 4.3, 0.45]],
  },
  {
    text: 'Footsteps on the other end of the line. Yours, half a second late, echoing across concrete.',
    sounds: [['pickup', 0, 0.55], ['static', 0.1, 0.2], ['footsteps', 0.85, 0.55], ['hangup', 4.4, 0.45]],
  },
  {
    text: 'A voice, a long way off, talking to someone else. It stops in the middle of a word, as if it heard you.',
    sounds: [['pickup', 0, 0.55], ['static', 0.1, 0.22], ['murmur', 0.55, 0.58], ['hangup', 4.1, 0.5]],
  },
  {
    text: 'Someone counting, slowly, very close to the mouthpiece. They lose count at twelve, and start again.',
    sounds: [['pickup', 0, 0.55], ['counting', 0.25, 0.62], ['hangup', 5.1, 0.45]],
  },
  {
    text: 'A steady dial tone — and underneath it, the faint brass bell of a shop door opening on a Saturday.',
    sounds: [['pickup', 0, 0.55], ['dialtone', 0.2, 0.32], ['shopBell', 1.4, 0.45], ['hangup', 4.5, 0.45]],
  },
];

const OWN = {
  static: staticBuffer,
  breath: breathBuffer,
  dialtone: dialToneBuffer,
  june: juneBuffer,
  murmur: murmurBuffer,
  counting: countingBuffer,
  pickup: pickupBuffer,
  hangup: hangupBuffer,
  chimeSlow: chimeSlowBuffer,
  rotaryBell: rotaryBellBuffer,
  shopBell: shopBellBuffer,
};

/** Lydene i røret som navn (de egne her, ellers de skumle via audio/gate.js). */
export const CALL_SOUNDS = Object.keys(OWN);

/** Hvilken unik samtale (indeks i CALLS) telefonen på nivå `depth` spiller. */
export function callForDepth(depth) {
  const idx = PHONE_LEVELS.indexOf(depth);
  if (idx >= 0) return idx % CALLS.length;
  return Math.abs(Math.floor(depth || 0)) % CALLS.length;
}

function bufferPeak(buf) {
  let peak = 0;
  for (let c = 0; c < (buf.numberOfChannels ?? 1); c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < ch.length; i += 8) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
    }
  }
  return peak;
}

function getCallBuf(engine, name) {
  const cache = (engine.callBuffers ??= new Map());
  let buffer = cache.get(name);
  if (!buffer) {
    buffer = OWN[name] ? OWN[name](engine.ctx) : gateBuffer(engine, name);
    if (buffer) cache.set(name, buffer);
  }
  return buffer;
}

/** Spiller samtale nr. k i røret (midt i hodet, med ekte telefonrør-båndpass og ekte stemmeopptak der de finnes). */
export function playCall(engine, k) {
  if (!engine.ctx) return;
  const sounds = CALLS[k % CALLS.length].sounds;
  const voiceEntry = sounds.find(([name]) => SPEECH_CALLS[name] && hasSpeech(SPEECH_CALLS[name]));
  if (!voiceEntry) {
    for (const [name, delay, gain] of sounds) {
      const buffer = getCallBuf(engine, name);
      if (buffer) playPhone(engine, buffer, 0, gain, RECEIVER, delay, name !== 'pickup');
    }
    return;
  }

  // Samtale med innspilt stemme: løft røret straks, legg innspilt stemme gjennom telefonrør-filteret,
  // og la linjesuset og påleggingsklikket følge lengden på opptaket så stemmen aldri kuttes.
  const startedAt = engine.ctx.currentTime;
  const pickup = sounds.find(([name]) => name === 'pickup');
  if (pickup) {
    const buf = getCallBuf(engine, 'pickup');
    if (buf) playPhone(engine, buf, 0, pickup[2], RECEIVER, pickup[1], false);
  }

  const [voiceName, voiceOrigDelay, voiceOrigGain] = voiceEntry;
  speechBuffer(engine.ctx, SPEECH_CALLS[voiceName]).then((speechBuf) => {
    if (!engine.ctx || !engine.enabled || !engine.playing) return;
    const elapsed = Math.max(0, engine.ctx.currentTime - startedAt);
    const useSpeech = Boolean(speechBuf);
    const voiceBuf = speechBuf ?? getCallBuf(engine, voiceName);
    if (!voiceBuf) return;

    const voiceDelay = Math.max(0.06, voiceOrigDelay - elapsed);
    const hangupEntry = sounds.find(([name]) => name === 'hangup');
    const defaultHangup = hangupEntry ? Math.max(0.2, hangupEntry[1] - elapsed) : voiceDelay + 2;
    const hangupDelay = Math.max(defaultHangup, voiceDelay + voiceBuf.duration + 0.35);

    const staticEntry = sounds.find(([name]) => name === 'static');
    if (staticEntry) {
      const sBuf = getCallBuf(engine, 'static');
      if (sBuf) {
        const step = Math.max(1.5, sBuf.duration - 0.65);
        for (let t = Math.max(0.02, staticEntry[1] - elapsed); t < hangupDelay - 0.05; t += step) {
          playPhone(engine, sBuf, 0, staticEntry[2], RECEIVER, t, true, Math.max(0.08, hangupDelay - t));
        }
      }
    }

    const peak = useSpeech ? bufferPeak(voiceBuf) : 0;
    const norm = peak > 0.01 ? Math.min(2.2, 0.85 / peak) : 1;
    const gain = useSpeech ? voiceOrigGain * (VOICE_GAIN_BOOST[voiceName] ?? 2.0) * norm : voiceOrigGain;
    playPhone(engine, voiceBuf, 0, gain, RECEIVER, voiceDelay, true);

    if (hangupEntry) {
      const hBuf = getCallBuf(engine, 'hangup');
      if (hBuf) playPhone(engine, hBuf, 0, hangupEntry[2], RECEIVER, hangupDelay, true);
    }
  });
}
