// Noclip i gåmodus (gen/noclip.js): man starter i en vanlig møbelbutikk. Lener man seg mot firkanten på lagerveggen,
// glir man gjennom og havner i Level 0 – og derfra er det én sammenhengende verden uten dører (view3d/zones.js): hundre faste
// nivåer (gen/noclip-levels.js), og plutselig er man et annet sted. Man kan gå tilbake, og på det første nivået fører en firkant
// til butikken. På nivå 100 fører en dør rett inn i butikken (gen/end-store.js) – men den har forandret seg (view3d/noclip-ending.js).
// Stemningen blir verre jo lenger inn man er, uten å røre spillerens valg (quietMood).
import { storeLevel, recordNoclip, withResume } from '../gen/noclip.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { quietMood, lockMood } from './mood.js';
import { Zones } from './zones.js';
import { Minimap } from './minimap.js';
import { Letters } from './letters.js';
import { LETTER } from '../gen/letters.js';
import { levelName } from '../gen/variants.js';
import { noclipName } from '../gen/noclip-names.js';
import { NoclipEnding } from './noclip-ending.js';
import { noteAchievements } from './achievements.js';
import { NoclipIntro } from './noclip-intro.js';
import { LAST_LEVEL } from '../gen/noclip-levels.js';
import { objectsReady } from './objects-ready.js';
import { warmCoreShaders, warmCommonAudio } from './shader-warm.js';
import { compileFor } from './compile.js'; import { uploadTextures } from '../world/texture-strips.js';
import { warmCommonModels } from '../world/model-warm.js';
import { DOOR } from '../core/doors.js';
import { updateTallOne } from './tall-one.js';
import { NoclipThings } from './noclip-things.js';
import { NoclipChalk } from './noclip-chalk.js';
import { NoclipCamp } from './noclip-camp.js';
import { SeamPieces } from './seam-pieces.js';
import { Rides } from './noclip-rides.js';
import { NoclipPortal } from './noclip-portal.js';
import { jumpTo, testKeys } from './noclip-jump.js';
import { stopTape } from '../audio/cassette-player.js';
import { landmarkBreath } from '../audio/handling.js';

const STORE_HINT = 'Home & Home — just a small furniture store. Walk around outside or step in; the storeroom is at the back.';
const LANDMARKS = new Set([12, 39, 75, 78, 79, 88, 96, 100]);

export class NoclipRun {
  /** @param explorer view3d/explore.js */
  constructor(explorer) {
    this.ex = explorer;
    this.run = null; // { store, push, best, far }
    this.zones = new Zones(explorer.v);
    this.map = new Minimap(explorer.v); // nede til høyre, inne i områdene
    this.letters = new Letters(explorer.v); // brevene på veggene (gen/letters.js)
    this.ending = new NoclipEnding(this); // døren på nivå 100, tilbake i butikken: slutten (view3d/noclip-ending.js)
    this.intro = new NoclipIntro(this); // første tur: hintene i butikken (view3d/noclip-intro.js)
    this.things = new NoclipThings(this); // telefonen som ringer og den låste døren (view3d/noclip-things.js)
    this.chalk = new NoclipChalk(this); // krittbiten i lageret og sporet man tegner (view3d/noclip-chalk.js)
    this.camp = new NoclipCamp(this); // campingsettet, trøttheten og leiren (view3d/noclip-camp.js)
    this.pieces = new SeamPieces(this); // heisen, toget, svingdøra … i overgangene (view3d/seam-pieces.js)
    this.rides = new Rides(this); // taubanen på nivå 91 og T-banen på nivå 3 (view3d/noclip-rides.js)
    this.portal = new NoclipPortal(this); // sømløs gjennomgang gjennom den svarte rammen i lageret (uten loading)
    explorer.v.walk.doorLock = (i) => this.things.doorLock(i);
    this.zones.letterFor = (i) => (this.run ? this.letters.forZone(i) : null);
    // Et brev man har tatt, er borte fra området, også om det bygges på nytt når man går tilbake.
    this.letters.onTaken = (n) => {
      const zone = this.zones.zone;
      if (zone) zone.level.objects = zone.level.objects.filter((o) => !(o.id === LETTER.ID && o.n === n));
      noteAchievements(explorer.v, null, this._live()); // brevene (core/achievements.js)
    };
  }

