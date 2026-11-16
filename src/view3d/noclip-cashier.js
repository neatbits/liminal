// Ekspeditøren bak kassen i butikken i Noclip (gen/noclip.js): E foran disken, og han sier én replikk (speech/, audio/speech.js),
// med teksten nederst. Én gang per tur: etterpå er det ingenting å trykke på. Også når butikken er lørdag fordi man har fullført før
// (gen/noclip-ending.js): en ny tur begynner der. I slutten er han borte (gen/end-store.js).
import { posed } from './pose-cache.js';
import { speechBuffer, playSpeech } from '../audio/speech.js';

export const CASHIER = {
  ID: 'cashier',
  REACH: 2.4, // m: man står foran disken, han bak den
  LINE: 'come_back_saturday',
  TEXT: '"Come back on a Saturday. It\'s nicer on Saturdays."',
  GAIN: 2, // fottrinnbussen demper (audio/engine.js stepBus)
};

export class NoclipCashier {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  /** Ny tur: han kan si det igjen. */
  reset() {
    this.spoken = false;
  }

  get v() {
    return this.noclip.ex.v;
  }

  /** Ekspeditøren når man står nær nok i den vanlige butikken, ellers null. */
  _near() {
    if (this.spoken || !this.noclip.run || this.noclip.zones.active) return null;
    const level = this.v.walk.level;
    if (!level) return null;
    const o = level.objects.find((it) => it.id === CASHIER.ID);
    if (!o) return null;
    const p = posed(level, o);
    const w = this.v.walk.walker;
    const d = Math.hypot(p.x - w.x, p.z - w.z);
    return d < CASHIER.REACH ? { dx: p.x - w.x, dz: p.z - w.z, d } : null;
  }

  prompt() {
    if (!this._near()) return null;
    if (this.v.audio.ctx) speechBuffer(this.v.audio.ctx, CASHIER.LINE); // klar før man trykker
    return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} talk to the cashier`;
  }

  /** E: replikken, fra den siden han står. Returnerer true når den ble brukt. */
  use() {
    const near = this._near();
    if (!near) return false;
    this.spoken = true;
    const v = this.v;
    v.hud.flash(CASHIER.TEXT, 4500);
    const engine = v.audio;
    if (!v.walk.sound || !engine.ctx) return true;
    const run = this.noclip.run;
    speechBuffer(engine.ctx, CASHIER.LINE).then((buffer) => {
      if (this.noclip.run !== run || v.mode !== 'walk' || v.walk.paused) return;
      const yaw = v.walk.walker.yaw;
      const pan = (near.dx * Math.cos(yaw) - near.dz * Math.sin(yaw)) / Math.max(0.5, near.d); // høyre = (cos yaw, −sin yaw)
      playSpeech(engine, buffer, pan * 0.6, CASHIER.GAIN);
    });
    return true;
  }
}
