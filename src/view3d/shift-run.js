// Night Shift i gåmodus (gen/shift.js, shift-graph.js, shift-ai.js): du sitter i vaktrommet midt i navet og kan bare snu hodet. Space
// løfter skjermen: kamerabildet fra ett punkt om gangen (← →), L spiller en lyd der for å lokke skyggen (view3d/shift-figure.js). Den beveger seg bare når
// ingen ser den – verken kameraet på skjermen eller du gjennom vinduene og døren. Klokka går fra 00:00 til 06:00 (SHIFT_LENGTH);
// står den usett i døren lenge nok, er natten over. Fløyene i natten er egne verdener lagt rundt navet (world/build.js).
import * as THREE from 'three';
import { shiftFacility, openNodes } from '../gen/shift-graph.js';
import { Stalker, SHIFT_LENGTH, NIGHTS } from '../gen/shift-ai.js';
import { Gaze } from '../gen/shift-gaze.js';
import { SHIFT, WINGS } from '../gen/shift.js';
import { buildWorld } from '../world/build.js';
import { floorAt } from '../core/heights.js';
import { mulberry32 } from '../core/rng.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { prepareGate } from '../audio/gate.js';
import { soundFrom, soundHere } from './shift-audio.js';
import { ShiftScreen } from './shift-screen.js';
import { shadowFigure } from './shift-figure.js';
import { ShiftMonitor } from './shift-monitor.js';
import { ShadowPath } from './shift-drift.js';
import { noteAchievements } from './achievements.js';

export const NIGHTS_TOTAL = 7;
/** Hørte den lyden, kommer fjerne fottrinn fra den kanten litt etter (s, styrke, lavpass Hz). Ellers ingenting. */
export const SHIFT_STEPS = { delay: 1.6, gain: 0.16, lowpass: 1300 };
const SEEN = ['guard', 'hub:N', 'hub:E', 'hub:S', 'hub:W']; // det man kan se selv fra vaktrommet
const frustum = new THREE.Frustum();
const matrix = new THREE.Matrix4();
const point = new THREE.Vector3();

/** «02:14 AM» etter t s av vakta. */
export function shiftClock(t) {
  const minutes = Math.min(360, Math.floor((t / SHIFT_LENGTH) * 360));
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return `${String(h === 0 ? 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')} AM`;
}

export class ShiftRun {
  /** @param explorer view3d/explore.js */
  constructor(explorer) {
    this.ex = explorer;
    this.run = null;
    this.facility = null;
    this.screen = new ShiftScreen(explorer.v.hud);
    this.monitor = new ShiftMonitor(this); // TV-en på pulten: kamerabildet og zoomen inn til den
    this.figure = shadowFigure();
    this.path = new ShadowPath(this); // hvor den står, og svevet når den drar mens man ser (view3d/shift-drift.js)
    explorer.v.scene.add(this.figure.group);
    this._key = (e) => this._onKey(e);
  }

  get active() {
    return this.run !== null;
  }

  /** Kalles når gåmodus er startet (view3d/game-mode.js). night: 1–7. */
  start({ night = 1 } = {}) {
    const ex = this.ex, v = ex.v;
    this.facility ??= shiftFacility();
    const f = this.facility;
    ex.home ??= v.level;
    ex.tapeCount = () => 0;
    v.walk.noDrift = true;
    v.setLevel(f.hub, { explorer: true });
    const open = Math.min(WINGS.length, night + 1);
    const options = { anisotropy: v.anisotropy, waterQuality: false, waterDetail: false, waterWaves: v.settings.waterWaves, grass: v.grassDensity };
    this.worlds = f.wings.slice(0, open).map((w) => {
      const world = buildWorld(w.level, options);
      world.group.position.set(w.offset[0], 0, w.offset[1]);
      world.setOutdoorView?.(true);
      v.scene.add(world.group);
      return world;
    });
    const nodes = openNodes(f, night);
    const cams = [...f.nodes.values()].filter((n) => n.cam && nodes.has(n.id)).map((n) => n.id);
    this.monitor.reset();
    this.run = { night, t: 0, ai: new Stalker(f, night, mulberry32(SHIFT.SEED + night)), monitor: false, cams, cam: 0, status: '', statusT: 0, end: null };
    this.gaze = new Gaze(NIGHTS[Math.min(NIGHTS.length, night) - 1].stare); // den tåler ikke å bli sett på lenge (gen/shift-gaze.js)
    this.power = 1;
    this.path.reset();
    const w = v.walk.walker;
    this.seat = { x: f.hub.spawn.x, z: f.hub.spawn.z };
    [w.x, w.z, w.yaw, w.pitch] = [this.seat.x, this.seat.z, 0, -0.05];
    w.seated = true; // i stolen: man kan se seg rundt, ikke gå (view3d/walker.js)
    w.seatYaw = 0; // kroppen vender mot pulten (view3d/player-body.js)
    this.screen.show(true);
    window.addEventListener('keydown', this._key, true);
    prepareGate(v.audio, ['doorclose', 'creak', 'chime', 'footsteps']);
    this.figure.warm(v.renderer, v.camera, v.scene);
    setTimeout(() => this.run && v.hud.flash('Space: the monitor. ← → to switch cameras, L to play a sound and draw it away. It only moves when nobody is watching.', 9000, { big: true }), 1200);
  }

