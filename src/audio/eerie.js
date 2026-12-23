// Skumle lyder som kommer i rykk og napp: banking, knirk, fjerne skritt, hvisking, surr, spilledåse,
// metallstønn, en telefon langt unna, gurgling, drønn, heismusikk, høyttalerklokke, skoleklokke og
// pasientmonitor (de to siste i eerie-more.js), tjue lyder fra bygningene og stedene (eerie-rooms.js, eerie-places.js), og
// Nightmare-lydene i eerie-night.js. Alt er syntetisert (ingen lydfiler). Hvert tema har sin egen liste (`sound.eerie` i themes.js).

import { rand, make, decay, lpCoeff, resonator } from './buffers.js';
import { createSpatialPanner, rearCutoff } from './spatial.js';
import { bell, monitor } from './eerie-more.js';
import { NIGHT_SOUNDS } from './eerie-night.js';
import { ROOM_SOUNDS } from './eerie-rooms.js';
import { PLACE_SOUNDS } from './eerie-places.js';

/** Knirk: «stick-slip» – myke impulser gjennom en treresonator (dør, gulvbord). */
function creak(ctx, up = true) {
  let phase = 0;
  const sr = ctx.sampleRate;
  const body = resonator(sr, rand(340, 520), 0.94);
  const a = lpCoeff(1600, sr);
  let lp = 0;
  const len = rand(0.6, 1.1);
  return make(ctx, len, (t) => {
    const f = (up ? 150 + 240 * (t / len) : 390 - 220 * (t / len)) * (1 + 0.14 * Math.sin(t * 34));
    phase += f / sr;
    const p = phase % 1;
    const pulse = p < 0.08 ? Math.sin((p / 0.08) * Math.PI) : 0;
    lp += a * (body(pulse + (Math.random() - 0.5) * 0.12) - lp);
    return lp * Math.sin((Math.PI * t) / len);
  }, 0.55);
}

function knocks(ctx) {
  const n = 2 + Math.floor(Math.random() * 3);
  const gap = rand(0.22, 0.38);
  return make(ctx, n * gap + 0.4, (t) => {
    let v = 0;
    for (let k = 0; k < n; k++) {
      const u = t - k * gap;
      v += (Math.sin(2 * Math.PI * 95 * u) * 0.9 + (Math.random() - 0.5) * 0.5 * decay(u, 0.004)) * decay(u, 0.05);
    }
    return v;
  });
}

function footsteps(ctx) {
  const n = 4 + Math.floor(Math.random() * 4);
  const gap = rand(0.48, 0.62);
  const a = lpCoeff(420, ctx.sampleRate);
  let lp = 0;
  return make(ctx, n * gap + 0.3, (t) => {
    const k = Math.floor(t / gap);
    const u = t - k * gap;
    lp += a * (Math.random() - 0.5 - lp);
    return k < n ? lp * 8 * decay(u, 0.05) * (0.6 + 0.4 * ((k * 7) % 3)) / 1.4 : 0;
  }, 0.5);
}

/** Hvisking: støy gjennom et vandrende båndpassfilter, hakket opp i «stavelser». */
function whisper(ctx) {
  const len = rand(1.2, 2.2);
  let y1 = 0;
  let y2 = 0;
  const rate = rand(4, 6.5);
  return make(ctx, len, (t) => {
    const fc = 1400 + 900 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1);
    const w = (2 * Math.PI * fc) / ctx.sampleRate;
    const r = 0.97;
    const y = (Math.random() - 0.5) * (1 - r) * 4 + 2 * r * Math.cos(w) * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    const syllable = Math.max(0, Math.sin(Math.PI * t * rate)) ** 2;
    return y * syllable * Math.sin((Math.PI * t) / len);
  }, 0.45);
}

