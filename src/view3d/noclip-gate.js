// Sperren i Noclip i gåmodus (gen/noclip-gates.js, gen/gate-items.js): døren ut av nivået er låst til man har funnet nivåets ting og
// brukt den (E). Tingen lager en svak lyd av og til, fra der den står – hørbar lenger unna i store nivåer. Når den brukes, skjer det
// noe (en tekst, en lyd, lyset dupper, tingen snur seg eller er borte …), og litt etter går låsen i døren ut opp med et dunk derfra,
// og døren glir opp. Låste nivåer huskes resten av turen (også om området bygges på nytt), og døren er aldri låst fra den andre
// siden (man går tilbake). Bare i området man er i; frosset på pause, og lyden følger AudioEngine.
import { DOOR, toggleDoor } from '../core/doors.js';
import { posed } from './pose-cache.js';
import { launchSodaCan } from './soda-cans.js';
import { gateItem, UNLOCKED } from '../gen/gate-items.js';
import { gateBuffer, prepareGate } from '../audio/gate.js';
import { playPhone } from '../audio/phone.js';
import { feedPage } from './gate-page.js';
import { gateHint, sayHint, GATE_HINT } from '../world/gate-hint.js';

export const GATE_VIEW = {
  REACH: 1.8, // m: nær nok til å bruke tingen
  EVERY: [5.5, 8.5], // s mellom lydene fra tingen
  HEAR: [20, 48], // m: så langt unna høres den (små … store nivåer)
  UNLOCK: 1.8, // s fra man bruker tingen til låsen går
  HUSH: 1.7, // s: sangen bak veggene stopper en takt etter spilleren (event hush, nivå 9)
  LOCKED: 'Locked. Something on this level opens it – listen for it.',
  NIGHT: 5, // s: så lenge det tar før det er natt (event night)
  FIRST: 'Something on this level is ringing. The way on stays locked until you find it.', // første gang på nivå 1
};
// Lyset når tingen gjør noe med det: [tid (s), strøm] etter hverandre.
const LIGHT = {
  dim: [[0.25, 0.3], [1.4, 0.32], [1.2, 1]],
  dark: [[0.05, 0], [2.4, 0], [0.4, 1]],
  flicker: [[1.2, 'flicker'], [0.1, 1]],
  surge: [[0.18, 1.45], [0.9, 1.35], [1.1, 1]],
  pulse: [[0.35, 0.45], [0.35, 1.15], [0.35, 0.45], [0.9, 1]],
};
const FOG_PULSE = { rise: 1.1, fall: 2.2, peak: 1.55 };

export class NoclipGate {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  get v() {
    return this.noclip.ex.v;
  }

  reset() {
    this.opened = new Set(); // nivåene der tingen er brukt (turen)
    this.power = 1; // ganges inn i strømmen (view3d/noclip-things.js power)
    if (this.fogPulse && this.v.scene?.fog) this.v.scene.fog.density = this.fogPulse.base;
    this.fogPulse = null;
    this.light = null; // { steps, k, t }
    this.timers = []; // { t, fn }
    this.wait = 2;
    this.searching = 0;
    this.said = 0;
    this.level = null;
    this.nights = new Set(); // nivåene der det er natt (event night, landskapet): resten av turen
    this.feeds = new Set(); // nivåene der TV-ene viser deg (event feed, view3d/noclip-cctv.js): resten av turen
    this.dusk = null; // { depth, t }: natten som faller nå
    this.fogPulse = null; // { t, base }: tåken som puster ut når man bruker tingen
    for (const p of this.pages ?? []) p.dispose();
    this.pages = []; // arkene fra faksen (event page, view3d/gate-page.js)
  }

  _level() {
    const { run, zones } = this.noclip;
    return run && zones.active ? zones.zone?.level ?? null : null;
  }

  _token(level) {
    return level?.gate ? level.objects.find((o) => o.gate === level.gate.depth) ?? null : null;
  }

  _item3d(o) {
    return this.noclip.zones.zone?.world?.objects.items.find((it) => it?.userData.object === o) ?? null;
  }

