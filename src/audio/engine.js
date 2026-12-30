// Lydmotor for gåmodus: lysrørsurr som følger nærmeste lys, ventilasjon, fottrinn, sus og plask
// fra vannsklier, dører og skumle lyder i rykk og napp (eerie.js). Romklangen følger rommet man
// står i (space.js), og bakgrunnslydene – musikk, regn, stillhet – styres av ambient.js.
import { noiseBuffer, footstepBuffers, buzzBuffer, dripBuffer, thumpBuffer } from './synth.js';
import { createSpace, warmSpace } from './space.js';
import { Ambient } from './ambient.js';
import { eerieBuffer, playAround, pickEerie } from './eerie.js';
import { EeriePool } from './eerie-pool.js';
import { slideRush, splash, door, shutter, staticHiss, power, pickup } from './effects.js';
import { createStepBuses, playStep } from './footsteps.js';
import { PlacedAudio } from './placed-audio.js';
import { placedKinds } from './placed-sources.js';
import { HarmonicMusic } from './harmonic-synth.js';
import { TakeBank, syncListener } from './spatial.js';
import { UnderwaterAudio } from './underwater.js';

const HUM_SCALE = 0.35; // lysrørsurret samlet (temaenes hum ganges med dette)
/** Overgangen mellom to temaers lydbilder (s): det gamle tones ut, det nye inn (en skjøt i Noclip). */
export const CROSSFADE = { OUT: 2.2, IN: 1.6 };

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.graph = null;
    this.themeId = null;
    this.volume = 0.8;
    this.enabled = true;
    this.musicState = { on: false, volume: 0.8, family: null };
    this.playing = false;
    this.steps = {};
    this.eventIn = 20;
    this.burst = 0;
    this.humMood = 1;
    this.humTarget = 1;
    this.humIn = 0;
  }

  _ensure() {
    if (this.ctx) return true;
    const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctx) return false;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(this.ctx.destination);
    this.white = noiseBuffer(this.ctx, 3, 'white');
    this.brown = noiseBuffer(this.ctx, 4, 'brown');
    this.underwater = new UnderwaterAudio(this.ctx, this.master, this.brown);
    this.buzz = buzzBuffer(this.ctx);
    this.drips = new TakeBank(() => dripBuffer(this.ctx), 6);
    this.thumps = new TakeBank(() => thumpBuffer(this.ctx), 6);
    this.drip = this.drips.next();
    this.thump = this.thumps.next();
    this.harmonic = new HarmonicMusic(this.ctx, this.master);
    this.harmonic.setState(this.musicState.on, this.musicState.volume, this.musicState.family);
    this.eerie = new EeriePool(this.ctx); // de skumle lydene, laget i bakgrunnen
    return true;
  }

  /** Starter (eller bytter til) lydbildet for et tema. Må kalles fra en brukerhandling første gang. */
  start(theme) {
    if (!this.enabled || !this._ensure()) return;
    this.ctx.resume();
    this.eerie?.prepare([...theme.sound.eerie, ...(this.eerieExtra ?? [])]);
    if (this.themeId !== theme.id) {
      // Et nytt tema (en skjøt i Noclip, et nytt nivå): det gamle lydbildet tones ut mens det nye tones inn, i stedet for et kutt.
      const old = this.playing ? this.graph : null;
      if (old) this._retire(old);
      else this._teardown();
      this.graph = this._build(theme.sound, !!old);
      this.graph.ambient = new Ambient(this, this.graph);
      this.graph.placed = new PlacedAudio(this, this.graph);
      this.themeId = theme.id;
    }
    this.playing = true;
    this._syncVolume(0.6);
  }

  /** Forbereder lydbildet for et tema man snart kommer til (romklangen og plasserte lyder i bakgrunnen). */
  prepare(theme, level = null) {
    if (!this.ctx) return;
    if (this.themeId !== theme.id) { warmSpace(this.ctx, theme.sound, this.eerie); this.eerie?.prepare(theme.sound.eerie); }
    if (level) this.eerie?.preparePlaced(placedKinds(level));
  }

  stop() {
    this.playing = false; this.underwater?.set(false);
    this._syncVolume(0.15);
  }
  setUnderwater(on) { this.underwater?.set(on); }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this._syncVolume(0.1);
  }

  _syncVolume(seconds) {
    this.master?.gain.setTargetAtTime(this.enabled && this.playing ? this.volume : 0, this.ctx.currentTime, seconds);
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.stop();
  }

  setMusic(on, volume = 0.8, family = null) {
    this.musicState = { on: !!on, volume, family };
    this.harmonic?.setState(this.musicState.on, this.musicState.volume, this.musicState.family);
  }

  _loop(buffer, destination) {
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.connect(destination);
    src.start();
    return src;
  }

  /** Lydbildet for et tema, med egen utgang (out) så det kan tones inn og ut. fadeIn: begynner stille og glir opp. */
  _build(sound, fadeIn = false) {
    const ctx = this.ctx;
    const nodes = [];
    const keep = (n) => (nodes.push(n), n);
    const out = keep(ctx.createGain());
    out.gain.value = fadeIn ? 0 : 1;
    if (fadeIn) out.gain.setTargetAtTime(1, ctx.currentTime, CROSSFADE.IN / 3);
    out.connect(this.master);
    const dry = keep(ctx.createGain());
    dry.connect(out);
    const space = createSpace(ctx, sound, out, keep);
    const reverb = space.input;
    const send = (node, amount) => {
      const g = keep(ctx.createGain());
      g.gain.value = amount;
      node.connect(g).connect(reverb);
      node.connect(dry);
    };

    // Lysrørsurr: 100 Hz (50 Hz nett) med overtoner og en «summende» sagtann.
    const hum = keep(ctx.createGain());
    hum.gain.value = 0;
    send(hum, 0.3);
    const tone = (type, freq, gain, filter) => {
      const osc = keep(ctx.createOscillator());
      osc.type = type;
      osc.frequency.value = freq;
      const g = keep(ctx.createGain());
      g.gain.value = gain;
      if (filter) osc.connect(filter).connect(g);
      else osc.connect(g);
      g.connect(hum);
      osc.start();
    };
    tone('sine', 100, 1);
    tone('sine', 200, 0.35);
    tone('sine', 50, 0.15);
    const band = keep(ctx.createBiquadFilter());
    band.type = 'bandpass';
    band.frequency.value = 1800;
    band.Q.value = 6;
    tone('sawtooth', 100, sound.buzz * 2, band);

    // Romtone (ventilasjon).
    const roomLp = keep(ctx.createBiquadFilter());
    roomLp.type = 'lowpass';
    roomLp.frequency.value = 320;
    const room = keep(ctx.createGain());
    room.gain.value = sound.room;
    roomLp.connect(room);
    send(room, 0.4);
    keep(this._loop(this.brown, roomLp));

    const stepBus = keep(ctx.createGain());
    stepBus.gain.value = 0.45;
    send(stepBus, 0.5 + sound.reverb);
    for (const s of ['carpet', 'tile', 'concrete', 'water', 'foam', 'balls']) this.steps[s] ??= footstepBuffers(ctx, s);
    return { nodes, out, hum, room, stepBus, stepBuses: createStepBuses(ctx, keep, send), sound, space };
  }

  /** Det gamle lydbildet tones ut (romklangen klinger ut med det) og rives etterpå. */
  _retire(graph) {
    graph.out.gain.setTargetAtTime(0, this.ctx.currentTime, CROSSFADE.OUT / 3);
    setTimeout(() => this._release(graph), (CROSSFADE.OUT + 0.5) * 1000);
  }

  _release(graph) {
    for (const n of graph.nodes) {
      try {
        n.stop?.();
      } catch {
        /* allerede stoppet */
      }
      n.disconnect();
    }
  }

  _teardown() {
    if (!this.graph) return;
    this._release(this.graph);
    this.graph = null;
    this.themeId = null;
  }

  _oneShot(buffer, gain, rate = 1, destination = this.graph?.stepBus) {
    if (!this.graph || !this.ctx || !this.enabled || !this.playing) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(destination);
    src.onended = () => { src.disconnect(); g.disconnect(); };
    src.start();
  }

  /** Ett fottrinn; volume ganges med (svakere ekko-trinn). */
  step(surface, volume = 1) {
    playStep(this, surface, volume);
  }

  flickerBuzz(distance) {
    this._oneShot(this.buzz, Math.max(0, 0.6 - distance * 0.08), 0.95 + Math.random() * 0.1);
  }

  // Lydeffekter (effects.js): sklie, plask, dør, kamera, kassett, strømbrudd (down = true) og TV-sus.
  slide(speed) {
    slideRush(this, speed);
  }

  splash(speed, gain = 1) {
    splash(this, speed, gain);
  }

  door(opening) {
    door(this, opening);
  }

  shutter() {
    shutter(this);
  }

  pickup() {
    pickup(this);
  }

  power(down) {
    power(this, down);
  }

  static(level) {
    staticHiss(this, level);
  }

  /** Hvor lytteren står (gåmodus): { level, x, z, y, yaw, windows } – for romklang og bakgrunnslyder. */
  listen(listener) {
    this.listener = listener;
  }

  /** @param humLevel 0..1 – hvor nær og mange lys som surrer */
  update(dt, humLevel) {
    if (!this.graph || !this.enabled || !this.playing) return;
    const { sound, hum, room, ambient } = this.graph;
    const silent = Boolean(this.listener?.level?.silentRoom);
    syncListener(this.ctx, this.listener);
    this.underwater?.tick(dt);
    this.harmonic?.update(this.themeId, silent);
    ambient.update(dt, this.listener);
    const quiet = silent ? 0 : ambient.level; // 0 i dødsstille Noclip-nivåer, ellers < 1 i de stille periodene
    this.graph.placed.update(dt, this.listener, ambient.level);
    room.gain.setTargetAtTime(silent ? 0 : sound.room, this.ctx.currentTime, 0.35);
    // Surret er dempet, nesten borte langt fra lysene, og glir sakte opp og ned (bølger) så
    // det ikke ligger helt jevnt hele tiden.
    this.humIn -= dt;
    if (this.humIn <= 0) {
      this.humIn = 6 + Math.random() * 14;
      this.humTarget = 0.35 + Math.random() * 0.65;
    }
    this.humMood += (this.humTarget - this.humMood) * Math.min(1, dt * 0.4);
    const level = silent ? 0 : sound.hum * HUM_SCALE * (0.05 + 0.95 * humLevel) * this.humMood * quiet;
    hum.gain.setTargetAtTime(level, this.ctx.currentTime, 0.4);
    this.eventIn -= dt;
    if (this.eventIn > 0 || quiet < 1) return; // stille periode eller dødsstille nivå: ingen små lyder heller
    // Små lyder (drypp/dunk) ofte, skumle lyder av og til – av og til to-tre tett på hverandre.
    if (this.burst > 0 || Math.random() < 0.45) {
      const name = pickEerie(sound.eerie, this.eerieExtra); // eerieExtra: stemningens egne (look.js)
      const buf = this.eerie ? this.eerie.take(name) : eerieBuffer(this.ctx, name); // laget i bakgrunnen (audio/eerie-pool.js); ikke klar: hoppes over
      if (buf) playAround(this.ctx, buf, this.graph.stepBus, sound.eerieGain ?? 0.5, this.listener);
      if (this.burst > 0) this.burst--;
      else if (Math.random() < 0.3) this.burst = 1 + Math.floor(Math.random() * 2);
    } else if (sound.drips) {
      this._oneShot(this.drips.next(), 0.5, 0.85 + Math.random() * 0.35);
    } else {
      this._oneShot(this.thumps.next(), 0.25, 0.75 + Math.random() * 0.25);
    }
    // eerieScale < 1 i Scary mode: de skumle lydene kommer oftere.
    this.eventIn = (this.burst > 0 ? 2.5 + Math.random() * 5 : 12 + Math.random() * 40) * (this.eerieScale ?? 1);
  }
}
