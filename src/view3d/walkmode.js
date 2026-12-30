// Gåmodus: kobler sammen gåeren, skliing, dører (E), lek i vannet, input, lyd og HUD-statistikk.
// Gåmodus jobber på en kopi av rommet, så dører man åpner ikke endrer selve rommet.
import { resolveSpawn } from '../core/spawn.js';
import { LIGHT, cloneLevel } from '../core/level.js';
import { DOOR, doorInfo, doorInReach, toggleDoor } from '../core/doors.js';
import { groundAt } from '../core/heights.js';
import { slideEntry } from '../core/slides.js';
import { Walker } from './walker.js';
import { Rider } from './rider.js';
import { WalkInput } from './input.js';
import { WaterPlay } from './water-play.js';
import { RcBoat } from './rc-boat.js';
import { Drift } from './drift.js';
import { CinematicCamera } from './cinematic.js';
import { Loops, textureRepeats } from '../world/anomalies.js';
import { glowSources } from '../core/objects.js';
import { windows } from '../core/windows.js';
import { WalkSession } from './walk-session.js';
import { staticLevel, humLevel } from './walk-sounds.js';
import { crawlPrompt } from '../core/crawl.js';
import { Flashlight } from './flashlight.js';
import { ChalkMarks } from './chalk-marks.js';
import { lockedDoor } from '../audio/tape-hum.js';
import { t } from '../core/i18n.js';

const SEALED = 'Locked.'; // dørene til ingensteds i en etasje med `sealed` (trapperommet, gen/stairwell.js)

// Input når noe annet har tatt tastene og musa (steer): man står stille.
const STILL = { forward: 0, strafe: 0, running: false, jumping: false, consumeLook: () => [0, 0] };

export class WalkMode {
  constructor({ canvas, hud, audio }) {
    this.canvas = canvas;
    this.hud = hud;
    this.audio = audio;
    this.walker = new Walker();
    this.rider = new Rider();
    this.input = new WalkInput(canvas);
    this.active = false;
    this.level = null;
    this.theme = null;
    this.field = null;
    this.sound = true;
    this.base = 0; // gulvhøyden i etasjen man går i (view3d/storeys.js)
    this._statsIn = 0;
    this.doors = null;
    this.climb = null; // stiger mellom etasjer (view3d/climb.js, settes av view3d/storeys.js)
    this.lift = null; // heiser (view3d/lifts.js, settes av view3d/storeys.js)
    this.interact = null; // annet man bruker med E: { use(), prompt() } (sikringsskap, view3d/lights-out.js)
    this.doorLock = null; // (i) → tekst når døren i rute i er låst (Noclip: view3d/noclip-things.js), ellers null
    this.steer = null; // (dt, input) → true når noe annet bruker tastene og musa denne rammen (det store kartet, view3d/minimap.js)
    this.power = 1; // strømmen (0..1): settes under strømbrudd (view3d/explore.js)
    this.mood = null; // stemningen (gen/moods.js), settes av visningen
    this.play = new WaterPlay(this);
    this.boat = new RcBoat(this); // lekebåten man kan styre i alle rom (view3d/rc-boat.js)
    this.sea = this.plane = null; // båten på havet og mikroflyet i Noclip (view3d/sea-boat.js, view3d/microlight.js; settes av view3d/explore.js)
    this.drift = new Drift(this); // drømmegange (G)
    this.cinematic = new CinematicCamera(this); // filmkamera for myke opptak (F7)
    this.flashlight = new Flashlight(); // F
    this.chalk = new ChalkMarks(); // R holdt nede: tegn med kritt på veggen (view3d/chalk-marks.js)
    this.world = null; // verdenen man går i (buildWorld): krittavlene henger i den
    this.session = new WalkSession(this);
  }

  get locked() { return this.input.locked; } get paused() { return this.session.paused; }
  get noDrift() { return !!this._noDrift; } set noDrift(on) { this._noDrift = !!on; this.hud.root.classList.toggle('no-drift', this._noDrift); if (this._noDrift) this.drift.set(false); }

