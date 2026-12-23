// Å være i leiren i Noclip (view3d/noclip-camp.js): E ved lykta setter deg ned foran den (blikket senkes, hint og knapper blir borte;
// der slukker og tenner E lykta), og er den slukket, tennes den. E på luftmadrassen legger deg ned med hodet på puten og blikket mot
// taket. Er man trøtt nok, går øynene igjen etter en stund: svart, natten går, og man våkner av at lampene kommer på igjen og lykta har
// gått ut. E ved sekken eller teltet pakker leiren. Uten leiren (den står igjen et annet sted) kan man legge seg rett på gulvet: man sover, men er trøtt igjen
// etter CAMP.ROUGH. Går man (eller E), reiser man seg.
import * as THREE from 'three';
import { CAMP, fatigue, wokeAwake, nextSky } from '../core/camp.js';
import { setClockOffset } from '../world/live-clocks.js';
import { campSeats } from '../gen/camp-site.js';
import { posed } from './pose-cache.js';

export const REST = Object.freeze({
  ANGLE: 0.5, // rad: så rett må man se på det man bruker
  SIT: 0.8, // m lavere øyne når man sitter på bakken
  LIE: 1.38, // og når man ligger
  SLEEPY: 0.5, // så trøtt (fatigue k) må man være for å sovne
  DOZE: 3, // s man ligger før øynene begynner å gå igjen
  CLOSE: 3.5, // s de bruker på å gå igjen
  NIGHT: 4, // s svart
  WAKE: 3, // s de bruker på å åpne seg
});
const PROMPTS = { sit: 'sit by the lantern', light: 'light the lantern', mat: 'lie down and sleep', pack: 'pack up the camp' };
const MORNING = [
  'You slept. The lantern has gone out, and the lights are back on.',
  'Morning, or what passes for it here. The lights came back on while you slept.',
  'You wake up rested. Somewhere far off, a light clicks on.',
];
const SKY_WAKE = {
  golden: 'Golden light slips in. Hours passed while you slept.',
  dusk: 'Evening has settled in while you slept. The air feels cooler.',
  night: 'Night has fallen while you slept. Only the lantern is lit.',
};
const STRANGE = 'You wake up rested. The lantern is still lit, and the lights never came back on.'; // dypt inne (Uncanny): lykta lyser fortsatt
const ROUGH = [ // en natt på gulvet, uten leiren
  'You wake up stiff and cold on the floor. It will not last long.',
  'A few hours on the hard floor. Better than nothing, but not much.',
];
const look = new THREE.Vector3(), to = new THREE.Vector3();

export class CampRest {
  /** @param camp view3d/noclip-camp.js (NoclipCamp) */
  constructor(camp) {
    this.camp = camp;
    this.seat = null; // { kind: 'sit' | 'lie', x, z, yaw, drop }
    this.drop = 0;
    this.sleep = null; // { phase: 'doze' | 'close' | 'night' | 'wake', t }
    this.nights = 0;
  }

  get v() {
    return this.camp.v;
  }

  get asleep() {
    return this.sleep?.phase === 'night';
  }

  /** Det man kan bruke i leiren, når man står i området den er i. */
  _targets() {
    const zones = this.camp.noclip.zones, site = this.camp.state.site;
    if (!zones.active || !site || site.zone !== zones.c) return [];
    const level = zones.zone.level, out = [];
    for (const o of level.objects) {
      if (!o.camp) continue;
      const kind = o.id === 'camplight' ? (this.camp.to.flame < 0.5 ? 'light' : 'sit') : o.id === 'campmat' ? 'mat' : o.id === 'campkit' || o.id === 'tent' ? 'pack' : null;
      if (!kind) continue;
      const p = posed(level, o);
      out.push({ kind, x: p.x, y: p.y + Math.min(0.4, p.h * 0.6), z: p.z });
    }
    return out;
  }

