// Hendelsene i nivåene i Noclip i gåmodus (gen/noclip-events.js): lyset som dupper og kommer tilbake, ekkoet av fottrinnene, lyden
// langt borte og radioen (E slår den av og på; selve lyden er en lydkilde i rommet, audio/placed-sources.js). Bare i området man er i,
// og bare når nivåets stemning passer (noclipEvent). Det som har skjedd, huskes på hendelsen i området resten av turen, så det ikke
// skjer igjen når man går tilbake. Frosset på pause; lyden følger AudioEngine (aldri lyd etter mute, pause eller utgang).
import { noclipEvent } from '../gen/noclip-events.js';
import { noclipMood } from '../gen/noclip.js';
import { SEAM } from '../gen/zones.js';
import { posed } from './pose-cache.js';
import { eerieBuffer } from '../audio/eerie.js';
import { playPhone } from '../audio/phone.js';
import { switchClick } from '../audio/handling.js';

const ECHO = { delay: [0.3, 0.42], volume: 0.3, from: SEAM.S + 3 }; // fra så mange ruter inn (ikke i gangen)
const DIP = { stutter: 0.35, low: 0.3, hold: 2.2, rise: 1.5 }; // s og strøm (0..1)
const DISTANT = { prepare: 14, far: 50 }; // ruter før stedet lyden bestilles; m der den nesten ikke høres
const REACH = 1.6; // m: nær nok til å slå radioen av eller på

export class NoclipEvents {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this.power = 1; // ganges inn i strømmen (view3d/explore.js)
    this.pending = []; // ekkotrinnene som venter: { t, surface, volume }
    this.dip = null; // lyset som dupper: { t, hold, next }
    this.level = null;
  }

  /** Hendelsen i området man er i, om stemningen der tillater den. */
  _event() {
    const { run, zones } = this.noclip;
    const level = run && zones.active ? zones.zone?.level : null;
    if (level !== this.level) this._left(level);
    if (!level?.event) return null;
    return noclipEvent(zones.c + 1, noclipMood(zones.c + 1, zones.cap)) ? level.event : null;
  }

  /** Over skjøten: det som var i gang i forrige område, stopper. */
  _left(level) {
    this.level = level;
    this.pending = [];
    this.dip = null;
    this.power = 1;
  }

  /** WalkMode.onStep: et fottrinn. I et nivå med ekko kommer det igjen like etter, svakere. */
  step(surface, volume) {
    const event = this._event();
    if (event?.kind !== 'echo' || this.v.walk.walker.x < ECHO.from) return;
    this.pending.push({ t: ECHO.delay[0] + Math.random() * (ECHO.delay[1] - ECHO.delay[0]), surface, volume });
  }

  update(dt) {
    const v = this.v;
    const event = this._event();
    if (!event || v.walk.paused) return;
    const x = v.walk.walker.x;
    this.pending = this.pending.filter((p) => {
      if ((p.t -= dt) > 0) return true;
      if (v.walk.sound) v.audio.step(p.surface, p.volume * ECHO.volume);
      return false;
    });
    if (event.kind === 'brownout') this._brownout(dt, event, x);
    if (event.kind === 'distant' && !event.done) this._distant(event, x);
  }

  /** Lyset dupper når man er et stykke inn: stotrer, ligger lavt et par sekunder og kommer sakte tilbake. Aldri midt i et strømbrudd. */
  _brownout(dt, event, x) {
    const v = this.v;
    if (!this.dip && !event.done && x > event.x && this.noclip.ex.blackout.phase === 'idle') {
      event.done = true;
      this.dip = { t: 0, next: 0 };
      if (v.walk.sound) v.audio.power(true);
    }
    const dip = this.dip;
    if (!dip) return;
    dip.t += dt;
    const { stutter, low, hold, rise } = DIP;
    if (dip.t < stutter) {
      if ((dip.next -= dt) <= 0) [this.power, dip.next] = [Math.random() < 0.5 ? low * 0.5 : 1, 0.04 + Math.random() * 0.08];
    } else if (dip.t < stutter + hold) {
      this.power = low * (0.9 + 0.1 * Math.sin(dip.t * 23));
    } else if (dip.t < stutter + hold + rise) {
      const u = (dip.t - stutter - hold) / rise;
      this.power = low + (1 - low) * u * u * (Math.random() < 0.06 ? 0.4 : 1);
    } else {
      this.power = 1;
      this.dip = null;
      if (v.walk.sound) v.audio.power(false);
    }
  }

  /** Én lyd fra et fast sted langt borte når man er halvveis: retningen og avstanden høres (lavpass og styrke). */
  _distant(event, x) {
    const engine = this.v.audio;
    if (x > event.x - DISTANT.prepare) engine.eerie?.prepare([event.sound]); // laget i bakgrunnen (audio/eerie-pool.js)
    if (x < event.x) return;
    if (!this.v.walk.sound || !engine.ctx) return void (event.done = true);
    const buffer = engine.eerie ? engine.eerie.take(event.sound) : eerieBuffer(engine.ctx, event.sound);
    if (!buffer) return; // ikke klar ennå: neste bilde
    event.done = true;
    const w = this.v.walk.walker;
    const [dx, dz] = [event.at[0] - w.x, event.at[1] - w.z];
    const d = Math.hypot(dx, dz);
    const near = Math.max(0, 1 - d / DISTANT.far);
    const pan = (dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw)) / Math.max(1, d);
    playPhone(engine, buffer, pan * 0.8, 0.12 + 0.4 * near, 700 + 4500 * near * near);
  }

  /** Radioen nærmest, om man står nær nok: den i walk.level (lyden leses derfra) og den i området (så det huskes). */
  _radio() {
    const event = this._event();
    if (event?.kind !== 'radio') return null;
    const walk = this.v.walk;
    const here = walk.level.objects.find((o) => o.id === 'radio');
    if (!here) return null;
    const p = posed(walk.level, here);
    if (Math.hypot(p.x - walk.walker.x, p.z - walk.walker.z) > REACH) return null;
    return [here, this.level.objects.find((o) => o.id === 'radio' && o.x === here.x && o.z === here.z)];
  }

  prompt() {
    const radio = this._radio();
    if (!radio) return null;
    return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} turn the radio ${radio[0].off ? 'on' : 'off'}`;
  }

  /** E: slår radioen av eller på. Returnerer true når den ble brukt. */
  use() {
    const radio = this._radio();
    if (!radio) return false;
    const off = !radio[0].off;
    for (const o of radio) if (o) o.off = off;
    if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, !off); // bryteren klikker
    if (off && !radio[0].heard) {
      radio[0].heard = true;
      this.v.hud.flash('Click. It is very quiet in here without it.', 3500);
    }
    return true;
  }
}