  get active() { return this.run !== null; }

  /**
   * Kalles når gåmodus er startet (view3d/game-mode.js). resume (gen/noclip.js, noclipResume): rett inn ved inngangen til
   * området man var i sist, i stedet for i butikken. test (app/#noclip=57): en testtur som ikke lagrer noe, med PageUp/PageDown
   * til forrige/neste nivå (jump). mood: den verste stemningen turen får (valgt på siden før, gen/noclip.js noclipMood).
   */
  start({ resume = null, test = false, visit = false, mood } = {}) {
    const ex = this.ex;
    this.run = { store: null, push: 0, best: 0, far: 0, flash: false, test }; // flash: lommelykten har vært på (In the dark)
    this.zones.cap = mood;
    lockMood(ex.v, true); // stemningen følger dybden, opp til valget (view3d/mood.js)
    ex.v.hud.root.classList.add('noclip-active');
    this.letters.noSave = test;
    if (test && !visit && !this._untestKeys) this._untestKeys = testKeys(this); // PageDown/PageUp (view3d/noclip-jump.js)
    ex.home ??= ex.v.level;
    ex.v.walk.doorLock = (i) => this.things.doorLock(i);
    ex.tapeCount = () => 0; // ingen kassetter: målet er å komme langt
    ex.v.walk.noDrift = true;
    clearTimeout(this._hint);
    this.portal.clear();
    this.ending.reset();
    this.things.reset();
    this.things.photos.start({ fresh: !resume, save: !test }); // bildene fra forrige tur er borte (view3d/noclip-photos.js)
    this.chalk.start({ resume, test });
    this.camp.start({ resume, test });
    if (visit) setTimeout(() => this.run && ex.v.hud.flash('Landmark visit – explore freely; your main run stays saved', 5500), 1800);
    else if (test) setTimeout(() => this.run && ex.v.hud.flash('Test run – PageDown: next level · PageUp: previous · nothing is saved', 6000), 1800);
    if (resume) {
      const depth = Math.min(resume.zone ?? 0, LAST_LEVEL - 1) + 1;
      const label = `Loading Level ${depth} …`;
      let titleText = '';
      return void this._loadIn(label, () => { titleText = this._resume(resume, test ? null : undefined); }).then((same) => {
        if (same && titleText) ex.v.hud.title('', titleText);
      });
    }
    this._loadIn('Loading the store …', () => this._toStore()).then((same) => {
      // Så hintene: første gang ett om gangen (view3d/noclip-intro.js), ellers ett stort om hvor man skal.
      if (!same || ex.depth || this.intro.begin()) return;
      const run = this.run;
      this._hint = setTimeout(() => this.run === run && !ex.depth && ex.v.hud.flash(STORE_HINT, 10000, { big: true }), 800);
    });
  }