  /** Det man ser på og når (nærmest midt i blikket), eller null. */
  _aimed() {
    const camera = this.v.camera;
    camera.getWorldDirection(look);
    let best = null, angle = REST.ANGLE;
    for (const t of this._targets()) {
      to.set(t.x, t.y + (this.v.walk.base ?? 0), t.z).sub(camera.position);
      const d = to.length();
      if (d > CAMP.REACH || d < 1e-3) continue;
      const a = look.angleTo(to);
      if (a < angle) [best, angle] = [t, a];
    }
    return best;
  }

  prompt(e) {
    if (this.seat) return null;
    const t = this._aimed();
    return t ? `${e} ${PROMPTS[t.kind]}` : null;
  }

  use() {
    if (this.seat) {
      if (this.seat.kind === 'sit') this._toggle(); // ved lykta: av og på (å gå reiser deg)
      else if (!this.sleep || this.sleep.phase === 'doze') this.stand();
      return true;
    }
    const t = this._aimed();
    if (!t) return false;
    if (t.kind === 'pack') this.camp.pack();
    else if (t.kind === 'light') this.camp.light(true);
    else this._down(t.kind === 'mat' ? 'lie' : 'sit');
    return true;
  }

  /** Ved lykta: slukk den (lampene i rommet kommer tilbake), eller tenn den igjen. */
  _toggle() {
    const on = this.camp.to.flame < 0.5;
    this.camp.light(on);
    this.v.hud.flash(on ? 'The lantern hisses back to life.' : 'You turn the lantern off. The lights in the room flicker back on.', 3000);
  }

  /** Legg deg rett på gulvet der du står (uten leiren): man sover, men ikke lenge. */
  floor() {
    const w = this.v.walk.walker, spot = { x: w.x, z: w.z, yaw: w.yaw };
    this._down('floor', { sit: spot, lie: spot });
  }

  /** Sett deg ned ved lykta, eller legg deg på madrassen eller gulvet (med søvnen om man er trøtt nok). */
  _down(kind, seats = campSeats(this.camp.state.site)) {
    const v = this.v, w = v.walk.walker;
    const { sit, lie } = seats;
    const flat = kind !== 'sit';
    const spot = flat ? lie : sit;
    this.seat = { kind, x: spot.x, z: spot.z, yaw: spot.yaw, drop: flat ? REST.LIE : REST.SIT, out: [sit.x, sit.z], zone: this.camp.noclip.zones.c };
    [w.yaw, w.pitch] = [spot.yaw, flat ? 1.1 : -0.12];
    w.seated = w.onGround = true;
    w.seatYaw = spot.yaw;
    w.weary = 1;
    v.hud.root.classList.add('resting');
    // På luftmadrassen i teltet kan man alltid legge seg og sove når man vil; på gulvet må man være trøtt.
    const canSleep = kind === 'lie' || (kind === 'floor' && fatigue(this.camp.state.awake).k >= REST.SLEEPY);
    this.sleep = flat && canSleep ? { phase: 'doze', t: 0 } : null;
    if (flat && !canSleep) v.hud.flash('You lie awake for a while. You are not tired yet.', 3500);
    else if (kind === 'sit') v.hud.flash('Move to get up. E turns the lantern off and on.', 3500);
  }

  /** Reis deg: på plassen foran lykta. */
  stand() {
    if (!this.seat) return;
    const v = this.v, w = v.walk.walker;
    [w.x, w.z] = this.seat.out;
    w.vx = w.vz = 0;
    w.seated = w.onGround = false;
    w.seatYaw = null;
    if (this.seat.kind !== 'sit') w.pitch = 0;
    this.seat = null;
    this.sleep = null;
    this.camp.eyes?.hold(0);
    v.hud.root.classList.remove('resting');
  }

