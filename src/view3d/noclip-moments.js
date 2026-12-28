// Styrer de 15 taktile interaksjonene i Noclip i gåmodus (gen/noclip-moments.js):
// sjekker nærhet/E-handling, kjører fysiske 3D-effekter (view3d/moment-fx.js), lyder, lyspulser,
// låser opp utgangsdører (23, 25, 62) og gir kjøretillatelse til T-banen (3), flyet (39), båten (78) og taubanen (91).
import { DOOR } from '../core/doors.js';
import { NOCLIP_MOMENTS } from '../gen/noclip-moments.js';
import { posed } from './pose-cache.js';
import { switchClick } from '../audio/handling.js';
import { gateBuffer } from '../audio/gate.js';
import { playPhone } from '../audio/phone.js';
import { seamSound } from '../audio/seam-sounds.js';
import { noteAchievements } from './achievements.js';
import { feedTicket, createLightBeam, createWarmGlow, createWashMotion } from './moment-fx.js';

const REACH = 2.2;
const BELT_MODES = [-1, 0, 1]; // baklengs → stopp → forover på nivå 66
const TICKET_STYLE = {
  3:  { stripe: '#2272a8', slotY: 1.18, out: 0.22, side: -0.22 },
  4:  { stripe: '#2f7fc0', slotY: 1.18, out: 0.22, side: -0.22 },
  25: { stripe: '#b86a24', slotY: 0.96, out: 0.22 },
  48: { stripe: '#c8a838', slotY: 0.96, out: 0.20, size: [0.10, 0.18] },
  62: { stripe: '#2b8a58', slotY: 0.96, out: 0.22 },
  91: { stripe: '#b84a32', slotY: 0.96, out: 0.22 },
};

export class NoclipMoments {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  get v() { return this.noclip.ex.v; }

  reset() {
    this.state = new Map();
    this.fx = [];
    this.timers = [];
    this.power = 1;
    this.light = null;
    this._zone = null;
  }

  _clearFx() {
    for (const f of this.fx) f.dispose?.();
    this.fx = [];
    this.timers = [];
    this.light = null;
    this.power = 1;
  }

  _zoneNow() {
    const z = this.noclip.zones;
    return this.noclip.run && z.active ? z.zone ?? null : null;
  }

  _state(depth) {
    if (!this.state.has(depth)) this.state.set(depth, { done: false, pass: false, on: false, beltIdx: 2 });
    return this.state.get(depth);
  }

  _near() {
    const zone = this._zoneNow();
    if (!zone?.level) return null;
    const w = this.v.walk.walker;
    let best = null, bestD = REACH;
    for (const o of zone.level.objects ?? []) {
      if (!o.moment) continue;
      const p = posed(zone.level, o);
      const pad = Math.min(1.6, Math.max(p.w, p.d) * 0.45);
      const d = Math.hypot(p.x - w.x, p.z - w.z) - pad;
      if (d < bestD) [best, bestD] = [o, d];
    }
    return best;
  }

  /** Sjekk før avgang på nivå 3 (metro), 39 (plane), 78 (sea) og 91 (cable). Returnerer { ok, hint }. */
  checkRide(depth) {
    const spec = NOCLIP_MOMENTS[depth];
    if (!spec?.need || this._state(depth).done) return { ok: true };
    return { ok: false, hint: spec.need };
  }

  /** WalkMode.doorLock for låste utgangsdører på nivå 23, 25 og 62 (aldri låst bakfra). */
  doorLock(i) {
    const level = this._zoneNow()?.level;
    if (!level || level.momentDoor !== i) return null;
    const depth = this.noclip.ex.depth;
    if (this._state(depth).done || this.v.walk.walker.x > (i % level.w) + 0.5) return null;
    return NOCLIP_MOMENTS[depth]?.need ?? null;
  }

  prompt() {
    const o = this._near();
    if (!o) return null;
    const { depth, role } = o.moment;
    const r = NOCLIP_MOMENTS[depth]?.roles?.[role];
    if (!r) return null;
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    return `${e} ${r.offPrompt && this._state(depth).on ? r.offPrompt : r.prompt}`;
  }