  /** Avstand og panorering fra der man står til (x, z). */
  _from(x, z) {
    const w = this.v.walk.walker;
    const [dx, dz] = [x - w.x, z - w.z];
    const d = Math.hypot(dx, dz);
    return { d, pan: (dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw)) / Math.max(0.5, d) }; // høyre = (cos yaw, −sin yaw)
  }

  /** Spiller lyden `name` fra (x, z), svakere og mørkere lenger unna (hear: m der den nesten ikke høres). */
  _play(name, x, z, { gain = 0.5, hear = 30 } = {}) {
    const engine = this.v.audio;
    if (!this.v.walk.sound || !engine.ctx) return;
    const buffer = gateBuffer(engine, name);
    if (!buffer) return;
    const { d, pan } = this._from(x, z);
    const near = Math.max(0, 1 - d / hear);
    playPhone(engine, buffer, pan * 0.85, gain * (0.15 + 0.85 * near), 600 + 8000 * near * near);
  }

  _near() {
    const level = this._level();
    const o = this._token(level);
    if (!o || this.opened.has(level.gate.depth)) return null;
    const p = posed(level, o);
    return this._from(p.x, p.z).d < GATE_VIEW.REACH ? o : null;
  }

  prompt() {
    const o = this._near();
    if (!o) return null;
    return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} ${gateItem(o.gate).verb}`;
  }

  /** WalkMode.doorLock: døren ut er låst til tingen er brukt – men aldri fra den andre siden (på vei tilbake). */
  doorLock(i) {
    const level = this._level();
    if (level?.gate?.door !== i || this.opened.has(level.gate.depth)) return null;
    return this.v.walk.walker.x > (i % level.w) + 0.5 ? null : GATE_VIEW.LOCKED;
  }

  /** E ved tingen: det den gjør, og så går låsen opp. Returnerer true når den ble brukt. */
  use() {
    const o = this._near();
    if (!o) return false;
    const level = this._level();
    if (level !== this.level) this._enter(level); // før første bilde i området: ellers nullstiller update det som venter
    const item = gateItem(o.gate);
    this.opened.add(o.gate);
    const p = posed(level, o);
    if (item.strike) this._play(item.strike, p.x, p.z, { gain: 0.6, hear: 14 }); // tingen selv, der den står (en klokke man ringer på)
    if (item.does === 'sound') this._play(item.sound, p.x, p.z, { gain: 0.6, hear: 14 });
    if (item.does === 'event') this._event(item, o, p);
    if (o.id === 'radio') this._each(o, (q) => { q.off = false; }); // radioen man skrur på (nivå 45), spiller (audio/placed-sources.js)
    if (o.id === 'register') this.noclip.zones.zone?.world?.objects?.items?.find((it) => it?.userData.object === o)?.userData.registerRig?.open(o.display ?? '0.00');
    if (o.id === 'soda') launchSodaCan(this.v, o);
    if (item.text) this.v.hud.flash(item.text, 6500);
    this._after(GATE_VIEW.UNLOCK, () => this._unlock(level, !item.text));
    return true;
  }

  /** fn for gjenstanden o i området og for kopien gåmodusen bruker (samme rute). */
  _each(o, fn) {
    for (const l of new Set([this._level(), this.v.walk.level])) {
      const q = l?.objects.find((c) => c.id === o.id && c.x === o.x && c.z === o.z);
      if (q) fn(q);
    }
  }

  _after(t, fn) {
    this.timers.push({ t, fn });
  }

  _event(item, o, p) {
    const w = this.v.walk.walker;
    if (item.event === 'page' && this.noclip.zones.zone?.world) this.pages.push(feedPage(this.noclip.zones.zone.world, p));
    if (item.event === 'feed') this.feeds.add(o.gate); // TV-ene slår seg over til kameraet
    if (item.event === 'night') {
      this.nights.add(o.gate);
      this.dusk = { depth: o.gate, t: 0 };
    }
    if (item.event === 'fog' && this.v.scene?.fog) {
      this.fogPulse = { t: 0, base: this.fogPulse?.base ?? this.v.scene.fog.density };
    }
    if (LIGHT[item.event]) {
      this.light = { steps: LIGHT[item.event], k: 0, t: 0 };
      if (this.v.walk.sound) this.v.audio.power(true);
    }
    if (item.event === 'hush') { // sangen bak veggene stopper også (gen/scene-early.js: lydpunktene med hush)
      this._after(GATE_VIEW.HUSH, () => {
        for (const l of new Set([this._level(), this.v.walk.level])) for (const s of l?.soundSpots ?? []) if (s.hush) s.off = true;
      });
    }
    const item3d = this._item3d(o);
    if (item.event === 'turn' && item3d) item3d.rotateY(Math.PI);
    if (item.event === 'vanish' && item3d) {
      item3d.visible = false;
      if (item3d.userData.shadow) item3d.userData.shadow.visible = false;
    }
    if (!item.sound) return;
    const away = (dist) => [w.x - Math.cos(w.yaw + Math.PI / 2) * dist, w.z + Math.sin(w.yaw + Math.PI / 2) * dist]; // rett bak
    const far = () => {
      const a = Math.random() * Math.PI * 2;
      return [w.x + Math.cos(a) * 28, w.z + Math.sin(a) * 28];
    };
    const at = (xz, opts) => this._play(item.sound, xz[0], xz[1], opts);
    if (item.event === 'far' || item.event === 'vanish') this._after(item.event === 'vanish' ? 2.5 : 0.6, () => at(far(), { gain: 0.5, hear: 40 }));
    else if (item.event === 'behind') this._after(1.4, () => at(away(3), { gain: 0.5, hear: 12 }));
    else if (item.event === 'echo') {
      at([p.x, p.z], { gain: 0.55, hear: 14 });
      this._after(3, () => at(far(), { gain: 0.35, hear: 40 }));
    } else if (item.event === 'everywhere') at([w.x, w.z], { gain: 0.5, hear: 10 });
    else at([p.x, p.z], { gain: 0.55, hear: 14 });
  }

  /** Låsen går opp – hørt fra døren – og døren glir opp (i nivået man går i, om man fortsatt er der). */
  _unlock(level, say) {
    if (level !== this._level()) return;
    const i = level.gate.door;
    const [x, z] = [(i % level.w) + 0.5, Math.floor(i / level.w) + 0.5];
    this._play('unlock', x, z, { gain: 0.8, hear: 60 });
    if (say) this.v.hud.flash(UNLOCKED[this.said++ % UNLOCKED.length], 4000);
    const walk = this.v.walk;
    const state = toggleDoor(walk.level, i, x - 1, z, 0.28); // som om den ble dyttet fra vest: den går opp østover, bort fra en
    if (state === DOOR.OPEN) {
      walk.doors?.set(i, state);
      if (walk.sound) walk.audio.door(true);
    }
  }

  /** Hver ramme: lyden fra tingen, det som venter, og lyset. */
  update(dt) {
    const level = this._level();
    if (level !== this.level) this._enter(level);
    if (!level || this.v.walk.paused) return;
    this.timers = this.timers.filter((tm) => ((tm.t -= dt) > 0 ? true : (tm.fn(), false)));
    this._light(dt);
    this._fog(dt);
    this._night(dt);
    for (const page of this.pages) if (!page.done) page.done = page.update(dt);
    const o = this._token(level);
    if (!o || this.opened.has(level.gate.depth)) return;
    // Leter man lenge, blir lyden tydeligere, og til slutt kommer ett hint (world/gate-hint.js).
    const before = this.searching;
    this.searching += dt;
    if (sayHint(before, this.searching)) this.v.hud.flash(GATE_HINT.TEXT, 5000);
    if ((this.wait -= dt) > 0) return;
    const hint = gateHint(this.searching);
    const [lo, hi] = hint.every;
    this.wait = lo + Math.random() * (hi - lo);
    const hear = Math.min(GATE_VIEW.HEAR[1], Math.max(GATE_VIEW.HEAR[0], Math.hypot(level.w, level.h) * 0.4)) * hint.hear;
    const p = posed(level, o);
    this._play(gateItem(o.gate).hint, p.x, p.z, { gain: hint.gain, hear });
  }

  /** Nytt område: det som pågikk, stopper; lydene til tingen her lages i bakgrunnen. */
  _enter(level) {
    this.level = level;
    this.timers = [];
    if (this.light && this.v.walk.sound) this.v.audio.power(false); // lyset som duppet: lyden av det skal ikke bli hengende
    if (this.fogPulse && this.v.scene?.fog) this.v.scene.fog.density = this.fogPulse.base;
    this.fogPulse = null;
    this.light = null;
    this.power = 1;
    this.wait = 2;
    this.searching = 0; // s med leting i dette området (world/gate-hint.js)
    const o = this._token(level);
    if (!o) return;
    const item = gateItem(o.gate);
    prepareGate(this.v.audio, [item.hint, item.sound, item.strike].filter(Boolean));
    if (o.gate === 1 && !this.opened.has(1) && !this.taught) {
      this.taught = true; // én gang per økt
      this._after(5, () => this._level() === level && this.v.hud.flash(GATE_VIEW.FIRST, 6500));
    }
  }

  /** Natten i landskapet (world/build.js setNight): glir over når den faller, og står i det området resten av turen, også om det bygges på nytt. */
  _night(dt) {
    if (this.dusk && (this.dusk.t += dt) >= GATE_VIEW.NIGHT) this.dusk = null;
    if (!this.nights.size) return;
    this.noclip.zones.list.forEach((zone, i) => {
      if (!zone?.world?.setNight || !this.nights.has(i + 1)) return;
      const u = this.dusk?.depth === i + 1 ? this.dusk.t / GATE_VIEW.NIGHT : 1;
      const k = u * u * (3 - 2 * u);
      if (zone.world.nightK !== k) zone.world.setNight(k);
    });
  }

  _fog(dt) {
    const f = this.fogPulse;
    if (!f || !this.v.scene?.fog) return;
    f.t += dt;
    const total = FOG_PULSE.rise + FOG_PULSE.fall;
    if (f.t >= total) {
      this.v.scene.fog.density = f.base;
      this.fogPulse = null;
      return;
    }
    const u = f.t < FOG_PULSE.rise ? f.t / FOG_PULSE.rise : 1 - (f.t - FOG_PULSE.rise) / FOG_PULSE.fall;
    this.v.scene.fog.density = f.base * (1 + (FOG_PULSE.peak - 1) * u * u * (3 - 2 * u));
  }

  _light(dt) {
    const l = this.light;
    if (!l) return;
    l.t += dt;
    while (l.k < l.steps.length && l.t > l.steps[l.k][0]) l.t -= l.steps[l.k++][0];
    if (l.k >= l.steps.length) {
      this.light = null;
      this.power = 1;
      if (this.v.walk.sound) this.v.audio.power(false);
      return;
    }
    const [len, to] = l.steps[l.k];
    const from = l.k ? l.steps[l.k - 1][1] : 1;
    this.power = to === 'flicker' ? (Math.random() < 0.5 ? 0.15 : 1) : (from === 'flicker' ? 1 : from) + ((to - (from === 'flicker' ? 1 : from)) * l.t) / len;
  }
}