  /** @param extras { objects, balls } fra buildWorld (ender og ballbinger i gåmodus) */
  setWorld(level, theme, field, doors = null, extras = {}) {
    const themeChanged = this.theme && this.theme.id !== theme.id;
    this.level = cloneLevel(level);
    this.lift?.sync(); // lukkede heisdører stenger døråpningen i kopien (view3d/lifts.js)
    this.doors = doors;
    this.play.setWorld(this.level, extras.objects, extras.balls, extras.water);
    this.world = extras.group ? extras : null;
    this.screens = glowSources(this.level).filter((g) => !g.lamp); // skjermene suser (lyktene, glowAt, gjør ikke det)
    this.loops = this._loops(theme); // ganger som er lengre innenfra enn utenfra
    this.windows = windows(this.level);
    this.drift.reset();
    this.theme = theme;
    this.field = field;
    if (this.active) {
      this.rider.path = null; // banen kan ha endret seg
      this.hud.setRiding(false);
      this.walker.settle(this.level);
      if (themeChanged && this.sound && !this.paused) this.audio.start(theme);
    }
  }

  /** Starter gåing fra rommets startpunkt (eller et gitt punkt). */
  enter({ anywhere = false, spawn: custom = null, storey = null } = {}) {
    this.climb?.stop();
    this.stairsDown?.stop();
    this.beforeEnter?.(storey);
    const spawn = custom ?? resolveSpawn(this.level) ?? (anywhere ? { ...this.level.spawn } : null);
    if (!spawn) return false;
    this.walker.reset(this.level, spawn);
    this.loops = this._loops(this.theme);
    this.play.reset();
    this.rider.path = null;
    this.input.reset();
    this.active = true;
    this.hud.setWalking(true);
    this.session.syncLock();
    return true;
  }

  exit() {
    this.arcade?.release();
    this.terminal?.release();
    this.limen?.release();
    this.boat.release();
    this.sea?.release();
    this.plane?.release();
    this.active = false;
    this.flashlight.off();
    this.chalk.end();
    this.hud.setChalk?.(false);
    this.climb?.stop();
    this.stairsDown?.stop();
    this.hud.setPrompt(null);
    this.rider.path = null;
    this.hud.setRiding(false);
    this.input.enabled = false;
    this.input.reset();
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.audio.stop();
    this.hud.setWalking(false);
    this.play.reset();
    this.drift.set(false); this.cinematic.set(false);
  }

  lock() {
    this.session.resume();
    if(this.session.touch)return; // phone controls must retain ordinary touch/pointer events
    this._requestLock();
  }

  /** Esc på pause: fortsetter bare om nettleseren gir musa tilbake (pointerlockchange → session.syncLock). */
  relock() {
    if (!this.active) return;
    if (this.session.touch) this.session.resume();
    else this._requestLock();
  }

  _requestLock() {
    const plain = () => { try { this.canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* støttes ikke (f.eks. mobil) */ } };
    try { this.canvas.requestPointerLock({ unadjustedMovement: true })?.catch?.(plain); } catch { plain(); }
  }

  setSound(on) {
    this.sound = on;
    this.audio.setEnabled(on);
    if (on && this.active && !this.paused) this.audio.start(this.theme);
  }

  /** Uendelige ganger – når stemningen har avvik (mood.anomalies.loops), eller alltid i et nivå med `endless` (glassbroen). */
  _loops(theme) {
    const laps = this.noLoops ? [0, 0] : (this.level.endless ?? (this.mood?.anomalies.loops ? [1, 2] : [0, 0])); // noLoops: Noclip (ingen tilbaketeleportering i f.eks. level 71)
    return new Loops(this.level, Math.random, laps, textureRepeats(theme), textureRepeats(theme, { loose: false }));
  }

  /**
   * En dør til ingensteds (med dørblad) – i gåmodus fører den videre (onExit), men ikke i et eget rom (exitsOff,
   * view3d/explore.js homeWalk): da er den bare en dør som ikke går opp.
   */
  isExit(x, z) {
    if (this.exitsOff?.()) return false;
    const d = doorInfo(this.level, x, z);
    return !!d?.oneSided && d.state !== DOOR.NONE;
  }

