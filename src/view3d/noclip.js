// Noclip i gåmodus (gen/noclip.js): man starter i en vanlig møbelbutikk. Lener man seg mot firkanten på lagerveggen,
// glir man gjennom og havner i Level 0 – og derfra er det én sammenhengende verden uten dører (view3d/zones.js): hundre faste
// nivåer (gen/noclip-levels.js), og plutselig er man et annet sted. Man kan gå tilbake, og på det første nivået fører en firkant
// til butikken. På nivå 100 fører en dør rett inn i butikken (gen/end-store.js) – men den har forandret seg (view3d/noclip-ending.js).
// Stemningen blir verre jo lenger inn man er, uten å røre spillerens valg (quietMood).
import { NOCLIP, storeLevel, storeReturn, againstMark, recordNoclip, withResume } from '../gen/noclip.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { waitWhileWalking } from './walk-session.js';
import { quietMood, lockMood } from './mood.js';
import { Zones } from './zones.js';
import { Minimap } from './minimap.js';
import { Letters } from './letters.js';
import { LETTER } from '../gen/letters.js';
import { levelName } from '../gen/variants.js';
import { noclipName, noclipHeading } from '../gen/noclip-names.js';
import { NoclipEnding } from './noclip-ending.js';
import { noteAchievements } from './achievements.js';
import { NoclipIntro } from './noclip-intro.js';
import { LAST_LEVEL } from '../gen/noclip-levels.js';
import { objectsReady } from './objects-ready.js';
import { DOOR } from '../core/doors.js';
import { updateTallOne } from './tall-one.js';
import { NoclipThings } from './noclip-things.js';
import { NoclipChalk } from './noclip-chalk.js';

