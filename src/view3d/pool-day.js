// Pool Day i gåmodus (gen/pool-day.js): svømmehallen i fjellet. Ikke mye spill – man er der. Endene går rundt (world/duck-loop.js,
// tegnet av world/ducks.js), og dagen går sakte over i kveld og natt (core/day-arc.js): utsikten (world/landscape-alpine.js), dagslyset
// gjennom vinduene (bakt i blinkegruppen level.dayGroup, holdt med flicker.pin), solflekkene og lysstrålene. Sklien kan man ta selv, og
// kontrollbordet ved det store bassenget styrer bølger, bobler og stråler, strømmen, flere ender, lyset, snøværet og klokka
// (view3d/pool-controls.js).
// En modus i Explorer.runs; ingen strømbrudd, skikkelse eller endringer bak ryggen (stemningen Normal, view3d/game-mode.js).
import { poolDayLevel, POOL_DAY } from '../gen/pool-day.js';
import { slidePath } from '../core/slides.js';
import { WATER_SURFACE } from '../core/level.js';
import { mulberry32 } from '../core/rng.js';
import { dayAt, dayLabel } from '../core/day-arc.js';
import { DuckLoop, DUCKS } from '../world/duck-loop.js';
import { createDucks } from '../world/ducks.js';
import { createUpperWater, createPaddles } from '../world/pool-day-parts.js';
import { Ripples } from '../world/ripples.js';
import { PoolControls, CONTROLS } from './pool-controls.js';
import { setAlpineDay } from '../world/landscape-alpine.js';
import { wallWashes } from '../world/props-poolday-lounge.js';
import { createToyBoat } from '../world/toy-boat.js';
import { BoatControl } from './toy-boat.js';
import { PoolKeep } from './pool-keep.js';
import { duckPlop } from '../audio/effects.js';
import { PoolWonders } from './pool-wonders.js';
import { PoolRest } from './pool-rest.js';
import { PoolFog } from './pool-fog.js';
import { PoolGallery } from './pool-gallery.js';
import { PoolDebug } from './pool-debug.js';
import { PoolLife } from './pool-life.js';
import { PoolRace } from './pool-race.js';
import { PoolExtras } from './pool-extras.js';
import { lockMood, quietMood } from './mood.js';

export const POOL_DAY_RUN = { SEED: 1957, PUSH: 0.65, PLOP: 14, HINT: 'Nobody else is coming. Take the slide, or just watch the ducks.', BACK: 'The water is still warm.' };

export class PoolDayRun {
  /** @param explorer view3d/explore.js */
  constructor(explorer) {
    this.ex = explorer;
    this.run = null;
    this.parts = null;
    this.boat = new BoatControl(this); // lekebåten man kan styre (view3d/toy-boat.js)
    this.keep = new PoolKeep(this); // det som huskes og telles, tavla og samlingen (view3d/pool-keep.js)
    this.wonders = new PoolWonders(this); // nordlyset, stjerneskuddene, lykta, bjørnen og dampen (view3d/pool-wonders.js)
    this.rest = new PoolRest(this); // sitte, legge ved på peisen og finne de gjemte endene (view3d/pool-rest.js)
    this.fog = new PoolFog(); // dugg på glasset om kvelden, som man kan tegne i (view3d/pool-fog.js)
    this.gallery = new PoolGallery(this); // andestua bak den låste døren (view3d/pool-gallery.js)
    this.debug = new PoolDebug(this); // F9: hopp til det sjeldne (view3d/pool-debug.js)
    this.life = new PoolLife(this); // personlighetene og andemøtet (view3d/pool-life.js)
    this.race = new PoolRace(this); // andeløpet på kontrollbordet (view3d/pool-race.js)
    this.extras = new PoolExtras(this); // stupebrett-svikt, dykkeringer, badering, badstue, utebasseng, LED og regn
  }

  get active() {
    return this.run !== null;
  }

