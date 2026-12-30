// Tingene fra brevene i Noclip som gjør noe i gåmodus (gen/story-more.js): lappene fra andre leses med E (teksten i NOTES), og
// høyttaleren i taket over bassenget på nivå 26 sier navnet ut over vannet av og til – speech/ellis.mp3 (audio/speech.js), om
// den finnes; uten den er høyttaleren stille. Bare i området man er i, og ikke på pause. Risten som puster: audio/placed-sources.js.
import { posed } from './pose-cache.js';
import { NOTES } from '../gen/story-more.js';
import { paSubtitle } from '../gen/pa-subtitles.js';
import { getLanguage } from '../core/i18n.js';
import { PA_PROFILES, paBuffer, playPaSpeaker } from '../audio/pa-speaker.js';

export const NOTES_VIEW = {
  REACH: 1.6, // m: nær nok til å lese lappen
  VOICE: 'ellis', // speech/ellis.mp3 (standard når o.speak === true)
  HEAR: 34, // m: så langt unna høres takhøyttaleren
  EVERY: [14, 26], // s mellom gangene den snakker (standard)
};

export class NoclipNotes {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.wait = 4;
    this._lastLevel = null;
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this.wait = 4;
    this._lastLevel = null;
    this.v.hud?.clearSubtitle?.();
  }

  _level() {
    const zones = this.noclip.zones;
    return this.noclip.run && zones.active ? zones.zone?.level ?? null : null;
  }

  _from(level, o) {
    const p = posed(level, o);
    const w = this.v.walk.walker;
    const [dx, dz] = [p.x - w.x, p.z - w.z];
    const d = Math.hypot(dx, dz);
    return { d, pan: (dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw)) / Math.max(0.5, d) };
  }

  _note() {
    const level = this._level();
    return level?.objects.find((o) => o.id === 'note' && this._from(level, o).d < NOTES_VIEW.REACH) ?? null;
  }

  prompt() {
    return this._note() ? `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} read the note` : null;
  }

  /** E ved en lapp: teksten. Returnerer true når den ble lest. */
  use() {
    const o = this._note();
    if (!o) return false;
    this.v.hud.flash(`“${(NOTES[o.v] ?? NOTES[0]).text}”`, 7000);
    return true;
  }

  /** Takhøyttalere i Noclip (nivå 10, 26, 41, 48, 62): spiller sin egen PA-melding romlig fra der den henger. */
  update(dt) {
    const level = this._level();
    if (!level || this.v.walk.paused) return;
    if (level !== this._lastLevel) {
      this._lastLevel = level;
      this.wait = 4.2; // hørbar like etter ankomst i nivåer med PA-høyttaler
      this.v.hud?.clearSubtitle?.();
    }
    if ((this.wait -= dt) > 0) return;
    const o = level.objects.find((q) => q.speak);
    if (!o) { this.wait = 6; return; }
    const clip = typeof o.speak === 'string' ? o.speak : NOTES_VIEW.VOICE;
    const [lo, hi] = PA_PROFILES[clip]?.every ?? NOTES_VIEW.EVERY;
    this.wait = lo + Math.random() * (hi - lo);
    const { d, pan } = this._from(level, o);
    if (d > NOTES_VIEW.HEAR) { this.wait = 3; return; }
    const showSub = (dur = 5.2) => {
      const sub = paSubtitle(clip, getLanguage());
      if (sub) this.v.hud?.showSubtitle?.(sub, Math.max(3200, Math.round(dur * 1000 + 1000)));
    };
    const engine = this.v.audio;
    if (!this.v.walk.sound || !engine.ctx) { showSub(); return; }
    paBuffer(engine.ctx, clip).then((buffer) => {
      if (!buffer || this._level() !== level || this.v.walk.paused) return;
      this.wait = Math.max(this.wait, buffer.duration + lo * 0.65);
      playPaSpeaker(engine, clip, buffer, pan * 0.72, 1 - d / NOTES_VIEW.HEAR);
      showSub(buffer.duration);
    });
  }
}
