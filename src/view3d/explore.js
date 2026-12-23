// Utforsking i gåmodus: VHS-kassetter å finne, strømbrudd innimellom, og dører til ingensteds
// som fører videre til et nytt, generert nivå («Level 1», «Level 2» …). Nivåene finnes bare
// i gåmodus; går man ut, er man tilbake i rommet fra editoren. Stemningen (gen/moods.js) styrer
// strømbrudd, avvik, hvor feil rommene er og monsteret (view3d/scary.js).
import { nextLevel } from '../gen/endless.js';
import { getMood, moodLevel } from '../gen/moods.js';
import { getLevelSize } from '../gen/sizes.js';
import { Blackout } from './events.js';
import { Tapes } from './tapes.js';
import { TapeHunt } from './tape-hunt.js';
import { WindowGhost } from './window-ghost.js';
import { Darkness, wakeAtStart, wakeAtWayIn } from './nightmare.js';
import { Scary } from './scary.js';
import { ShiftPlay } from './shifts.js';
import { waitWhileWalking } from './walk-session.js';
import { LightsOut } from './lights-out.js';
import { SpotRun } from './spot.js';
import { DescentRun } from './descent.js';
import { NoclipRun } from './noclip.js';
import { ShiftRun } from './shift-run.js';
import { PoolDayRun } from './pool-day.js';
import { promptWorldProp, useWorldProp } from './noclip-props.js';
import { SeaBoat } from './sea-boat.js';
import { Microlight } from './microlight.js';
import { placeLevelTapes } from './tape-placing.js';
import { DESCENT } from '../gen/descent.js';
import { RunStats } from './run-summary.js';
import { noteAchievements } from './achievements.js';
import { loadRuns } from '../core/storage.js';
import { noclipBlackouts, noclipBlackoutTimes } from '../gen/noclip.js';
import { isOutdoor } from '../core/terrain.js';

const NEVER = { first: [1e9, 1e9], every: [1e9, 1e9] };

export class Explorer {
  constructor(viewer) {
    this.v = viewer;
    this.tapes = new Tapes();
    viewer.scene.add(this.tapes.group);
    this.hunt = new TapeHunt(this); // låste dører til kassettene er funnet, summing, fremgang
    this.windowGhost = new WindowGhost(viewer); // skikkelsen utenfor vinduene (Uncanny/Nightmare)
    this.darkness = new Darkness(viewer); // står man i mørket? (Nightmare: der jakter monsteret)
    this.levelFound = 0; // kassetter funnet før dette nivået (Nightmare: tatt = de herfra er tapt)
    this.scary = new Scary(viewer);
    this.shifts = new ShiftPlay(this); // rommet endrer seg bak ryggen på en (world/shifts.js)
    this.lightsOut = new LightsOut(this); // Game mode uten strøm: sikringsskap i stedet for kassetter
    this.spot = new SpotRun(this); // samme gang igjen og igjen (gen/spot.js)
    this.descent = new DescentRun(this); // ett forsøk, stadig dypere (gen/descent.js)
    this.noclip = new NoclipRun(this); // fra en butikk gjennom veggen og innover (gen/noclip.js)
    this.shift = new ShiftRun(this); // Night Shift: vaktrommet midt i navet (gen/shift.js)
    this.poolday = new PoolDayRun(this); // Pool Day: svømmehallen i fjellet (gen/pool-day.js)
    viewer.walk.sea = new SeaBoat(viewer); // båten på havet (gen/sea.js, Noclip 78)
    viewer.walk.plane = new Microlight(viewer, this); // mikroflyet over byen (gen/flight.js, Noclip 39)
    const noclip = this.noclip;
    viewer.walk.interact = {
      use: () => (this.descent.active && this.descent.stairs.use()) || this.lightsOut.use() || (this.poolday.active && this.poolday.use()) || (noclip.active && (noclip.pieces.use() || noclip.cable.use() || noclip.letters.use() || noclip.chalk.use() || noclip.camp.use() || noclip.things.use() || noclip.ending.use() || noclip.camp.lastUse())) || (!noclip.active && useWorldProp(viewer)),
      prompt: () => (this.descent.active ? this.descent.stairs.prompt() : null) ?? this.lightsOut.prompt() ?? (this.poolday.active ? this.poolday.prompt() : null) ?? (noclip.active ? noclip.pieces.prompt() ?? noclip.cable.prompt() ?? noclip.letters.prompt() ?? noclip.chalk.prompt() ?? noclip.camp.prompt() ?? noclip.things.prompt() ?? noclip.ending.prompt() ?? noclip.camp.lastPrompt() : promptWorldProp(viewer)),
    };
    this.tapeCount = null; // (dybde) → kassetter på nivået, når modusen bestemmer det
    this.blackout = this._newBlackout();
    this.depth = 0; // 0 = rommet fra editoren
    this.home = null; // rommet fra editoren mens man er på et generert nivå
    this.found = 0;
    this.total = 0;
    this.busy = false;
    this.stats = new RunStats(); // til oppsummeringen når man går ut (view3d/run-summary.js)
    this.lastSummary = null;
  }

