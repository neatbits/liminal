// Generativ ambient-musikk av og på (settings.music, N i gåmodus, verktøylinje og Pool Day-kontrollbord).
// Styrer HarmonicMusic inne i AudioEngine (audio/harmonic-synth.js) — ingen MP3-filer lastes.
import { FAMILIES } from '../core/harmonic-music.js';

const LABELS = {
  backrooms: 'Backrooms',
  pool: 'Pool hall',
  mall: 'After hours',
  arcade: 'Arcade glow',
  playroom: 'Music box',
  hotel: 'Hotel lobby',
  library: 'Quiet study',
  school: 'Empty corridor',
  city: 'City dusk',
  night: 'Night hall',
  subway: 'Subway',
  outdoor: 'Open sky',
  dunes: 'Open horizon',
};

export const TRACKS = Object.keys(FAMILIES).map((id) => ({ id, title: LABELS[id] ?? id }));

export class Music {
  constructor(audio = null) {
    this.audio = audio;
    this.on = false;
    this.volume = 0.8;
    this.pos = -1; // -1 = følger temaet automatisk; >= 0 = valgt modal stil (Pool Day)
  }

  get title() {
    return this.pos >= 0 ? TRACKS[this.pos]?.title ?? 'Ambient' : 'Auto';
  }

  get overrideFamily() {
    return this.pos >= 0 ? TRACKS[this.pos]?.id ?? null : null;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this._sync();
  }

  setOn(on) {
    const next = !!on;
    if (next === this.on) return;
    this.on = next;
    if (!this.on) this.pos = -1;
    this._sync();
  }

  /** Bytter til neste modale klangfarge (slår på musikken om den var av). */
  nextTrack() {
    if (!this.on) {
      this.on = true;
      this.pos = -1;
      this._sync();
      return this.title;
    }
    this.pos = (this.pos + 1) % TRACKS.length;
    this._sync();
    return this.title;
  }

  _sync() {
    this.audio?.setMusic?.(this.on, this.volume, this.overrideFamily);
  }
}