/** Elektrisk surr som sveller og knitrer (båndbegrensede 50 Hz-overtoner, ingen aliasing). */
function buzz(ctx) {
  const len = rand(1.8, 3);
  const a = lpCoeff(2800, ctx.sampleRate);
  let lp = 0;
  return make(ctx, len, (t) => {
    const hum = Math.sin(2 * Math.PI * 100 * t) * 0.5 + Math.sin(2 * Math.PI * 200 * t) * 0.3
      + Math.sin(2 * Math.PI * 300 * t) * 0.18 + Math.sin(2 * Math.PI * 500 * t) * 0.1;
    const spark = Math.random() < 0.002 ? (Math.random() - 0.5) * 4.5 : 0;
    lp += a * (spark - lp);
    return (hum + lp) * Math.sin((Math.PI * t) / len) ** 2;
  }, 0.4);
}

/** Metallstønn: lav, svevende tone med metalliske overtoner (rør, bjelker). */
function groan(ctx) {
  const len = rand(2.2, 3.5);
  const base = rand(48, 70);
  return make(ctx, len, (t) => {
    const f = base * (1 + 0.06 * Math.sin(t * 2.3));
    const env = Math.sin((Math.PI * t) / len);
    return (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 4.7 * t) * decay(t, 0.8) + 0.2 * Math.sin(2 * Math.PI * f * 7.3 * t)) * env;
  }, 0.6);
}

/** En telefon som ringer to ganger et sted langt unna (myk inn-/uttoning uten klikk). */
function phone(ctx) {
  const ramp = (t, a, b) => Math.min(1, Math.max(0, Math.min((t - a) / 0.008, (b - t) / 0.008)));
  const a = lpCoeff(1800, ctx.sampleRate);
  let lp = 0;
  return make(ctx, 3.6, (t) => {
    const env = Math.max(ramp(t, 0.01, 1.0), ramp(t, 2.4, 3.4));
    const trill = 0.7 + 0.3 * Math.sin(2 * Math.PI * 20 * t);
    const sig = env > 0 ? (Math.sin(2 * Math.PI * 440 * t) + Math.sin(2 * Math.PI * 480 * t)) * trill * env : 0;
    lp += a * (sig - lp);
    return lp;
  }, 0.25);
}

/** Gurgling: bobler som sprekker (sluk, rør under bassenget). */
function gurgle(ctx) {
  const pops = Array.from({ length: 6 + Math.floor(Math.random() * 6) }, () => [rand(0, 1.3), rand(250, 600)]);
  return make(ctx, 1.6, (t) => {
    let v = 0;
    for (const [at, f] of pops) {
      const u = t - at;
      if (u > 0 && u < 0.06) v += Math.sin(2 * Math.PI * f * (1 + u * 8) * u) * decay(u, 0.015);
    }
    return v;
  }, 0.5);
}

/** Dypt drønn – en dør som smeller langt unna, eller fyrkjelen som slår seg på. */
function boom(ctx) {
  const a = lpCoeff(30, ctx.sampleRate);
  let lp = 0;
  return make(ctx, 2.2, (t) => {
    lp += a * (Math.random() - 0.5 - lp);
    return (Math.sin(2 * Math.PI * 38 * t) * 0.8 + lp * 30) * decay(t, 0.45) * (1 - decay(t, 0.01));
  }, 0.7);
}

/** Spilledåse: noen klimprende toner i moll, litt ustemte og ujevne – som om fjæren går tom. */
function musicbox(ctx) {
  const scale = [0, 3, 5, 7, 10, 12, 15]; // moll-pentatonisk
  const notes = [];
  let at = 0;
  for (let k = 0; k < 7 + Math.floor(Math.random() * 5); k++) {
    notes.push([at, 880 * 2 ** (scale[Math.floor(Math.random() * scale.length)] / 12) * (1 + (Math.random() - 0.5) * 0.012)]);
    at += 0.28 + k * 0.03 + Math.random() * 0.08; // blir sakte tregere
  }
  return make(ctx, at + 1.2, (t) => {
    let v = 0;
    for (const [n, f] of notes) {
      const u = t - n;
      if (u > 0) v += (Math.sin(2 * Math.PI * f * u) + 0.3 * Math.sin(2 * Math.PI * f * 3.01 * u)) * decay(u, 0.35);
    }
    return v;
  }, 0.35);
}

