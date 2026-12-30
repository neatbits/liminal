// En ferdig variant av hver skummel lyd i temaet, laget i bakgrunnen (audio/eerie-worker.js): å syntetisere en lyd når den
// skal spilles, tok opptil 100 ms midt i et bilde. take(name) gir en ferdig variant og bestiller en ny (så de fortsatt
// varierer), eller null når ingen er klar ennå – da hoppes lyden over denne gangen. Uten bakgrunnstråd lages den her.
import { eerieBuffer } from './eerie.js';
import { radioBuffer } from './radio.js';
import { placedBuffer } from './placed-buffers.js';

export class EeriePool {
  constructor(ctx) {
    this.ctx = ctx;
    this.ready = new Map(); // navn → AudioBuffer (skumle lyder: brukes én gang)
    this.asked = new Set();
    this.placed = new Map(); // kind → AudioBuffer (plasserte looper: permanent buffer per lydkontekst)
    this.askedPlaced = new Set();
    this.reverbDone = new Map(); // key → [callback, …]
    try {
      this.worker = new Worker(new URL('./eerie-worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => this._arrived(data);
      this.worker.onerror = () => (this.worker = null);
    } catch {
      this.worker = null;
    }
  }

  /** Sørger for at én variant av hver skummel lyd er klar eller på vei. */
  prepare(names) {
    if (!this.worker) return;
    for (const name of new Set(names)) {
      if (this.ready.has(name) || this.asked.has(name)) continue;
      this.asked.add(name);
      this.worker.postMessage({ id: name, name, sampleRate: this.ctx.sampleRate });
    }
  }

  /** Forhåndssyntetiserer plasserte lydlooper (regn, heismusikk, rulletrapp …) i bakgrunnstråden. */
  preparePlaced(kinds) {
    if (!this.worker) return;
    for (const kind of new Set(kinds)) {
      if (!kind || kind === 'radio') { if (kind === 'radio') this.prepare(['radio']); continue; }
      if (this.placed.has(kind) || this.askedPlaced.has(kind)) continue;
      this.askedPlaced.add(kind);
      this.worker.postMessage({ id: `placed:${kind}`, type: 'placed', name: kind, sampleRate: this.ctx.sampleRate });
    }
  }

  /** Returnerer ferdig buffer for en plassert lydloop, eller null mens bakgrunnstråden syntetiserer den. */
  getPlaced(kind) {
    if (!this.worker) return placedBuffer(this.ctx, kind);
    const buffer = this.placed.get(kind) ?? null;
    if (!buffer) this.preparePlaced([kind]);
    return buffer;
  }

  /** Syntetiserer impulsrespons for romklang i bakgrunnstråden og kaller onReady(buffer). */
  prepareReverb(key, seconds, brightness, onReady) {
    if (!this.worker) return false;
    const list = this.reverbDone.get(key);
    if (list) { list.push(onReady); return true; }
    this.reverbDone.set(key, [onReady]);
    this.worker.postMessage({ id: `reverb:${key}`, type: 'reverb', name: key, seconds, brightness, sampleRate: this.ctx.sampleRate });
    return true;
  }

  /** En ferdig variant (og en ny bestilles), null når den ikke er klar – eller laget her, uten bakgrunnstråd. */
  take(name) {
    if (!this.worker) return name === 'radio' ? radioBuffer(this.ctx) : eerieBuffer(this.ctx, name); // radioen: audio/radio.js
    const buffer = this.ready.get(name) ?? null;
    if (buffer) this.ready.delete(name);
    this.prepare([name]);
    return buffer;
  }

  _arrived({ type, name, sampleRate, channels, error }) {
    if (type === 'placed') {
      this.askedPlaced.delete(name);
      if (error || !channels) return;
      const buffer = this.ctx.createBuffer(channels.length, channels[0].length, sampleRate);
      channels.forEach((c, i) => buffer.copyToChannel(c, i));
      this.placed.set(name, buffer);
      return;
    }
    if (type === 'reverb') {
      const cbs = this.reverbDone.get(name);
      this.reverbDone.delete(name);
      if (error || !channels || !cbs) return;
      const buffer = this.ctx.createBuffer(channels.length, channels[0].length, sampleRate);
      channels.forEach((c, i) => buffer.copyToChannel(c, i));
      for (const cb of cbs) cb(buffer);
      return;
    }
    this.asked.delete(name);
    if (error || !channels) return;
    const buffer = this.ctx.createBuffer(channels.length, channels[0].length, sampleRate);
    channels.forEach((c, i) => buffer.copyToChannel(c, i));
    this.ready.set(name, buffer);
  }
}