  get mood() {
    return getMood(this.v.settings.mood);
  }

  /**
   * Man går i rommet fra editoren (eget, generert der eller et eksempel), ikke på et nivå fra en spillmodus: da er det ingen
   * kassetter, og dørene til ingensteds fører ingen steder – man utforsker sitt eget kart og havner ikke plutselig et annet sted.
   */
  get homeWalk() {
    return this.depth === 0 && !this._run() && !this.lightsOut.active;
  }

  /** Modusene med egen tilstand: den aktive styrer HUD-linjen og kan gripe inn når nivåer lages (beforeLevel, theme, prepare, arrive). */
  get runs() { return [this.spot, this.descent, this.noclip, this.shift, this.poolday]; }
  _run() { return this.runs.find((r) => r.active) ?? null; }

  /**
   * Gåmodus starter i rommet fra editoren – i sterkere stemninger en kopi med ødelagte lys og små
   * feil (rommet i editoren endres ikke; det settes tilbake når man går ut).
   */
  enter() {
    this._cancelTransition();
    const v = this.v;
    const changed = moodLevel(v.level, v.settings.mood, Math.random, { home: true });
    if (changed) {
      this.home = v.level;
      v.setLevel(changed, { explorer: true });
      v.walk.walker.settle(v.walk.level);
    }
    this._moodId = v.settings.mood;
    this.depth = 0;
    this.found = this.total = 0;
    this.stats.reset({ noclip: loadRuns().noclip ?? {}, deepest: this.hunt.progress.deepest, letters: this.noclip.letters.count });
    this.blackout = this._newBlackout();
    this.scary.reset(true); // true: lastes og forberedes nå (view3d/scary.js)
    this.shifts.reset();
    this.windowGhost.reset();
    this._placeTapes();
  }

  /** Ut av gåmodus: tilbake til rommet fra editoren. */
  exit() {
    this._cancelTransition();
    this.lastSummary = this._summary(); // før modusene stopper: de har tallene
    for (const r of [...this.runs, this.lightsOut]) r.stop();
    this.tapes.clear();
    this.hunt.stop();
    this.windowGhost.reset();
    this.scary.reset();
    this.v.storeys.setPower(1);
    this.v.walk.power = 1;
    if (this.home) {
      const home = this.home;
      this.home = null;
      this.depth = 0;
      this.v.setLevel(home, { explorer: true });
    }
  }

  /** Editoren har byttet rom mens man var på et generert nivå: det gjelder ikke lenger. */
  abandon() {
    this._cancelTransition();
    for (const r of [...this.runs, this.lightsOut]) r.stop();
    this.home = null;
    this.depth = 0;
  }