  /** E: åpner eller lukker døren man står foran – eller går gjennom en dør til ingensteds. */
  useDoor() {
    if (!this.active || this.paused || this.limen?.use() || this.arcade?.use() || this.terminal?.use() || this.sea?.use() || this.plane?.use() || this.boat.use() || this.play.putter.use() || this.play.hands.use() || this.climb?.use() || this.lift?.use() || this.interact?.use()) return;
    const w = this.walker;
    const door = doorInReach(this.level, w.x, w.z, w.yaw, 1.8, { exits: !this.exitsOff?.() });
    if (!door || this.rider.active) return;
    if (door.info.oneSided && this.level.sealed) return void this._locked(SEALED);
    if (door.info.oneSided) return this.onExit?.(door);
    const lock = this.doorLock?.(door.i);
    if (lock) return void this._locked(lock);
    const state = toggleDoor(this.level, door.i, w.x, w.z, 0.28);
    if (state === null) return;
    this.doors?.set(door.i, state);
    if (this.sound) this.audio.door(state === DOOR.OPEN);
  }

  /** En låst dør: håndtaket gir ikke etter (lyden fra kassettjakten, audio/tape-hum.js), og teksten. */
  _locked(text) {
    if (this.sound) lockedDoor(this.audio);
    this.hud.flash(text, 2200);
  }

  _prompt() {
    if (this.terminal?.active) return this.hud.setPrompt(null);
    const climb = !this.rider.active && (this.limen?.prompt() || this.arcade?.prompt() || this.terminal?.prompt() || this.sea?.prompt() || this.plane?.prompt() || this.boat.prompt() || this.play.putter.prompt() || this.play.hands.prompt() || this.climb?.prompt() || this.lift?.prompt() || this.interact?.prompt());
    if (climb) return this.hud.setPrompt(climb);
    const w = this.walker;
    const door = this.rider.active ? null : doorInReach(this.level, w.x, w.z, w.yaw, 1.8, { exits: !this.exitsOff?.() });
    const verb = door?.info.oneSided ? 'go through' : door?.info.state === DOOR.CLOSED ? 'open' : 'close';
    const locked = door?.info.oneSided ? (this.level.sealed ? t(SEALED) : this.exitLock?.()) : door ? this.doorLock?.(door.i) ?? null : null; // kassettjakten (view3d/tape-hunt.js), låste dører i Noclip
    const crawl = this.rider.active ? null : crawlPrompt(w, this.level, this.session.touch);
    const doorPrompt = this.session.touch ? `Tap Use to ${verb} the door` : t(`E – ${verb} the door`);
    this.hud.setPrompt(door ? locked ?? doorPrompt : crawl);
  }

  /** Går man framover inn i toppen av en sklie, tar sklien over. */
  _maybeSlide() {
    const w = this.walker;
    if (this.input.forward <= 0) return;
    const path = (this.level.slides.length && slideEntry(this.level, w.x, w.z, groundAt(this.level, w.x, w.z, w.floorY))) || this.dropAt?.(w);
    if (!path) return;
    this.rider.start(path, Math.hypot(w.vx, w.vz));
    w.stand();
    this.hud.setRiding(true);
  }

  _ride(dt, camera, input = this.input) {
    const landed = this.rider.update(dt, input);
    if (this.sound) this.audio.slide(landed ? 0 : this.rider.v);
    if (!landed) return this.rider.applyToCamera(camera);
    this.walker.land(this.level, landed);
    this._splash(landed.x, landed.z, landed.speed);
    this.walker.applyToCamera(camera);
    this.hud.setRiding(false);
  }

  /** Plask: bølger og ender som dyttes unna, et blågrønt glimt (bare i vann) og lyden. */
  _splash(x, z, speed) {
    this.play.splash(x, z);
    if (this.theme.pit !== 'balls') this.hud.splashFlash(speed);
    if (this.sound) this.audio.splash(speed);
  }