  use() {
    const o = this._near();
    const zone = this._zoneNow();
    if (!o || !zone?.world) return false;
    const { depth, role } = o.moment;
    const r = NOCLIP_MOMENTS[depth]?.roles?.[role];
    if (!r) return false;
    const st = this._state(depth);
    const pose = posed(zone.level, o);
    const world = zone.world;
    noteAchievements(this.v, { propUsed: 1 }, this.noclip._live());

    // Billett-/passautomat + sperre på nivå 3 (T-bane) og 91 (taubane).
    if (depth === 3 || depth === 91) {
      if (role === 'gate') return this._sound(st.done ? 'beep' : 'click'), this._say(st.done ? r.done : r.need, 4500), true;
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._print(world, pose, depth);
      return this._say(r.done, 5500), true;
    }

    // To-stegs boardingkort + skanner/bom på nivå 25 (flyplass) og 62 (parkering).
    if (depth === 25 || depth === 62) {
      if (role === 'pass') {
        if (st.pass) return this._say(r.again), true;
        st.pass = true;
        this._print(world, pose, depth);
        return this._say(r.done, 5500), true;
      }
      if (!st.pass) return this._sound('click'), this._say(r.need, 4500), true;
      if (st.done) return this._say(r.done, 3500), true;
      st.done = true;
      this._sound('beep');
      this._pulse([[0.18, 1.35], [0.5, 1]]);
      this._unlockDoor(zone);
      return this._say(r.done, 5500), true;
    }

    if (depth === 4) { // Bilvasken: kvittering + roterende børster + bom opp
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._print(world, pose, 4);
      this.fx.push(createWashMotion(world));
      this._pulse([[0.15, 0.55], [0.25, 1.25], [0.2, 0.75], [0.8, 1]]);
      return this._say(r.done, 5500), true;
    }

    if (depth === 16) { // Hotellbjella som får ekko fra dypet av lobbyen etter 3,3 s
      this._gateAudio('ding', 0.6);
      this._say(r.done, 3400);
      this.timers.push({
        t: 3.3,
        fn: () => { this._gateAudio('ding', 0.28, 0.55, 1800); this._pulse([[0.2, 0.72], [0.9, 1]]); this._say(r.echo, 5500); },
      });
      return true;
    }

    if (depth === 23) { // Kontorresepsjonen: hovednøkkel låser opp bakdøra
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._gateAudio('keys', 0.55);
      this._unlockDoor(zone);
      return this._say(r.done, 5500), true;
    }

    if (depth === 28) { // Kinoprojektoren: støvete stråle fra maskinromvinduet rett mot kinolerretet
      const l = zone.level;
      const booth = l.objects.find((x) => x.id === 'projectorbooth');
      const screen = l.objects.find((x) => x.id === 'cinemascreen');
      const bp = booth ? posed(l, booth) : null;
      const sp = screen ? posed(l, screen) : null;
      const from = bp ? [bp.x + 0.15, bp.y + bp.h * 0.5, bp.z] : [16, l.height - 1.4, l.h / 2];
      const to = sp ? [sp.x - 0.18, sp.y + sp.h * 0.5, sp.z] : [l.w - 14, 3.2, l.h / 2];
      const radius = sp ? sp.h * 0.54 : 3.2;
      return this._toggleFx(st, 'projector', r, 'click', [[0.25, 0.62], [3.0, 0.72], [1.5, 1]], () =>
        createLightBeam(world, { from, to, radius, color: 0xfff3d8, opacity: 0.16, light: 2.4, flicker: true }));
    }

    if (depth === 34) { // Viadukten: hovedsikringen slår inn med strømpuls
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._sound('click');
      this._gateAudio('transformer', 0.5);
      this._pulse([[0.22, 0.08], [0.25, 0.35], [0.25, 1.42], [1.2, 1]]);
      return this._say(r.done, 5500), true;
    }

    if (depth === 38) { // Modellbyen: gult miniatyrlys tennes i utstillingen
      return this._toggleFx(st, 'model', r, 'dingsoft', [[0.3, 0.52], [3.5, 0.58], [1.6, 1]], () =>
        createWarmGlow(world, { at: [40.5, 3.3, 22.5], color: 0xffcf70, intensity: 3.5, distance: 18, orb: 0.42 }));
    }

    if (depth === 39) { // Flyet på taket: rullebanelys + propellen starter på tomgang
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._sound('click');
      this._gateAudio('transformer', 0.45);
      if (world.flight?.plane) world.flight.plane.running = true;
      this._pulse([[0.15, 0.4], [0.3, 1.45], [0.9, 1]]);
      return this._say(r.done, 6000), true;
    }

    if (depth === 48) { // Kopien av møbelbutikken: kassa slår inn $34 og tenner varm glød
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._gateAudio('till', 0.6);
      this.fx.push(feedTicket(world, pose, TICKET_STYLE[48]));
      this.fx.push(createWarmGlow(world, { at: [pose.x, pose.y + 1.15, pose.z], color: 0xffd682, intensity: 2.6, distance: 12, orb: 0.22 }));
      return this._say(r.done, 5500), true;
    }

    if (depth === 53) { // Operasjonslampen: sterilt kjeglelys rett ned på bordet
      const cx = zone.level.w / 2, cz = zone.level.h / 2;
      return this._toggleFx(st, 'surgical', r, 'click', [[0.2, 0.65], [2.4, 0.78], [1.2, 1]], () =>
        createLightBeam(world, { from: [cx, 5.2, cz], to: [cx, 0.7, cz], radius: 2.8, color: 0xe6f8ff, opacity: 0.22, light: 4.5 }));
    }

    if (depth === 66) { // Pakkehallen: reverser → stopp → start samlebåndene
      st.beltIdx = (st.beltIdx + 1) % BELT_MODES.length;
      world.objects.setBeltRate?.(BELT_MODES[st.beltIdx]);
      this._sound('beep');
      return this._say(r.states[st.beltIdx], 4200), true;
    }

    if (depth === 78) { // Havna: fyrlykta tennes på moloen og løser ut båten
      if (st.done) return this._say(r.again), true;
      st.done = true;
      this._sound('click');
      if (this.v.walk.sound) seamSound(this.v.audio, 'ding', 0.45);
      const b = zone.level.sea?.beacon;
      if (b) this.fx.push(createWarmGlow(world, { at: b, color: 0xffe092, intensity: 4.0, distance: 65, orb: 0.9 }));
      return this._say(r.done, 5800), true;
    }

    return false;
  }