  update(dt) {
    const v = this.v;
    if (v.walk.paused) return;
    this.stats.update(dt, this.depth);
    if (this._moodId !== v.settings.mood) {
      // Ny stemning: nye tider for strømbruddene, og monsteret forsvinner om det ikke hører hjemme.
      this._moodId = v.settings.mood;
      this.blackout = this._newBlackout();
      this.shifts.reset();
      if (!this.mood.monster) this.scary.hide();
    }
    // Noclip: over skjøten til et nivå med (eller uten) strømbrudd – likt om man gikk dit eller fortsatte der. Aldri midt i et.
    if (this.noclip.active && this.blackout.phase === 'idle' && this._blackoutsOn() !== this.blackoutOn) this.blackout = this._newBlackout();
    const event = this.blackout.update(dt);
    // Noclip: lyset som dupper i noen nivåer (view3d/noclip-events.js) ganges inn.
    // Night Shift: lysrørene i hallen blafrer når man stirrer på skyggen gjennom glasset (view3d/shift-run.js _gaze).
    // Flyturen (Noclip 39): dagslys over byen – strømbrudd og dupper slår det ikke ut.
    const p = v.walk.level?.flight ? 1 : this.lightsOut.active ? this.lightsOut.update(dt) : this.blackout.power * (this.noclip.active ? this.noclip.things.power : 1) * (this.shift.active ? this.shift.power ?? 1 : 1);
    v.storeys.setPower(p); // hele bygget
    v.walk.power = p;
    this.tapes.setPower(p);
    if (v.walk.sound && (event === 'down' || event === 'up')) v.audio.power(event === 'down');
    const monster = this.mood.monster;
    if (monster && !this.busy && v.walk.level?.flight) this.scary.hide(); // flyturen: lufta er gulvruter for nettet, så skikkelsen holdes borte
    else if (monster && !this.busy) {
      const { chase } = this.mood;
      const dark = this.blackout.phase === 'dark' || this.lightsOut.dark || (!!chase?.inDarkness && this.darkness.update());
      const caught = this.descent.active ? () => this.descent.die() : this.noclip.active ? () => wakeAtWayIn(this) : chase?.caught === 'restart' ? () => wakeAtStart(this) : () => this.noclipAway();
      this.scary.shy = this.noclip.active && !chase; // Noclip: bare et sjeldent glimt langt unna, aldri på vei mot en – unntatt i Nightmare
      this.scary.update(dt, p, dark, monster === 'lurk' && !this.descent.lethal, caught, chase);
    }
    if (!this.busy && !this.noclip.active && !this.shift.active && !this.poolday.active) this.shifts.update(dt); // Noclip: skjøtene; Night Shift: fløyene
    if (!this.busy) this.windowGhost.update(dt, this.mood);
    const w = v.walk.walker;
    const got = this.tapes.pickUp(w.x, w.floorY, w.z, v.storeys.current);
    if (got) {
      this.found += got;
      if (v.walk.sound) v.audio.pickup();
      this.hunt.pickedUp(got);
    }
    if (!this.busy) this.hunt.update();
    if (!this.busy && this.lightsOut.active) this.lightsOut.hum();
    for (const r of this.runs) r.update(dt);
    const run = this._run();
    const where = run ? run.extra() : this.depth ? `${this.lightsOut.active ? 'LIGHTS OUT · ' : ''}LEVEL ${this.depth}` : null;
    const goal = this.spot.active || this.noclip.active ? null : this.lightsOut.active ? this.lightsOut.extra() : this.total ? `📼 ${this.found}/${this.total}` : null;
    const deepest = run || this.lightsOut.active ? null : this.hunt.extra();
    v.hud.setExtra([where, goal, deepest].filter(Boolean).join(' · '));
  }

  /** Monsteret tok deg: bildet rives opp, og du våkner et annet sted. (Ikke noclip(): this.noclip er Noclip-turen og skygget for den.) */
  noclipAway() {
    this.v.hud.glitch();
    this.goDeeper({ title: 'YOU NOCLIPPED', wait: 900 });
  }

  /**
   * Gjennom en dør til ingensteds: svart, nytt nivå, tittel – og videre. Alltid et nytt rom, aldri
   * tilbake til et man har vært i.
   * @param door døren man gikk gjennom ({ info: { x, z } }), eller null (noclip)
   */
  async goDeeper({ title = null, wait = 650, door = null } = {}) {
    const v = this.v;
    if (this.busy || v.walk.paused) return;
    if (this.spot.active) return this.spot.leave(door); // Spot the wrong: døren er svaret
    if (this.noclip.active) return; // Noclip: ingen dører til ingensteds (døren på nivå 100 går rett inn i butikken, gen/end-store.js)
    if (door && this.homeWalk) return; // et eget rom: dørene til ingensteds fører ingen steder (walk.exitsOff)
    if (door && !this.hunt.tryExit()) return; // låst til kassettene er funnet (noclip slipper gjennom)
    const transition = {};
    this._transition = transition;
    const current = () => this._transition === transition;
    this.busy = true;
    v.hud.fade(true);
    if (v.walk.sound && !title && !door?.stairs) v.audio.door(true); // trappen ned (view3d/descent-stairs.js) har åpnet sin
    try {
      if (!(await waitWhileWalking(v, wait, current))) return;
      this.home ??= v.level;
      this.depth++;
      const run = this._run();
      run?.beforeLevel?.(this.depth);
      const { anomalies } = this.mood;
      const { scale } = getLevelSize(v.settings.levelSize);
      const next = nextLevel(this.depth, v.world.theme.id, Math.random, this.descent.active ? { corridor: 0, floors: false } : this.lightsOut.active ? { ...anomalies, rare: false } : anomalies, this.descent.active ? scale * DESCENT.SCALE : scale, run?.theme?.(this.depth));
      const { label, kind } = next;
      // Genererte nivåer gjøres feil etter stemningen (ikke korridorene – de må beholde mønsteret).
      const level = ((kind === 'room' || kind === 'halls') && moodLevel(next.level, v.settings.mood, Math.random)) || next.level; // ikke de sjeldne (gen/rare-levels.js): trapperommet og broen må være like
      run?.prepare?.(level, this.depth);
      this.arrive(level);
      if (next.level.variant) noteAchievements(v, { seen: `${level.theme}:${next.level.variant}` }); // variantene teller i alle moduser
      this.hunt.reached(this.depth);
      v.hud.title(title ?? `LEVEL ${this.depth}`, title ? `Level ${this.depth} – ${label}` : label);
      await waitWhileWalking(v, 250, current);
    } finally {
      if (current()) this._cancelTransition();
    }
  }