  update(dt, camera, flickerValues, changedGroups) {
    if (!this.active || this.paused || !this.level) return;
    // Det store kartet i Noclip (view3d/minimap.js) kan ta tastene og musa: da står man stille.
    const held = this.limen?.active || this.arcade?.active || this.terminal?.active || this.steer?.(dt, this.input);
    const input = held ? STILL : this.input;
    if (this.climb?.active) {
      this.climb.update(dt, input, camera);
    } else if (this.stairsDown?.active) {
      this.stairsDown.update(dt, input, camera); // ned trappen i The Descent (view3d/descent-stairs.js)
    } else if (this.sea?.active) {
      this.sea.update(dt, input, camera); // ved roret på havet: båten i stedet for gåeren
    } else if (this.plane?.active) {
      this.plane.update(dt, input, camera); // i mikroflyet over byen (Noclip 39)
    } else if (this.rider.active) {
      this._ride(dt, camera, input);
    } else {
      const [px, pz] = [this.walker.x, this.walker.z];
      const surface = this.walker.update(dt, this.cinematic.input(dt, (held ? null : this.drift.input(dt)) ?? input), this.level, this.theme);
      this.loops.update(px, pz, this.walker); // flyttes sømløst én periode tilbake i en uendelig gang
      if (surface && this.sound) this.audio.step(surface, (this.walker.down ? 0.45 : 1) * (0.35 + 0.65 * this.walker.scale)); // liten: lette trinn
      if (this.world?.snowFx) { this.world.snowFx.plow(this.walker.x, this.walker.z); if (surface === 'snow') this.world.snowFx.step(this.walker.x, this.walker.z, this.walker.yaw); }
      if (surface) this.onStep?.(surface, this.walker.down ? 0.45 : 1); // ekkoet i noen nivåer i Noclip (view3d/noclip-events.js)
      if (this.walker.splash) this._splash(this.walker.x, this.walker.z, this.walker.splash);
      this.walker.splash = 0;
      if (this.walker.bounced && this.sound) this.audio.step('foam', Math.min(1.6, 0.6 + this.walker.bounced * 0.12)); // duken på en trampoline
      this.walker.bounced = 0;
      this.walker.applyToCamera(camera);
      if (!held) this._maybeSlide();
      this.plane?.watch(dt); // utfor balkongen i flyturen: nivået på nytt
    }
    this.lift?.update(dt, camera); // heisene: dører, turen og etasjebyttet (view3d/lifts.js)
    camera.position.y += this.base; // etasjen man går i (view3d/storeys.js)
    this.flashlight.update(dt, camera);
    this.chalk.update(this); // krittstreken der man ser, mens R holdes
    this.play.update(dt, this.walker, this.rider.active, camera);
    this.boat.update(dt, camera);
    this.limen?.update(dt);

    if (this.sound) {
      for (const g of changedGroups) {
        const near = this.field
          .near(this.walker.x, this.walker.z, 7)
          .filter((l) => l.state === LIGHT.FLICKER && l.group === g)
          .map((l) => Math.hypot(l.x - this.walker.x, l.z - this.walker.z));
        if (near.length) this.audio.flickerBuzz(Math.min(...near));
      }
      const w = this.walker;
      this.audio.listen({ level: this.level, x: w.x, z: w.z, y: w.floorY, yaw: w.yaw, windows: this.windows, power:this.power });
      this.audio.update(dt, humLevel(this.field, this.walker, flickerValues) * this.power);
      this.audio.static(this.staticLevel ?? staticLevel(this.screens, this.walker)); // staticLevel: satt av Night Shift (TV-en viser kamerabildet)
    }

    this._statsIn -= dt;
    this._promptIn = (this._promptIn ?? 0) - dt;
    if (this._promptIn <= 0) {
      this._promptIn = 0.15;
      this._prompt();
    }
    if (this._statsIn <= 0) {
      this._statsIn = 0.5;
      this.hud.setStats(this.walker.distance, this.walker.explored(this.level));
    }
  }
}