  update(dt) {
    const zone = this._zoneNow();
    if (zone !== this._zone) { this._clearFx(); this._zone = zone; }
    if (!zone || this.v.walk.paused) return;
    for (const f of this.fx) f.update?.(dt);
    for (let i = this.timers.length - 1; i >= 0; i--) {
      if ((this.timers[i].t -= dt) <= 0) this.timers.splice(i, 1)[0].fn();
    }
    if (!this.light) return;
    const s = this.light;
    s.t += dt;
    while (s.k < s.steps.length && s.t >= s.steps[s.k][0]) { s.t -= s.steps[s.k][0]; s.k++; }
    if (s.k >= s.steps.length) { this.light = null; this.power = 1; }
    else this.power = s.steps[s.k][1];
  }

  _print(world, pose, depth) {
    this._sound('beep');
    this._gateAudio('printer', 0.45);
    this.fx.push(feedTicket(world, pose, TICKET_STYLE[depth]));
  }

  _toggleFx(st, tag, r, sfx, pulse, make) {
    st.on = !st.on;
    if (sfx === 'click') this._sound('click'); else this._gateAudio(sfx, 0.45);
    this.fx = this.fx.filter((f) => f.tag !== tag || (f.dispose?.(), false));
    if (st.on) {
      const fx = make();
      fx.tag = tag;
      this.fx.push(fx);
      this._pulse(pulse);
    }
    return this._say(st.on ? r.done : r.off, 5000), true;
  }

  _pulse(steps) { this.light = { steps, k: 0, t: 0 }; }

  _unlockDoor(zone) {
    const d = zone.level?.momentDoor;
    if (d == null) return;
    if (zone.level?.meta) zone.level.meta[d] = (zone.level.meta[d] & ~3) | DOOR.OPEN;
    if (this.v.walk.level?.meta) this.v.walk.level.meta[d] = (this.v.walk.level.meta[d] & ~3) | DOOR.OPEN;
    zone.world?.doors?.set(d, DOOR.OPEN);
    if (this.v.walk.sound) this.v.audio.door(true);
  }

  _sound(kind) { if (this.v.walk.sound && this.v.audio) switchClick(this.v.audio, kind === 'beep'); }

  _gateAudio(name, gain = 0.5, pan = 0, cutoff = 6000) {
    if (!this.v.walk.sound || !this.v.audio?.ctx) return;
    const buf = gateBuffer(this.v.audio, name);
    if (buf) playPhone(this.v.audio, buf, pan, gain, cutoff);
  }

  _say(text, ms = 4200) { if (text) this.v.hud.flash(text, ms); }
}