  /** Punktets plass i verden (navet i origo, fløyene der de er lagt). */
  _world(n, y = 0) {
    const level = n.zone < 0 ? this.facility.hub : this.facility.wings[n.zone].level;
    const [ox, oz] = n.zone < 0 ? [0, 0] : this.facility.wings[n.zone].offset;
    return [ox + n.cell[0] + 0.5, floorAt(level, n.cell[0], n.cell[1]) + y, oz + n.cell[1] + 0.5];
  }

  _onKey(e) {
    const run = this.run, v = this.ex.v;
    if (!run || run.end || v.mode !== 'walk' || v.walk.paused) return;
    const step = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[e.code];
    if (e.code === 'Space') this._monitor(!run.monitor);
    else if (step) { // også med skjermen nede: TV-en på pulten viser det samme kameraet
      run.cam = (run.cam + step + run.cams.length) % run.cams.length;
      this.monitor.t = 0; // nytt bilde på TV-en med en gang
      this.screen.cut();
    } else if (e.code === 'KeyL') this._lure();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  _monitor(on) {
    const run = this.run, w = this.ex.v.walk.walker;
    if (on) run.look = [w.yaw, w.pitch];
    else if (run.look) [w.yaw, w.pitch] = run.look;
    run.monitor = on;
    if (on) this.screen.cut();
  }

  /** Lyd ved kameraet på skjermen, hørt gjennom skjermens høyttaler. Hørte skyggen det, kommer fjerne fottrinn litt etter (_steps). */
  _lure() {
    const run = this.run, v = this.ex.v;
    const r = run.ai.lure(run.cams[run.cam]);
    if (r === 'cooldown') return this._say(`Speaker recharging – ${Math.ceil(run.ai.cooldown)} s`);
    this._say('Sound played.');
    if (r === 'heard') run.steps = { t: SHIFT_STEPS.delay, node: run.ai.node }; // fottrinnene fra der den var
    soundHere(v, 'ring', 0.18, 2600);
  }

  _say(text) {
    this.run.status = text;
    this.run.statusT = 3;
  }

  /** Det man ser selv: punktene i navet som er i synsfeltet (vinduene er rundt hele rommet, døren står åpen). */
  _seen() {
    const v = this.ex.v;
    v.camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(v.camera.projectionMatrix, v.camera.matrixWorldInverse));
    return SEEN.filter((id) => frustum.containsPoint(point.set(...this._world(this.facility.nodes.get(id), 1.5))));
  }

  update(dt) {
    const run = this.run, v = this.ex.v;
    if (!run) return;
    const w = v.walk.walker;
    [w.x, w.z, w.vx, w.vz] = [this.seat.x, this.seat.z, 0, 0]; // i stolen
    for (const world of this.worlds) {
      world.setPower(1);
      world.update(v.time, v.flicker.values, v.camera);
    }
    if (run.end) return this._ending(dt);
    run.t += dt;
    if ((run.statusT -= dt) <= 0) run.status = '';
    if (run.steps && (run.steps.t -= dt) <= 0) this._steps();
    const eyes = run.monitor ? [] : this._seen();
    const watched = new Set(run.monitor ? [run.cams[run.cam]] : eyes);
    const tv = run.monitor || this.monitor.seen(frustum); // (frustum er satt av _seen når skjermen er nede)
    if (!run.monitor && tv) watched.add(run.cams[run.cam]); // TV-en på pulten viser det samme kameraet
    this._gaze(dt, watched, tv, eyes);
    const moved = run.ai.update(dt, watched);
    if (moved) this._heard(moved);
    this.path.update(dt, run.ai.node);
    this.figure.update(dt);
    if (run.ai.caught) return this._caught();
    if (run.t >= SHIFT_LENGTH) return this._dawn();
    const glass = this.monitor.update(dt, run.monitor, tv); // zoomen inn til TV-en og kamerabildet på den
    v.world?.objects?.setSignal?.(this.signal); // forstyrrelsen i bildet (etter at et nytt bilde er satt på)
    this.screen.update({ monitor: run.monitor, glass, cam: this.facility.nodes.get(run.cams[run.cam]).label, index: run.cam, time: shiftClock(run.t), night: run.night, status: run.status });
  }

