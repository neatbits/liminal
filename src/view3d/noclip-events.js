// Hendelsene i nivåene i Noclip i gåmodus (gen/noclip-events.js): lyset som dupper og kommer tilbake, ekkoet av fottrinnene, lyden
// langt borte og radioen (E slår den av og på; selve lyden er en lydkilde i rommet, audio/placed-sources.js). Bare i området man er i,
// og bare når nivåets stemning passer (noclipEvent). Det som har skjedd, huskes på hendelsen i området resten av turen, så det ikke
// skjer igjen når man går tilbake. Frosset på pause; lyden følger AudioEngine (aldri lyd etter mute, pause eller utgang).
import { noclipEvent } from '../gen/noclip-events.js';
import { noclipMood } from '../gen/noclip.js';
import { SEAM } from '../gen/zones.js';
import { DOOR, setDoor } from '../core/doors.js';
import { posed } from './pose-cache.js';
import { eerieBuffer } from '../audio/eerie.js';
import { playPhone } from '../audio/phone.js';
import { switchClick } from '../audio/handling.js';
import { noteAchievements } from './achievements.js';

const ECHO = { delay: [0.3, 0.42], volume: 0.3, from: SEAM.S + 3 }; // fra så mange ruter inn (ikke i gangen)
const DIP = { stutter: 0.35, low: 0.3, hold: 2.2, rise: 1.5 }; // s og strøm (0..1)
const WAVE = { dur: 4.4, min: 0.46 }; // s: to rolige bølgedaler i lysrørene
const DISTANT = { prepare: 14, far: 50 }; // ruter før stedet lyden bestilles; m der den nesten ikke høres
const CLOSE_DIST = 9.5; // m: når den åpne innerdøren glir stille igjen
const REACH = 1.6; // m: nær nok til å bruke radioen eller gummianden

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
    this.wave = null; // rolig lysbølge: { t }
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
    this.wave = null;
    this.power = 1;
  }

  /** WalkMode.onStep: et fottrinn. I `echo` gjentas det rett bak; i `shadowSteps` følger dempede trinn fra naborommet og stopper når du stopper. */
  step(surface, volume) {
    const event = this._event();
    const x = this.v.walk.walker.x;
    if (event?.kind === 'echo' && x >= ECHO.from) {
      this.pending.push({ t: ECHO.delay[0] + Math.random() * (ECHO.delay[1] - ECHO.delay[0]), surface, volume });
    } else if (event?.kind === 'shadowSteps' && !event.done && x >= SEAM.S + 5) {
      event.steps = (event.steps ?? 0) + 1;
      this._shadowIdle = 0;
      if (event.steps <= 8) this.pending.push({ t: 0.16 + Math.random() * 0.12, surface, volume: volume * 0.42, shadow: true });
      else event.done = true;
    }
  }

  update(dt) {
    const v = this.v;
    const event = this._event();
    if (!event || v.walk.paused) return;
    const x = v.walk.walker.x;
    this.pending = this.pending.filter((p) => {
      if ((p.t -= dt) > 0) return true;
      if (v.walk.sound) v.audio.step(p.surface, p.shadow ? p.volume : p.volume * ECHO.volume);
      return false;
    });
    if (event.kind === 'shadowSteps' && !event.done && (event.steps ?? 0) >= 3) {
      this._shadowIdle = (this._shadowIdle ?? 0) + dt;
      if (this._shadowIdle > 1.1) event.done = true; // spilleren stoppet og lyttet — trinnene i naborommet stilner
    }
    if (event.kind === 'brownout') this._brownout(dt, event, x);
    if (event.kind === 'wave') this._wave(dt, event, x);
    if (event.kind === 'lightsOff') this._lightsOff(dt, event, x);
    if ((event.kind === 'distant' || event.kind === 'muffled' || event.kind === 'pipeKnock') && !event.done) this._distant(event, x);
    if (event.kind === 'close' && !event.done) this._close(event, x);
  }

  /** Halve rommet slukkes stille bak/rundt deg med ett reléklikk og forblir dempet til du går ut av nivået. */
  _lightsOff(dt, event, x) {
    if (!event.done && x > event.x && this.noclip.ex.blackout.phase === 'idle') {
      event.done = true;
      if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, false);
    }
    if (event.done && this.power > 0.56) this.power = Math.max(0.56, this.power - dt * 0.9);
  }

  /** Rolig bølge i lysrørene: to myke dyp over ~4,4 s uten skarp flimring. */
  _wave(dt, event, x) {
    if (!this.wave && !event.done && x > event.x && this.noclip.ex.blackout.phase === 'idle') {
      event.done = true;
      this.wave = { t: 0 };
      if (this.v.walk.sound) this.v.audio.power(true);
    }
    if (!this.wave) return;
    this.wave.t += dt;
    if (this.wave.t >= WAVE.dur) {
      this.power = 1;
      this.wave = null;
      if (this.v.walk.sound) this.v.audio.power(false);
      return;
    }
    const u = this.wave.t / WAVE.dur;
    const env = Math.sin(Math.PI * u);
    const dip = 0.5 - 0.5 * Math.cos(Math.PI * 4 * u);
    this.power = 1 - (1 - WAVE.min) * env * (0.35 + 0.65 * dip);
  }

  /** En åpen innerdør glir rolig igjen når man kommer nær – eller en dempet dørlyd lenger inne om nivået ikke har dører. */
  _close(event, x) {
    const v = this.v;
    if (event.door !== undefined) {
      const w = v.walk.walker;
      const [dx, dz] = [(event.door % this.level.w) + 0.5, Math.floor(event.door / this.level.w) + 0.5];
      if (Math.hypot(dx - w.x, dz - w.z) > CLOSE_DIST) return;
      event.done = true;
      setDoor(v.walk.level, event.door % this.level.w, Math.floor(event.door / this.level.w), DOOR.CLOSED);
      v.walk.doors?.set(event.door, DOOR.CLOSED);
      if (v.walk.sound) v.audio.door(false);
      return;
    }
    if (!event.at) return void (event.done = true);
    this._distant({ ...event, sound: 'doorclose', set done(val) { event.done = val; }, get done() { return event.done; } }, x);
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
    const muffled = event.kind === 'muffled' || event.kind === 'pipeKnock';
    const cutoff = muffled ? 360 + 420 * near : 700 + 4500 * near * near;
    playPhone(engine, buffer, pan * 0.8, (muffled ? 0.16 : 0.12) + (muffled ? 0.24 : 0.4) * near, cutoff);
  }

  /** Gummianden fra Pool Day, om man står nær nok. */
  _duck() {
    const event = this._event();
    if (event?.kind !== 'duck') return null;
    const walk = this.v.walk;
    const here = walk.level.objects.find((o) => o.wrongDuck);
    if (!here) return null;
    const p = posed(walk.level, here);
    return Math.hypot(p.x - walk.walker.x, p.z - walk.walker.z) <= REACH ? here : null;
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

  /** TV-en med merkelig tekstmelding (`broadcast`), om man står nær nok. */
  _broadcast() {
    const event = this._event();
    if (event?.kind !== 'broadcast') return null;
    const walk = this.v.walk;
    const here = walk.level.objects.find((o) => o.broadcast);
    if (!here) return null;
    const p = posed(walk.level, here);
    return Math.hypot(p.x - walk.walker.x, p.z - walk.walker.z) <= REACH + 0.6 ? here : null;
  }

  prompt() {
    const radio = this._radio();
    if (radio) return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} turn the radio ${radio[0].off ? 'on' : 'off'}`;
    if (this._duck()) return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} squeeze the duck`;
    if (this._broadcast()) return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} read the screen`;
    return null;
  }

  /** E: slår radioen av eller på, klemmer gummianden, eller leser TV-skjermen. Returnerer true når den ble brukt. */
  use() {
    const radio = this._radio();
    if (radio) {
      const off = !radio[0].off;
      for (const o of radio) if (o) o.off = off;
      if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, !off); // bryteren klikker
      if (off && !radio[0].heard) {
        radio[0].heard = true;
        this.v.hud.flash('Click. It is very quiet in here without it.', 3500);
      }
      return true;
    }
    const tv = this._broadcast();
    if (tv) {
      if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, true);
      this.v.hud.flash(tv.broadcast, 4500);
      noteAchievements(this.v, { broadcast: 1 }, this.noclip._live());
      return true;
    }
    const duck = this._duck();
    if (!duck) return false;
    if (this.v.walk.sound && this.v.audio?.ctx) {
      const buf = this.v.audio.eerie?.take('squeak') ?? eerieBuffer(this.v.audio.ctx, 'squeak');
      if (buf) playPhone(this.v.audio, buf, 0, 0.35, 3200);
    }
    if (!duck.heard) {
      duck.heard = true;
      this.v.hud.flash("It is dry. You don't remember bringing it.", 4500);
    }
    return true;
  }
}