  /**
   * Inn på et nytt nivå: verdenen, gåingen, hendelsene og kassettene. rand: tilfeldighetene for
   * kassettene; loops: false gjør plasseringen uavhengig av de uendelige gangene (likt for alle).
   */
  arrive(level, rand = Math.random, { loops = true } = {}) {
    const v = this.v;
    this.stats.leaving(v.walk.walker); // avstanden på nivået man forlater (walk.enter nullstiller den)
    v.setLevel(level, { explorer: true });
    v.walk.enter();
    this.blackout = this._newBlackout();
    this.scary.reset(true);
    this.shifts.reset();
    this.windowGhost.reset();
    this._placeTapes(rand, loops);
    if (this.lightsOut.active) {
      // Lights out: ingen kassetter – sikringsskapene er målet.
      this.tapes.clear();
      this.found = this.total = 0;
      this.lightsOut.arrive();
    }
    if (this.spot.active) {
      // Spot the wrong: bare gangen. Ingen kassetter, ingen hendelser.
      this.tapes.clear();
      this.found = this.total = 0;
    }
    this._run()?.arrive?.();
  }

  /** Oppsummeringen av turen (view3d/run-summary.js), eller null: modusene med egen resultatside får ingen. */
  _summary() {
    if (this.spot.active || this.descent.active) return null; // slutter selv
    if (this.poolday.active) return this.poolday.summary(); // Pool Day: én setning (view3d/pool-keep.js)
    const walker = this.v.walk.walker;
    if (this.noclip.active) {
      const { best, far } = this.noclip.run;
      return this.stats.summary({ mode: 'noclip', walker, depth: best, distance: far, letters: this.noclip.letters.count - this.stats.before.letters });
    }
    return this.stats.summary({ mode: this.lightsOut.active ? 'lights' : 'tapes', walker, tapes: this.found });
  }

  _cancelTransition() {
    this._transition = null;
    this.busy = false;
    this.v.hud.fade(false);
  }

  /**
   * Om strømmen kan gå her. Lights out styrer strømmen selv; i Noclip kommer strømbruddene først når brevene forteller om dem, og
   * ikke i alle stemninger (gen/noclip.js). Under åpen himmel (landskapet, core/terrain.js) går ikke sola ut.
   */
  _blackoutsOn() {
    const zones = this.noclip?.active && this.noclip.zones;
    const outdoor = this.v.level && isOutdoor(this.v.level);
    return !(outdoor || this.lightsOut?.active || (zones && !(zones.active && !zones.zone?.store && noclipBlackouts(zones.c + 1, this.v.settings.mood))));
  }

  _newBlackout() {
    this.blackoutOn = this._blackoutsOn();
    return new Blackout(Math.random, this.blackoutOn ? (this.noclip?.active ? noclipBlackoutTimes(this.v.settings.mood, this.mood.blackout) : this.mood.blackout) ?? NEVER : NEVER);
  }

  /** Kassetter bare på genererte nivåer: i et eget rom (homeWalk) er det ingen å finne. */
  _placeTapes(rand = Math.random, avoidLoops = true) {
    if (!this.homeWalk) return void placeLevelTapes(this, rand, avoidLoops);
    this.tapes.clear();
    this.levelFound = this.total = this.found;
  }
}
