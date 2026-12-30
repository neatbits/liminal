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
import { feedTicket, TICKET_STYLE, createLightBeam, createWarmGlow, createWashMotion, createStackLights, createNightShift } from './moment-fx.js';
import { createCinemaSlideshow } from '../world/cinema-slideshow.js';

const REACH = 2.2;
const BELT_MODES = [-1, 0, 1]; // baklengs → stopp → forover på nivå 66
const TICKET_ROLES = new Set(['ticket', 'wash', 'pass', 'till', 'meter']);

export class NoclipMoments {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  get v() { return this.noclip.ex.v; }

  reset() {
    this.state = new Map(); this.fx = []; this.timers = [];
    this.power = 1; this._holdPower = 1; this.light = null; this._zone = null;
  }

  _clearFx() {
    for (const f of this.fx) f.dispose?.();
    this.fx = []; this.timers = []; this.light = null; this.power = 1; this._holdPower = 1;
  }

  _zoneNow() {
    const z = this.noclip.zones;
    return this.noclip.run && z.active ? z.zone ?? null : null;
  }

  _state(depth) {
    if (!this.state.has(depth)) this.state.set(depth, { done: false, pass: false, on: false, beltIdx: 2, ticket: null });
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
    const st = this._state(depth);
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (TICKET_ROLES.has(role) && st.ticket === 'printing') return 'Printing…';
    if (TICKET_ROLES.has(role) && st.ticket === 'ready') return `${e} ${TICKET_STYLE[depth]?.take ?? 'take the ticket'}`;
    return `${e} ${r.offPrompt && st.on ? r.offPrompt : r.prompt}`;
  }

  use() {
    const o = this._near();
    const zone = this._zoneNow();
    if (!o || !zone?.world) return false;
    if (zone !== this._zone) { this._clearFx(); this._zone = zone; }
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
      return this._ticketStep(world, pose, o, st, depth, r, 'done');
    }

    // To-stegs boardingkort + skanner/bom på nivå 25 (flyplass) og 62 (parkering).
    if (depth === 25 || depth === 62) {
      if (role === 'pass') return this._ticketStep(world, pose, o, st, depth, r, 'pass');
      if (!st.pass) return this._sound('click'), this._say(r.need, 4500), true;
      if (st.done) return this._say(r.done, 3500), true;
      st.done = true;
      this._sound('beep');
      this._pulse([[0.18, 1.35], [0.5, 1]]);
      this._unlockDoor(zone);
      return this._say(r.done, 5500), true;
    }