  /**
   * Blikket (gen/shift-gaze.js): ser man skyggen for lenge, blir kamerabildet urolig – eller lysrørene i hallen blafrer, om man ser den
   * gjennom glasset – og så drar den mens man ser på: svever ut (view3d/shift-drift.js). Har den ingen steder å dra (ved døren, ved
   * lyden), faller bildet ut eller lyset går i stedet, og da er punktet usett. Lyden: et kort sus når bildet faller ut.
   */
  _gaze(dt, watched, tv, eyes) {
    const { run, gaze } = this, v = this.ex.v;
    const node = this.path.drift?.id ?? run.ai.node; // mens den svever ut, ser man fortsatt mot der den var
    const byCam = tv && run.cams[run.cam] === node;
    const byEye = eyes.includes(node);
    if (gaze.update(dt, watched.has(run.ai.node))) {
      const moved = run.ai.leave();
      if (moved) {
        gaze.cancel();
        this.path.leave(moved.from, moved.to);
        this._heard(moved);
      } else if (byCam) this._say('NO SIGNAL');
    }
    if (gaze.dropped) watched.delete(run.ai.node);
    // Forstyrrelsen som synes: litt først når det har bygget seg opp; lett mens den svever ut – man skal se den dra.
    const k = gaze.dropped ? 1 : this.path.drift ? 0.3 : Math.max(0, gaze.strain - 0.35) / 0.65;
    this.signal = !byCam ? 1 : gaze.dropped ? 0 : 1 - 0.7 * k ** 1.5; // gradvis: litt uro først, mye rett før det faller ut
    this.power = byEye ? (gaze.dropped ? 0.12 : Math.random() < k * k * 0.3 ? 0.35 : 1) : 1; // explore.js ganger det inn i hallen
    v.walk.staticLevel = byCam && gaze.dropped ? 0.35 : 0; // ellers ingen sus fra TV-en: den viser kamerabildet
  }

  /** Fjerne fottrinn fra der skyggen var, når den hørte lyden og går mot den. */
  _steps() {
    const [x, , z] = this._world(this.facility.nodes.get(this.run.steps.node));
    this.run.steps = null;
    soundFrom(this.ex.v, 'footsteps', [x, z], SHIFT_STEPS.gain, SHIFT_STEPS.lowpass, 0.7);
  }

  /** En dør går et sted når den kommer inn i hallen; ellers ingenting. */
  _heard({ to }) {
    if (!to.startsWith('hub:door')) return;
    const [x, , z] = this._world(this.facility.nodes.get(to));
    soundFrom(this.ex.v, 'doorclose', [x, z], 0.35, 2000);
  }

  _caught() {
    const run = this.run, w = this.ex.v.walk.walker;
    this._monitor(false);
    [w.yaw, w.pitch] = [Math.PI, 0.02]; // skjermene slukner, og når du ser opp, står den i døren
    run.end = { won: false, t: 0 };
    this.screen.show(false);
  }

  _dawn() {
    const v = this.ex.v;
    this._monitor(false);
    this.run.end = { won: true, t: 0 };
    this.figure.hide();
    v.hud.flash('06:00 AM. The lights in the hall come on, one row at a time.', 5000, { big: true });
    soundHere(v, 'chime', 0.4, 9000);
  }

  _ending(dt) {
    const end = this.run.end, v = this.ex.v;
    end.t += dt;
    if (!end.won) this.figure.update(dt); // røyken rundt den i døråpningen
    if (!end.won && end.t > 1.2 && !end.faded) {
      end.faded = true;
      v.hud.fade(true);
    }
    if (end.t > (end.won ? 4.5 : 3)) this.finish();
  }

  /** Over: lagrer fremgangen (neste natt er åpen etter en vunnet) og går ut til resultatsiden (viewer.options.onRun). */
  finish() {
    const { night, end, t } = this.run;
    const runs = loadRuns();
    const before = runs.shift ?? { reached: 1, won: 0, cleared: 0 };
    const shift = {
      reached: Math.min(NIGHTS_TOTAL, Math.max(before.reached ?? 1, end.won ? night + 1 : night)),
      won: (before.won ?? 0) + (end.won ? 1 : 0),
      cleared: Math.max(before.cleared ?? 0, end.won ? night : 0),
    };
    const saved = saveRuns({ ...runs, shift });
    noteAchievements(this.ex.v);
    this._end();
    this.ex.stats.skip();
    this.ex.v.exitWalk(false);
    this.ex.v.options.onRun?.({ mode: 'shift', won: end.won, night, time: shiftClock(t), next: Math.min(NIGHTS_TOTAL, night + 1), last: night >= NIGHTS_TOTAL, saved });
  }

  /** Gålinjen (view3d/explore.js): natten og klokka. */
  extra() {
    return this.run ? `NIGHT ${this.run.night} · ${shiftClock(this.run.t)}` : null;
  }

  stop() {
    this._end();
  }

  _end() {
    if (!this.run) return;
    const ex = this.ex;
    window.removeEventListener('keydown', this._key, true);
    this.screen.show(false);
    this.figure.hide();
    this.monitor.dispose();
    this.monitor = new ShiftMonitor(this);
    ex.v.walk.walker.seated = false;
    ex.v.walk.staticLevel = undefined; // TV-ene suser igjen som før (view3d/walkmode.js)
    this.power = 1;
    for (const world of this.worlds ?? []) {
      world.group.removeFromParent();
      world.dispose();
    }
    this.worlds = [];
    this.run = null;
    ex.tapeCount = null;
    ex.v.walk.noDrift = false;
  }
}