const STORE_HINT = 'Just a furniture store. Have a look around – the storeroom is at the back.'; // hver ny tur (ikke første gang)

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
    explorer.v.walk.doorLock = (i) => this.things.doorLock(i);
    this.zones.letterFor = (i) => (this.run ? this.letters.forZone(i) : null);
    // Et brev man har tatt, er borte fra området, også om det bygges på nytt når man går tilbake.
    this.letters.onTaken = (n) => {
      const zone = this.zones.zone;
      if (zone) zone.level.objects = zone.level.objects.filter((o) => !(o.id === LETTER.ID && o.n === n));
      noteAchievements(explorer.v, null, this._live()); // brevene (core/achievements.js)
    };
  }

  get active() {
    return this.run !== null;
  }

  /**
   * Kalles når gåmodus er startet (view3d/game-mode.js). resume (gen/noclip.js, noclipResume): rett inn ved inngangen til
   * området man var i sist, i stedet for i butikken. test (app/#noclip=57): en testtur som ikke lagrer noe, med PageUp/PageDown
   * til forrige/neste nivå (jump). mood: den verste stemningen turen får (valgt på siden før, gen/noclip.js noclipMood).
   */
  start({ resume = null, test = false, visit = false, mood } = {}) {
    const ex = this.ex;
    this.run = { store: storeLevel(), push: 0, best: 0, far: 0, flash: false, test }; // flash: lommelykten har vært på (In the dark)
    this.zones.cap = mood;
    lockMood(ex.v, true); // stemningen følger dybden, opp til valget (view3d/mood.js)
    ex.v.hud.root.classList.add('noclip-active');
    this.letters.noSave = test;
    if (test && !visit) this._testKeys();
    ex.home ??= ex.v.level;
    ex.tapeCount = () => 0; // ingen kassetter: målet er å komme langt
    ex.v.walk.noDrift = true;
    clearTimeout(this._hint);
    this.ending.reset();
    this.things.reset();
    this.things.photos.start({ fresh: !resume, save: !test }); // bildene fra forrige tur er borte (view3d/noclip-photos.js)
    this.chalk.start({ resume, test });
    if (visit) setTimeout(() => this.run && ex.v.hud.flash('Landmark visit – explore freely; your main run stays saved', 5500), 1800);
    else if (test) setTimeout(() => this.run && ex.v.hud.flash('Test run – PageDown: next level · PageUp: previous · nothing is saved', 6000), 1800);
    if (resume) {
      this._resume(resume, test ? null : undefined);
      return void this._loadIn('Loading …');
    }
    this._toStore();
    this._loadIn('Loading the store …').then((same) => {
      // Så hintene: første gang ett om gangen (view3d/noclip-intro.js), ellers ett stort om hvor man skal.
      if (!same || ex.depth || this.intro.begin()) return;
      const run = this.run;
      this._hint = setTimeout(() => this.run === run && !ex.depth && ex.v.hud.flash(STORE_HINT, 10000, { big: true }), 800);
    });
  }

  /**
   * Ved starten av en tur: verdenen vises først når gjenstandene er på plass – møblene i butikken, halvveggene i Level 0 –
   * svart med teksten imens (view3d/objects-ready.js); ellers sto det usynlige vegger der til de var bakt. Løses med true når
   * det fortsatt er den samme turen.
   */
  async _loadIn(text) {
    const ex = this.ex;
    const run = this.run;
    const transition = {};
    ex._transition = transition;
    ex.busy = true;
    ex.v.hud.fade(true, true);
    try {
      await objectsReady(ex.v, text);
    } finally {
      if (ex._transition === transition) ex._cancelTransition();
    }
    return this.run === run;
  }

  _resume(resume, title = 'Where you left off – keep walking') {
    const v = this.ex.v;
    this.letters.reset();
    this.zones.begin(this.ex, resume);
    this.run.best = this.ex.depth;
    this.run.far = this.zones.distance;
    const place = levelName(this.zones.zone.level);
    v.hud.title(noclipHeading(this.ex.depth, place), title ?? noclipName(this.ex.depth) ?? place);
  }

  /** For testing (også fra konsollen: liminal.viewer.explorer.noclip.jump(57)): rett til nivå depth (1–100), med svart skjerm imellom. */
  async jump(depth) {
    const ex = this.ex;
    const v = ex.v;
    if (!this.run || ex.busy) return;
    const zone = Math.max(1, Math.min(LAST_LEVEL, Math.round(depth))) - 1;
    const transition = {};
    ex._transition = transition;
    const current = () => ex._transition === transition;
    ex.busy = true;
    v.hud.fade(true);
    try {
      if (!(await waitWhileWalking(v, 300, current))) return;
      this.intro.stop();
      this._resume({ zone, distance: this.zones.active ? Math.round(this.zones.distance) : 0 }, null);
      await objectsReady(v, 'Loading …'); // svart til gjenstandene er på plass
      if (!current()) return;
      await waitWhileWalking(v, 200, current);
    } finally {
      if (current()) ex._cancelTransition();
    }
  }

  /** Testtur: PageDown til neste nivå, PageUp til forrige (fra butikken: nivå 1). */
  _testKeys() {
    this._onTestKey ??= (e) => {
      if (!this.run?.test || this.ex.v.walk.paused || (e.code !== 'PageDown' && e.code !== 'PageUp')) return;
      e.preventDefault();
      this.jump(Math.max(1, this.ex.depth + (e.code === 'PageDown' ? 1 : -1)));
    };
    window.addEventListener('keydown', this._onTestKey);
  }

  /** Turen lagres ved hver skjøt og når man går ut (Continue); null: ingen tur å fortsette (tilbake i butikken). */
  _save(resume) {
    if (this.run?.test) return; // testturer lagrer ikke
    const runs = loadRuns();
    saveRuns({ ...runs, noclip: withResume(runs.noclip, resume) });
  }

  _toStore() {
    const ex = this.ex;
    this.letters.reset();
    this.zones.clear();
    quietMood(ex.v, 'normal');
    ex.depth = 0;
    this.ending.prepare(this.run.store); // gjennom døren på nivå 100 (eller fullført før): lørdag ettermiddag
    ex.arrive(this.run.store);
  }

  update(dt) {
    const run = this.run;
    if (!run || this.ex.busy) return;
    const v = this.ex.v;
    if (v.walk.flashlight?.on) run.flash = true;
    this.intro.update(dt);
    this.zones.update(dt, (depth) => {
      if (depth > LAST_LEVEL) return this._endStore(); // gjennom døren på nivå 100
      this.ex.depth = depth;
      const deeper = depth > run.best;
      // Første gang man kommer så dypt på turen: tittelkortet over bildet, med stedets og nivåets navn (gen/noclip-names.js).
      if (deeper && this.zones.zone) {
        const place = levelName(this.zones.zone.level);
        v.hud.title(noclipHeading(depth, place), noclipName(depth) ?? place);
      }
      run.best = Math.max(run.best, depth);
      this._save(this.zones.resume);
      if (deeper) this._noteLevel();
    });
    this.letters.update();
    this.chalk.update();
    this.ending.update(dt);
    this.things.update(dt);
    if (this.zones.active) {
      updateTallOne(v, this.zones.zone); // den høye der brevene nevner ham (view3d/tall-one.js)
      run.far = Math.max(run.far, this.zones.distance);
      this.map.update(dt, this.zones, { depth: this.ex.depth, best: run.best, distance: this.zones.distance });
    } else this.map.show(false);
    const mark = this.zones.c === 0 ? v.walk.level.noclip : null; // firkanten finnes bare i butikken og på det første nivået
    run.push = againstMark(mark, v.walk.walker) ? run.push + dt : 0;
    if (run.push >= NOCLIP.PUSH) {
      run.push = 0;
      this.through();
    }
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

  /** Gjennom veggen: fra butikken inn i Level 0, eller fra det første nivået tilbake til butikken. */
  async through() {
    const ex = this.ex;
    const v = ex.v;
    const inside = this.zones.active;
    const transition = {};
    ex._transition = transition;
    const current = () => ex._transition === transition;
    ex.busy = true;
    v.hud.glitch();
    v.hud.fade(true);
    try {
      if (!(await waitWhileWalking(v, inside ? 700 : 900, current))) return;
      if (inside) {
        this.run.store.spawn = storeReturn(this.run.store);
        this.ending.arrived = false;
        noteAchievements(v, { returnedFrom: this.run.best }, this._live()); // Saturday, still
        this._toStore();
        this._save(null); // tilbake der alt er normalt: ingen tur å fortsette
        await objectsReady(v, 'Loading the store …'); // svart til møblene er på plass
        if (!current()) return;
        v.hud.title('THE STORE', 'Back where everything is normal');
      } else {
        this.letters.reset(); // nye områder: brevene som lå ute, kan legges ut igjen
        this.intro.finish(); // man har funnet ut av det viktigste
        this.zones.begin(ex);
        await objectsReady(v, 'Loading …'); // svart til halvveggene og det andre er på plass: ellers usynlige vegger
        if (!current()) return;
        this.run.best = Math.max(this.run.best, 1);
        this._noteLevel(); // You noclipped, og Level 0-varianten
        this._save(this.zones.resume); // en ny tur: den forrige kan ikke lenger fortsettes
        v.hud.title('YOU NOCLIPPED', 'Level 0 – keep walking');
        setTimeout(() => this.zones.active && v.hud.flash(v.walk.session?.touch ? 'Tap the map to make it big.' : 'Press M for the big map.', 4000), 5000);
      }
      await waitWhileWalking(v, 250, current);
    } finally {
      if (current()) ex._cancelTransition();
    }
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
    const ex = this.ex;
    lockMood(ex.v, false);
    ex.v.hud.root.classList.remove('noclip-active');
    if (this.run) {
      if (this.zones.active) this._save(this.zones.resume);
      if (this.run.best && !this.run.test) {
        const runs = loadRuns();
        saveRuns({ ...runs, noclip: recordNoclip(runs.noclip, { depth: this.run.best, distance: this.run.far }) });
      }
      this.letters.reset();
      this.things.sense.reset();
      this.chalk.stop();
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
    if (this._onTestKey) window.removeEventListener('keydown', this._onTestKey);
    if (was) ex.v._applyLook(); // stemningens skitt gjelder igjen utenfor Noclip (view3d/look.js)
    clearTimeout(this._hint);
  }
}