  update(dt) {
    const v = this.v, w = v.walk.walker, input = v.walk.input;
    const site = this.camp.state.site, here = this.camp.noclip.zones.c;
    const gone = this.seat?.kind === 'floor' ? this.seat.zone !== here : !site || site.zone !== here;
    if (this.seat && gone) this.stand(); // leiren er pakket, eller man er et annet sted
    const awake = !this.sleep || this.sleep.phase === 'doze';
    if (this.seat && awake && (input.forward || input.strafe || input.jumping)) this.stand();
    if (this.seat) [w.x, w.z, w.vx, w.vz] = [this.seat.x, this.seat.z, 0, 0];
    this.drop += ((this.seat?.drop ?? 0) - this.drop) * Math.min(1, dt * 3);
    w.seatDrop = this.drop;
    if (this.sleep && !v.walk.paused) this._sleep(dt);
  }

  /** Søvnen: ligger en stund, øynene går igjen, svart natt, og så våkner man av lampene. */
  _sleep(dt) {
    const s = this.sleep, v = this.v, eyes = this.camp.eyes;
    s.t += dt;
    if (s.phase === 'doze' && s.t > REST.DOZE) [s.phase, s.t] = ['close', 0];
    else if (s.phase === 'close') {
      eyes.hold(Math.min(1, s.t / REST.CLOSE) ** 1.4 * (0.85 + 0.15 * Math.sin(s.t * 2.5)));
      if (s.t > REST.CLOSE) this._night();
    } else if (s.phase === 'night' && s.t > REST.NIGHT) this._wake();
    else if (s.phase === 'wake') {
      eyes.hold(1 - Math.min(1, s.t / REST.WAKE));
      if (s.t > REST.WAKE) this.sleep = null;
    }
  }

  _night() {
    const camp = this.camp, v = this.v;
    this.sleep = { phase: 'night', t: 0 };
    camp.eyes.hold(1);
    v.hud.fade(true);
    // Demper romlyden mykt mens man sover, og flytter døgnet og klokkene frem 5–7 timer.
    if (v.audio?.master && v.audio.ctx) v.audio.master.gain.setTargetAtTime(v.audio.volume * 0.35, v.audio.ctx.currentTime, 0.8);
    camp.state.awake = wokeAwake(this.seat?.kind === 'floor');
    camp.stage = fatigue(camp.state.awake).stage;
    if (this.seat?.kind !== 'floor') {
      const next = nextSky(camp.state.sky ?? v.level?.sky ?? 'day');
      camp.state.sky = next;
      camp.state.clockMs = (camp.state.clockMs ?? 0) + (5 + (this.nights % 3)) * 3600 * 1000;
      setClockOffset(camp.state.clockMs);
      camp.applySky(next);
    }
    camp.save();
  }

  _wake() {
    const camp = this.camp, v = this.v;
    this.sleep = { phase: 'wake', t: 0 };
    v.hud.fade(false);
    if (v.audio?.master && v.audio.ctx && v.audio.enabled && v.audio.playing) {
      v.audio.master.gain.setTargetAtTime(v.audio.volume, v.audio.ctx.currentTime, 0.9);
    }
    if (this.seat?.kind === 'floor') {
      v.hud.flash(ROUGH[this.nights++ % ROUGH.length], 6000);
      return;
    }
    const sky = camp.state.sky;
    const deep = camp.noclip.ex.depth >= 21 && ['uncanny', 'nightmare'].includes(v.settings.mood);
    const keepDark = sky === 'night' || (deep && this.nights % 2 === 1); // om natten (eller dypt inne) forblir kun lykta tent
    camp.flame = keepDark ? 1 : 0;
    camp.lamps = keepDark ? CAMP.LOW : camp.lamps;
    [camp.to, camp.lampsAt] = [{ lamps: keepDark ? CAMP.LOW : 1, flame: camp.flame }, null];
    const line = SKY_WAKE[sky] ?? (keepDark ? STRANGE : MORNING[this.nights % MORNING.length]);
    v.hud.flash(line, 6000);
    this.nights += 1;
  }

  stop() {
    this.stand();
    this.drop = 0;
    this.v.walk.walker.seatDrop = 0;
  }
}