/** Heismusikk langt borte: myke el-piano-akkorder (maj7) og en enkel melodi, med båndsvaj. */
function muzak(ctx) {
  const chords = [
    [0, 4, 7, 11],
    [-3, 0, 4, 7],
    [2, 5, 9, 12],
    [-5, -1, 2, 5],
  ];
  const beat = 0.5;
  const tune = [12, 11, 9, 7, 9, 11, 7, 4, 5, 4, 2, 4, 7, 5, 4, 2];
  const len = chords.length * 4 * beat + 1;
  const note = (semi, t, u, tau) => (u < 0 ? 0 : Math.sin(2 * Math.PI * 261.6 * 2 ** (semi / 12) * t) * decay(u, tau));
  return make(ctx, len, (t) => {
    const w = t + 0.004 * Math.sin(t * 2.1); // båndsvaj: tonehøyden flyter litt
    let v = 0;
    const bar = Math.min(chords.length - 1, Math.floor(t / (4 * beat)));
    const u = t - bar * 4 * beat;
    for (const c of chords[bar]) v += note(c - 12, w, u, 1.2) * 0.25;
    const k = Math.min(tune.length - 1, Math.floor(t / beat));
    v += note(tune[k], w, t - k * beat, 0.35) * 0.35;
    return v * Math.min(1, t * 3) * Math.min(1, (len - t) * 2);
  }, 0.35);
}

/** Høyttalerklokke (ding-dong-ding) før en kunngjøring som aldri kommer. */
function chime(ctx) {
  const tones = [[0, 784], [0.55, 659], [1.1, 523]];
  return make(ctx, 3.2, (t) => {
    let v = 0;
    for (const [at, f] of tones) {
      const u = t - at;
      if (u > 0) v += (Math.sin(2 * Math.PI * f * u) + 0.25 * Math.sin(2 * Math.PI * f * 2.76 * u) * decay(u, 0.2)) * decay(u, 0.9);
    }
    return v;
  }, 0.4);
}

const MAKERS = { creak, knocks, footsteps, whisper, buzz, groan, phone, gurgle, boom, musicbox, muzak, chime, bell, monitor, ...ROOM_SOUNDS, ...PLACE_SOUNDS, ...NIGHT_SOUNDS };
export const EERIE_SOUNDS = Object.keys(MAKERS);

/** Lager en ny variant av lyden (hver gang litt forskjellig). */
export function eerieBuffer(ctx, name) {
  return (MAKERS[name] ?? knocks)(ctx);
}

/**
 * Spiller en lyd et sted rundt lytteren: ekte 3D HRTF-plassering + bakhode-demping når lytter er gitt,
 * ellers stereo-panorering; dempet og mørkere jo lenger unna, sendt til `destination` (romklangen).
 */
export function playAround(ctx, buf, destination, gain, listener = null) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const far = Math.random();
  const distCutoff = 5000 - far * 4200;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  const g = ctx.createGain();
  g.gain.value = gain * (1 - far * 0.6);
  let tail = g;
  if (listener) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 3.5 + far * 14;
    const dx = Math.sin(angle) * dist;
    const dz = Math.cos(angle) * dist;
    lp.frequency.value = Math.min(distCutoff, rearCutoff(dx, 0, dz, listener.yaw || 0));
    const pan3d = createSpatialPanner(ctx, listener.x + dx, (listener.y ?? 1.6) + rand(-0.6, 0.8), listener.z + dz, { refDistance: 2.5, rolloff: 0.8 });
    if (pan3d) {
      g.connect(pan3d);
      tail = pan3d;
    }
  } else {
    lp.frequency.value = distCutoff;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = rand(-0.9, 0.9);
      g.connect(pan);
      tail = pan;
    }
  }
  src.connect(lp).connect(g);
  tail.connect(destination);
  src.onended = () => { src.disconnect(); lp.disconnect(); g.disconnect(); if (tail !== g) tail.disconnect(); };
  src.start();
}

/** Navnet på neste skumle lyd: fra temaets liste, eller (halvparten av gangene) fra stemningens. */
export function pickEerie(theme, mood = [], r = Math.random) {
  const list = mood.length && r() < 0.5 ? mood : theme;
  return list[Math.floor(r() * list.length)];
}