  start() {
    const ex = this.ex, v = ex.v;
    ex.home ??= v.level;
    ex.tapeCount = () => 0;
    ex.depth = 1;
    const level = poolDayLevel();
    const kept = this.keep.start(); // klokka går videre der den slapp
    this.run = { t: kept.t, level };
    ex.arrive(level, mulberry32(POOL_DAY_RUN.SEED), { loops: false });
    lockMood(v, true); // Pool Day er alltid Normal og god stemning (ingen stemningsvelger på pause / X)
    ex.tapes.clear();
    ex.found = ex.total = 0;
    v.hud.title('POOL DAY', 'Somewhere in the mountains');
    v.hud.fade(false);
    clearTimeout(this._hint);
    v.walk.doorLock = (i) => this.gallery.doorLock(i); // døren til andestua
    this.debug.start();
    const hint = this.keep.first ? POOL_DAY_RUN.HINT : POOL_DAY_RUN.BACK;
    this._hint = setTimeout(() => this.run && v.hud.flash(hint, 6000), 4000);
  }

  /** Endene, vannet og skovlene i verdenen som vises (på nytt når verdenen bygges om, f.eks. etter et grafikkvalg). */
  _build() {
    this._clear();
    const v = this.ex.v, world = v.world, level = v.walk.level;
    const pd = level?.poolDay;
    if (!world?.shared || !pd) return;
    const path = slidePath(level, level.slides[pd.slide]);
    // Endene beholder plassen sin om verdenen bygges om. Man begynner med få; flere kommer fra kontrollbordet.
    this.loop ??= new DuckLoop(pd, path.samples, mulberry32(POOL_DAY_RUN.SEED), this.keep.rec?.kinds.length ?? 1); // endene er samlingen
    const sample = (x, y, z) => {
      const s = world.field.sample(x, y + 0.25, z, 0, 1, 0);
      const f = s[3 + level.lampGroup] * (v.flicker.values[level.lampGroup] ?? 1) + s[3 + level.dayGroup] * (this.daylight ?? 1); // taklyset og dagslyset
      return [s[0] + f, s[1] + f, s[2] + f];
    };
    const ducks = createDucks(DUCKS.COUNT, world.shared, sample, (i) => this.keep.kindOf(i));
    const s = v.settings;
    const water = createUpperWater(pd.basin, world.field, world.theme, world.shared, { quality: s.waterReflections, detail: s.waterDetail, waves: s.waterWaves },
      { samples: path.samples, wet: this.loop.slideWet }); // og vannet som renner over kanten ned i sklien
    const paddles = createPaddles(pd.belt, world.shared, sample(...pd.belt[1]));
    const washes = wallWashes(level); // lyset på veggen rundt vegglampene
    const toy = createToyBoat(sample); // lekebåten (der rundgangen har den)
    for (const p of [ducks.group, water.mesh, paddles.mesh, washes.group, toy.group]) world.group.add(p);
    this.ripples = new Ripples(); // ringene i det øvre vannet (det store har sine i view3d/water-play.js)
    const desk = level.objects.find((o) => o.id === 'controldesk');
    // Det som følger dagen: utsikten, solflekkene og lysstrålene (fargene fra byggingen er utgangspunktet).
    const alpine = [], patches = [];
    world.group.traverse((m) => {
      const mat = m.material;
      if (mat?.userData?.alpine && !alpine.includes(mat)) alpine.push(mat);
      if (mat?.userData?.sunPatch && !patches.some((p) => p.mat === mat)) patches.push({ mat, base: mat.color.clone() });
    });
    const shafts = world.group.getObjectByName('lightShafts');
    const shaftBase = shafts?.material.uniforms.uColor.value.clone();
    this.parts = { world, ducks, water, paddles, washes, toy, sample, alpine, patches, shafts, shaftBase, size: null };
    if (desk && !this.controls) {
      this.controls = new PoolControls(this, desk);
      Object.assign(this.controls.state, this.keep.rec?.desk); // valgene fra sist
    }
    this.controls?.attach(world); // kontrollbordet (view3d/pool-controls.js)
    this.keep.attach(world);
    this.wonders.attach(world, pd.basin);
    this.rest.attach(world, sample);
    this.fog.attach(world, this.keep.rec?.fog, this.keep.reply); // det man tegnet før, og kanskje et svar (view3d/pool-keep.js)
    this.gallery.attach(world, sample);
    this.extras.attach(world, level);
  }

  _clear() {
    const p = this.parts;
    if (!p) return;
    for (const part of [p.ducks, p.paddles, p.washes, p.toy]) part.dispose();
    this.controls?.detach();
    p.water.mesh.removeFromParent();
    p.water.dispose();
    this.parts = null;
  }