    if (depth === 4) { // Bilvasken: kvittering + roterende børster + bom opp
      return this._ticketStep(world, pose, o, st, 4, r, 'done', () => {
        this.fx.push(createWashMotion(world));
        this._pulse([[0.15, 0.55], [0.25, 1.25], [0.2, 0.75], [0.8, 1]]);
      });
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

    if (depth === 28) { // Kinoprojektoren: svak støvete stråle + 16mm arkiv-lysbildeshow + dempet salbelysning!
      const l = zone.level;
      const booth = l.objects.find((x) => x.id === 'projectorbooth'), screen = l.objects.find((x) => x.id === 'cinemascreen');
      const bp = booth ? posed(l, booth) : null, sp = screen ? posed(l, screen) : null;
      const from = bp ? [bp.x + 0.15, bp.y + bp.h * 0.5, bp.z] : [16, l.height - 1.4, l.h / 2];
      const to = sp ? [sp.x - 0.18, sp.y + sp.h * 0.5, sp.z] : [l.w - 14, 3.2, l.h / 2];
      return this._toggleFx(st, 'projector', r, 'click', [[0.45, 0.55], [0.85, 0.22]], () => {
        if (booth) booth.off = false;
        this._holdPower = 0.22; // demp salbelysningen hele tiden mens projektoren går
        const beam = createLightBeam(world, { from, to, radius: sp ? sp.h * 0.48 : 2.8, color: 0xfff3d8, opacity: 0.048, light: 0.85, flicker: true });
        const show = screen ? createCinemaSlideshow(world, l, screen, { boothObj: booth, onAdvance: () => this._sound('click') }) : null;
        return {
          update(dt) { beam.update(dt); show?.update(dt); },
          dispose: () => { if (booth) booth.off = true; this._holdPower = 1; this.power = 1; beam.dispose(); show?.dispose(); },
        };
      });
    }

    if (depth === 34) { // Viadukten: hovedsikringen slår inn med strømpuls
      if (st.done) return this._say(r.again), true;
      st.done = true; this._sound('click'); this._gateAudio('transformer', 0.5);
      this._pulse([[0.22, 0.08], [0.25, 0.35], [0.25, 1.42], [1.2, 1]]);
      return this._say(r.done, 5500), true;
    }
    if (depth === 38) { // Modellbyen: gult miniatyrlys tennes i utstillingen
      return this._toggleFx(st, 'model', r, 'dingsoft', [[0.3, 0.52], [3.5, 0.58], [1.6, 1]], () =>
        createWarmGlow(world, { at: [40.5, 3.3, 22.5], color: 0xffcf70, intensity: 3.5, distance: 18, orb: 0.42 }));
    }
    if (depth === 39) { // Flyet på taket: rullebanelys + propellen starter på tomgang
      if (st.done) return this._say(r.again), true;
      st.done = true; this._sound('click'); this._gateAudio('transformer', 0.45);
      if (world.flight?.plane) world.flight.plane.running = true;
      this._pulse([[0.15, 0.4], [0.3, 1.45], [0.9, 1]]);
      return this._say(r.done, 6000), true;
    }

    if (depth === 48) { // Kopien av møbelbutikken: kassa slår inn $34, spretter opp skuffen og tenner varm glød
      return this._ticketStep(world, pose, o, st, 48, r, 'done', () => {
        this._gateAudio('till', 0.6);
        world.objects?.items?.find((it) => it?.userData.object?.id === 'register')?.userData.registerRig?.open('34.00');
        this.fx.push(createWarmGlow(world, { at: [pose.x, pose.y + 1.15, pose.z], color: 0xffd682, intensity: 2.6, distance: 12, orb: 0.22 }));
      });
    }
    if (depth === 49) return this._ticketStep(world, pose, o, st, 49, r, 'done'); // Parkeringsplassen: lørdagsbillett
    if (depth === 50) { // Bokmagasinet: varme leselys fra takarmaturene nedover midtgangen
      return this._toggleFx(st, 'stacks', r, 'transformer', [[0.18, 0.45], [0.25, 1.85], [0.6, 1.65]], () => {
        this._holdPower = 1.65; const fx = createStackLights(world, zone.level);
        return { dispose: () => { this._holdPower = 1; this.power = 1; fx.dispose(); } };
      });
    }
    if (depth === 53) { // Operasjonslampen: sterilt kjeglelys rett fra midten av kuppelen ned på bordet
      const l = zone.level, lamp = l.objects?.find((x) => x.id === 'theatrelamp' || x.id === 'surgicallamp');
      const lp = lamp ? posed(l, lamp) : null, cx = lp?.x ?? l.w / 2, cz = lp?.z ?? l.h / 2, fy = (lp?.y ?? 4.6) + 0.04;
      return this._toggleFx(st, 'surgical', r, 'click', [[0.2, 0.65], [2.4, 0.78], [1.2, 1]], () =>
        createLightBeam(world, { from: [cx, fy, cz], to: [cx, 0.55, cz], topRadius: 0.95, radius: 2.2, color: 0xe6f8ff, opacity: 0.19, light: 4.5 }));
    }
    if (depth === 59) { // Lampen i det lille huset på engen: skifter dag til natt (og tilbake) utenfor
      st.on = !st.on; this._sound('click');
      this.fx = this.fx.filter((f) => f.tag !== 'night' || (f.dispose?.(), false));
      const fx = createNightShift(world, st.on ? 1 : 0); fx.tag = 'night'; this.fx.push(fx);
      return this._say(st.on ? r.done : r.off, 5500), true;
    }
    if (depth === 66) { // Pakkehallen: reverser → stopp → start samlebåndene
      st.beltIdx = (st.beltIdx + 1) % BELT_MODES.length; world.objects.setBeltRate?.(BELT_MODES[st.beltIdx]);
      return this._sound('beep'), this._say(r.states[st.beltIdx], 4200), true;
    }
    if (depth === 78) { // Havna: fyrlykta tennes på moloen og løser ut båten
      if (st.done) return this._say(r.again), true;
      st.done = true; this._sound('click');
      if (this.v.walk.sound) seamSound(this.v.audio, 'ding', 0.45);
      const b = zone.level.sea?.beacon;
      if (b) this.fx.push(createWarmGlow(world, { at: b, color: 0xffe092, intensity: 4.0, distance: 65, orb: 0.9 }));
      return this._say(r.done, 5800), true;
    }
    if (depth === 83) { // Betonghallen (Beneath the Whale): natrium-flomlys over salen
      const l = zone.level, midZ = l.h / 2;
      return this._toggleFx(st, 'floodlight', r, 'transformer', [[0.2, 0.5], [0.4, 1.35], [1.0, 1]], () => {
        const b1 = createLightBeam(world, { from: [l.w * 0.28, l.height - 0.8, midZ - 5], to: [l.w * 0.62, 0.5, midZ + 2], radius: 3.4, color: 0xffd79e, opacity: 0.085, light: 2.8, flicker: true });
        const b2 = createLightBeam(world, { from: [l.w * 0.72, l.height - 0.8, midZ + 5], to: [l.w * 0.38, 0.5, midZ - 2], radius: 3.4, color: 0xffd79e, opacity: 0.085, light: 2.8, flicker: true });
        return { update(dt) { b1.update(dt); b2.update(dt); }, dispose() { b1.dispose(); b2.dispose(); } };
      });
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
    if (s.k >= s.steps.length) { this.light = null; this.power = this._holdPower ?? 1; }
    else this.power = s.steps[s.k][1];
  }

  _ticketStep(world, pose, o, st, depth, r, flag, onStart = null) {
    if (st[flag]) return this._say(r.again), true;
    const item = world.objects?.items?.find((it) => it?.userData.object === o);
    const setScreen = (txt) => item?.userData.setTicketStatus?.(txt);
    if (st.ticket === 'printing') return this._say('Printing…', 1500), true;
    if (st.ticket === 'ready') {
      st.ticketFx?.dispose?.();
      this.fx = this.fx.filter((f) => f !== st.ticketFx);
      st.ticketFx = null; st.ticket = 'taken'; st[flag] = true;
      this._sound('click'); setScreen('> TICKET COLLECTED');
      return this._say(r.done, 5500), true;
    }
    st.ticket = 'printing';
    this._sound('beep'); this._gateAudio('printer', 0.45);
    setScreen('> PRINTING TICKET...');
    onStart?.();
    const fx = feedTicket(world, pose, { ...TICKET_STYLE[depth], onReady: () => { st.ticket = 'ready'; setScreen('> TAKE TICKET BELOW [E]'); } });
    st.ticketFx = fx; this.fx.push(fx);
    return this._say('Printing… Press E to take it from the slot.', 2600), true;
  }
  _toggleFx(st, tag, r, sfx, pulse, make) {
    st.on = !st.on;
    if (sfx === 'click') this._sound('click'); else this._gateAudio(sfx, 0.45);
    this.fx = this.fx.filter((f) => f.tag !== tag || (f.dispose?.(), false));
    if (st.on) { const fx = make(); fx.tag = tag; this.fx.push(fx); this._pulse(pulse); }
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