  /** Viser fullskjerms lasteskjerm først, bygger banen og slipper spilleren inn først når modeller og shadere er klare. */
  async _loadIn(text, build = null) {
    const ex = this.ex, run = this.run, hud = ex.v.hud, transition = {};
    const started = performance.now();
    const paint = () => new Promise((r) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(r)) : setTimeout(r, 0)));
    const show = (sub, progress) => hud.setLoadScreen?.(true, { title: text, sub, progress });
    ex._transition = transition;
    ex.busy = true;
    hud.fade(true, true);
    show('Generating level …', 15);
    try {
      if (build) {
        await paint();
        if (this.run !== run || ex._transition !== transition) return false;
        build();
      }
      show('Loading models …', 45);
      await paint();
      await objectsReady(ex.v, text, { silent: true });
      if (this.run !== run || ex._transition !== transition) return false;
      show('Preparing shaders …', 76);
      await paint();
      await warmCoreShaders(ex.v);
      if (ex.v.world?.group) {
        await compileFor(ex.v, ex.v.world.group);
        if (ex.v.renderer) uploadTextures(ex.v.renderer, ex.v.world.group);
      }
      warmCommonAudio(ex.v.audio);
      warmCommonModels({ stop: () => !this.run });
      if (this.run !== run || ex._transition !== transition) return false;
      show('Ready', 100);
      await paint();
      const left = 1800 - (performance.now() - started);
      if (left > 0) await new Promise((r) => setTimeout(r, left));
    } finally {
      hud.setLoadScreen?.(false);
      if (ex._transition === transition) ex._cancelTransition();
    }
    return this.run === run;
  }

  _resume(resume, title = 'Where you left off – keep walking') {
    this.run.store ??= storeLevel();
    this.letters.reset();
    this.zones.begin(this.ex, resume);
    this.run.best = this.ex.depth;
    this.run.far = this.zones.distance;
    return title ?? noclipName(this.ex.depth) ?? levelName(this.zones.zone.level);
  }

  /** For testing (også fra konsollen: liminal.viewer.explorer.noclip.jump(57)): rett til nivå depth (1–100), med svart skjerm imellom. */
  jump(depth) {
    return jumpTo(this, depth); // view3d/noclip-jump.js
  }

  /** Turen lagres ved hver skjøt og når man går ut (Continue); null: ingen tur å fortsette (tilbake i butikken). */
  _save(resume) {
    if (this.run?.test) return; // testturer lagrer ikke
    const runs = loadRuns();
    const { camp: _old, ...noclip } = withResume(runs.noclip, resume);
    saveRuns({ ...runs, noclip: noclip.resume ? { ...noclip, camp: this.camp.state } : noclip });
  }

  _toStore() {
    const ex = this.ex;
    this.run.store ??= storeLevel();
    this.letters.reset();
    this.zones.clear();
    quietMood(ex.v, 'normal');
    ex.depth = 0;
    this.ending.prepare(this.run.store); // gjennom døren på nivå 100 (eller fullført før): lørdag ettermiddag
    ex.arrive(this.run.store);
    this.portal.preload(0); // forhåndsbygg Level 0 mens lasteskjermen vises, så det ikke hakker rett etter start
  }

  update(dt) {
    const run = this.run;
    if (run) this.camp.update(dt); // også mens skjermen er svart: lampene og bålet glir
    if (!run || this.ex.busy) return;
    const v = this.ex.v;
    if (v.walk.flashlight?.on) run.flash = true;
    this.intro.update(dt);
    this.zones.update(dt, (depth) => {
      if (depth !== 12) v.lookEase.setSceneOverride(null);
      if (depth > LAST_LEVEL) return this._endStore(); // gjennom døren på nivå 100
      this.ex.depth = depth;
      const deeper = depth > run.best;
      if (deeper && this.zones.zone) {
        const place = levelName(this.zones.zone.level);
        v.hud.title('', noclipName(depth) ?? place);
        if (LANDMARKS.has(depth) && v.walk.sound) landmarkBreath(v.audio);
      }
      run.best = Math.max(run.best, depth);
      clearTimeout(this._saveTimer);
      this._saveTimer = setTimeout(() => this.run === run && this._save(this.zones.resume), 850);
      if (deeper) this._noteLevel();
    });
    this.letters.update();
    this.chalk.update();
    this.ending.update(dt);
    this.things.update(dt);
    this.pieces.update(dt);
    this.rides.update(dt);
    if (this.zones.active) {
      updateTallOne(v, this.zones.zone); // den høye der brevene nevner ham (view3d/tall-one.js)
      run.far = Math.max(run.far, this.zones.distance);
      this.map.update(dt, this.zones, { depth: this.ex.depth, best: run.best, distance: this.zones.distance });
    } else this.map.show(false);
    this.portal.update(dt); // gå rett gjennom den svarte rammen i veggen uten loading
  }

  /**
   * Gjennom døren på nivå 100 og inn i butikken, som er et område (gen/end-store.js): tom, lørdag ettermiddag. Døren går igjen
   * bak deg, og slutten venter ved lampen (view3d/noclip-ending.js). Turen lagres ikke her: Continue går til nivå 100.
   */
  _endStore() {
    const v = this.ex.v;
    this.ex.depth = 0; // i butikken igjen (extra(): THE STORE)
    this.ending.arrive();
    quietMood(v, 'normal'); // ingen strømbrudd, monster eller endringer bak ryggen: det er tomheten som er rar her
    noteAchievements(v, { returnedFrom: this.run.best }, this._live()); // Saturday, still
    v.hud.title('THE STORE', 'Saturday afternoon. It always was.');
    const back = this.zones.list[LAST_LEVEL - 1];
    const door = back?.level.endDoor;
    if (!door || !back.world) return;
    back.world.doors?.set(door.z * back.level.w + door.x, DOOR.CLOSED);
    if (v.walk.sound) v.audio.door(false);
  }

  /** Gjennom veggen (sømløst uten loading): fra butikken inn i Level 0, eller tilbake til butikken. */
  through() {
    this.portal.cross();
  }

  /** Turen så langt, til prestasjonene (lagres i rekorden først når den slutter). */
  _live() {
    return this.run ? { depth: this.run.best, distance: this.zones.active ? this.zones.distance : this.run.far } : {};
  }

  /** Et nytt nivå på turen: varianten man har sett, og hvor dypt man er kommet uten lommelykt (core/achievements.js). */
  _noteLevel() {
    const level = this.zones.zone?.level;
    const seen = level?.theme ? (level.variant ? `${level.theme}:${level.variant}` : level.theme) : null;
    noteAchievements(this.ex.v, { seen, dark: this.run.flash ? 0 : this.run.best }, this._live());
  }

  extra() {
    const { depth } = this.ex;
    const letters = this.letters.count ? ` · LETTERS ${this.letters.count}` : '';
    return (depth ? `NOCLIP · LEVEL ${depth} · ${Math.round(this.zones.distance)} m` : 'NOCLIP · THE STORE') + letters;
  }

  /** Ut av modusen: rekorden lagres, områdene kastes, og stemningen spilleren hadde, kommer tilbake. */
  stop() {
    stopTape({ click: false });
    this.things.props?.envConsole?.exit();
    const ex = this.ex;
    ex.v.lookEase.setSceneOverride(null);
    ex.v.hud.setLoadScreen?.(false);
    lockMood(ex.v, false);
    ex.v.hud.root.classList.remove('noclip-active');
    this.portal.clear();
    if (this.run) {
      if (this.zones.active) this._save(this.zones.resume);
      if (this.run.best && !this.run.test) {
        const runs = loadRuns();
        saveRuns({ ...runs, noclip: recordNoclip(runs.noclip, { depth: this.run.best, distance: this.run.far }) });
      }
      this.letters.reset();
      this.things.sense.reset();
      this.chalk.stop();
      this.camp.stop();
      this.pieces.stop();
      this.rides.stop();
      this.intro.stop(); // ikke ferdig: den kommer neste gang
      this.zones.clear();
      this.map.show(false);
      quietMood(ex.v, this.mood);
      ex.v.walk.noDrift = false;
      ex.tapeCount = null;
    }
    const was = this.run;
    this.run = null;
    if (this.letters.noSave) this.letters.reload(); // brevene fra testturen gjelder ikke
    this.letters.noSave = false;
    this._untestKeys?.();
    this._untestKeys = null;
    if (was) ex.v._applyLook(); // stemningens skitt gjelder igjen utenfor Noclip (view3d/look.js)
    clearTimeout(this._hint);
  }
}