  update(dt) {
    const run = this.run, v = this.ex.v;
    if (!run || this.ex.busy) return;
    if (this.parts?.world !== v.world) this._build();
    const parts = this.parts;
    if (!parts) return;
    const t0 = run.t;
    const speed = this.controls?.timeSpeed ?? 1;
    run.t += dt * speed * (speed === 1 ? Math.max(this.rest.timeScale, this.extras.timeScale) : 1); // kontrollbordet kan holde klokka eller spole; den som sitter eller flyter, ser den gå
    const day = this._day(run.t, parts);
    this.wonders.update(run.t, day, parts, dt);
    const jets = this.controls?.update(dt, parts) ?? { pushers: [], upper: [], lower: [] };
    this.life.update(run.t, day);
    this.loop.update(dt, [...this._pushers(), ...jets.pushers, ...this.extras.pushers()]);
    const slope = this.controls?.amp > 0 ? (x, z) => this.controls.slopeAt(x, z) : null; // bølgene: det som flyter, vipper etter dem
    parts.ducks.update(this.loop.ducks, v.time, slope);
    this.beltClock = (this.beltClock ?? 0) + dt * this.loop.beltSpeed;
    parts.paddles.update(this.beltClock);
    this._water(dt, parts, jets);
    parts.toy.update(this.loop.boat, v.time, slope);
    this.boat.update(dt); // kameraet bak båten når man styrer den (sist: etter gåmodus)
    this.rest.update(dt, v.time); // på setet til man reiser seg, og de gjemte endene
    this.extras.update(dt, run.t, day, parts);
    this._fog(dt, day, parts);
    this.gallery.update(v.time);
    this.keep.update(dt, t0, run.t, day, parts); // tellerne, samlingen, øyeblikkene og tavla
  }

  /**
   * Det øvre vannet: samme valg som det store (speiling, detaljer, bølger, størrelsen på speilbildet), og ringene – der man vasser, og
   * der endene lander (i det store vannet lander de fra sklien: ringene der eies av view3d/water-play.js).
   */
  _water(dt, parts, jets) {
    const v = this.ex.v, s = v.settings, w = v.walk.walker, water = parts.water;
    const size = `${v._rtW}x${v._rtH}`;
    if (parts.size !== size) {
      parts.size = size;
      water.setSize(v._rtW, v._rtH);
    }
    water.setQuality(s.waterReflections);
    water.setDetail(s.waterDetail);
    water.setWaves(s.waterWaves);
    water.setMirror(v.mode === 'walk');
    const { basin } = this.run.level.poolDay;
    if (this._inside(basin) && w.floorY < basin.water) this.ripples.wade(w.x, w.z, Math.hypot(w.vx, w.vz));
    for (const p of this.loop.splashes) (p.pool === 'upper' ? this.ripples : v.walk.play?.ripples)?.emit(p.x, p.z, p.s);
    this._plops(dt);
    for (const [x, z, s] of jets.upper) this.ripples.emit(x, z, s); // boblene
    for (const [x, z, s] of jets.lower) v.walk.play?.ripples.emit(x, z, s); // der strålene lander
    this.loop.splashes.length = 0;
    this.ripples.step(dt);
    water.setRipples(this.ripples.values());
  }

  /** Et lite blopp når en and lander i vannet (audio/effects.js duckPlop), svakere langt unna; høyst ett om gangen. */
  _plops(dt) {
    const v = this.ex.v, w = v.walk.walker;
    this.plopIn = (this.plopIn ?? 0) - dt;
    if (!v.walk.sound || this.plopIn > 0) return;
    const near = this.loop.splashes.map((p) => Math.min(1, p.s) * Math.max(0, 1 - Math.hypot(p.x - w.x, p.z - w.z) / POOL_DAY_RUN.PLOP) ** 2);
    const gain = Math.max(0, ...near) * 0.25;
    if (gain <= 0.005) return;
    duckPlop(v.audio, gain);
    this.plopIn = 0.12;
  }

  _inside(r) {
    const w = this.ex.v.walk.walker;
    return w.x >= r.x0 && w.x <= r.x1 + 1 && w.z >= r.z0 && w.z <= r.z1 + 1;
  }

  /** Tiden på døgnet: dagslyset i vinduene, utsikten, solflekkene og lysstrålene. */
  _day(t, parts) {
    const v = this.ex.v;
    const day = dayAt(t);
    this.daylight = day.daylight;
    v.flicker.pin(this.run.level.dayGroup, day.daylight);
    v.flicker.values[this.run.level.dayGroup] = day.daylight; // med en gang, ikke først ved neste flicker.update
    for (const m of parts.alpine) setAlpineDay(m, day.sky, day);
    const sun = (day.sky.sun?.strength ?? 0) / 0.55; // i forhold til dagen (SKIES.day)
    for (const { mat, base } of parts.patches) mat.color.copy(base).multiplyScalar(Math.min(1, sun));
    if (parts.shafts) {
      const k = Math.min(1, sun) ** 2; // strålene i lufta forsvinner helt før sola er nede
      parts.shafts.material.uniforms.uColor.value.copy(parts.shaftBase).multiplyScalar(k);
      parts.shafts.visible = k > 0.02;
    }
    return day;
  }

  /**
   * Duggen på glasset: om kvelden og natten, og når det snør; R tegner i den (view3d/pool-fog.js). Duggfjerneren på kontrollbordet tar den
   * bort (og den kommer sakte tilbake når den slås av).
   */
  _fog(dt, day, parts) {
    const v = this.ex.v, desk = this.controls?.state, snow = CONTROLS.SNOW[desk?.snow ?? 0].density;
    const target = desk?.defog ? 0 : 1;
    this.defog = (this.defog ?? target) + (target - (this.defog ?? target)) * Math.min(1, dt * (target ? 0.15 : 0.6)); // fjernes fort, kommer sakte
    const amount = this.defog * Math.min(1, Math.max(0, day.night * 0.85 + (1 - day.daylight) * 0.15 + snow * 0.25 - 0.1));
    this.fog.update(dt, { amount, drawing: v.walk.chalk.drawing, camera: v.camera, light: parts.sample(POOL_DAY.W / 2, 1.5, 2) });
  }

  /** Den som vasser eller svømmer, skyver endene i det bassenget unna. */
  _pushers() {
    const w = this.ex.v.walk.walker;
    const { basin, lower } = this.run.level.poolDay;
    if (this._inside(basin)) return [{ x: w.x, y: basin.water, z: w.z, r: POOL_DAY_RUN.PUSH }];
    if (this._inside(lower)) return [{ x: w.x, y: WATER_SURFACE, z: w.z, r: POOL_DAY_RUN.PUSH }];
    return [];
  }

  /** E ved kontrollbordet (view3d/explore.js interact). */
  use() {
    if (this.boat.active) return true; // ikke bordet mens man styrer båten
    if (this.extras.floating) return this.extras.use();
    if (this.rest.seated) return this.rest.use(); // E reiser en opp
    return (this.controls?.use() ?? false) || this.extras.use() || this.rest.use();
  }

  prompt() {
    return this.boat.prompt() ?? this.controls?.prompt() ?? this.extras.prompt() ?? this.rest.prompt() ?? this.fog.prompt(this.ex.v.camera) ?? null;
  }

  /** Gålinjen: tiden på dagen. */
  extra() {
    return this.run ? `POOL DAY · ${dayLabel(this.run.t)}` : null;
  }

  /** Begynn besøket på nytt med det som er lagret nå (view3d/pool-keep.js startPoolDayOver har slettet det). */
  startOver() {
    if (!this.run) return;
    this.stop();
    this.start();
    this.ex.v.hud.flash('Pool Day starts over.', 3000);
  }

  /** Setningen når man går ut (view3d/pool-keep.js), eller null. */
  summary() {
    return this.run ? this.keep.summary() : null;
  }

  stop() {
    if (!this.run) return;
    clearTimeout(this._hint);
    this.keep.stop(); // lagrer klokka, bordet og endene: før de ryddes bort
    this.extras.stop();
    this.wonders.stop();
    this.rest.stop();
    this.fog.dispose();
    this.gallery.stop();
    this.race.stop();
    this.life.stop();
    this.debug.stop();
    const w = this.ex.v.walk.walker;
    this.ex.v.walk.doorLock = null;
    Object.assign(w, { seated: false, seatYaw: null, seatDrop: 0 });
    this.ex.v.hud.root.classList.remove('resting');
    lockMood(this.ex.v, false);
    if (this.mood) { quietMood(this.ex.v, this.mood); this.mood = null; }
    this.ex.v.flicker.pin(this.run.level.dayGroup, null);
    this.boat.release();
    this.controls?.stop();
    this.controls = this.loop = this.run = this.ex.tapeCount = null;
    this.beltClock = 0;
    this._clear();
  }
}
