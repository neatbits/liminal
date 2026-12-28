// Etasjene i 3D (core/storeys.js, core/stairwells.js): én verden per etasje, løftet til etasjehøyden.
// Etasje 0 er viewer.world i oversikten. I oversikten vises etasjene opp til den som tegnes; i
// gåmodus etasjen man står i og naboene, og man bytter etasje midt på reposet i et trapperom: da
// blir den etasjens verden viewer.world og rommet walk.level, i samme punkt og høyde. Bare
// etasjen man står i har speiling og brytning i vannet.
import { buildWorld } from '../world/build.js';
import { storeyCount, storeyElevations, spawnStorey } from '../core/storeys.js';
import { walkLevels, storeyAt, storeyEntry } from '../core/stairwells.js';
import { slidePath } from '../core/slides.js';
import { openRoof, skyCell } from '../core/sky-cells.js';
import { Climb } from './climb.js';
import { Lifts } from './lifts.js';
import { cityAroundSpec } from '../world/city-around.js';

const OVERVIEW_BOOST = 1.15; // som etasje 0 i oversikten (view3d/look.js)

export class Storeys {
  constructor(viewer) {
    this.v = viewer;
    this.all = []; // verdenene, [0] = etasje 0
    this.levels = []; // etasjene slik de bygges og gås i (walkLevels)
    this.wells = [];
    this.at = [0]; // gulvhøyden i hver etasje
    this.shown = 0; // høyeste etasje som vises i oversikten
    this.current = 0; // etasjen man går i
    this.walking = false;
    this.spawn = 0; // etasjen man starter i (room.spawnStorey)
    viewer.walk.beforeEnter = (k) => this.enter(k ?? this.spawn); // gåing (og «våkn opp») starter der
    viewer.walk.dropAt = (w) => this.dropAt(w); // sklier ned til etasjen under (core/slide-drops.js)
    viewer.walk.climb = new Climb(this); // stiger mellom etasjer (core/ladders.js)
    viewer.walk.lift = new Lifts(this); // heiser (core/elevators.js)
  }

  get worlds() {
    return this.all.slice(1);
  }

  /** Bygger alle etasjene. Returnerer { world (etasje 0), level (etasje 0 til gåing), stats }. */
  build(room, options) {
    this.dispose();
    const multi = storeyCount(room) > 1;
    ({ levels: this.levels, wells: this.wells } = multi ? walkLevels(room) : { levels: [room], wells: [] });
    this.at = multi ? storeyElevations(room) : [0];
    this.spawn = spawnStorey(room);
    const stats = { vertices: 0, lights: 0, ms: 0 };
    // Byen rundt (world/city-around.js) regnes for hele rommet og bygges bare i etasje 0; glasset er ekte i alle etasjene.
    const cityAround = cityAroundSpec(room, this.at);
    this.levels.forEach((level, k) => {
      const world = buildWorld(level, k ? { ...options, waterQuality: false, cityAround, cityMesh: false } : { ...options, cityAround });
      world.group.position.y = this.at[k];
      if (k) {
        // Massiv vegg er ingenting i en øvre etasje: toppen ville ligget som en plate over etasjen under.
        const mass = world.group.getObjectByName('mass');
        if (mass) mass.visible = false;
      }
      this.v.scene.add(world.group);
      this.all.push(world);
      for (const key of Object.keys(stats)) stats[key] += world.stats[key];
    });
    this._apply();
    this.v.walk.lift.reset();
    return { world: this.all[0], level: this.levels[0], stats };
  }

  /**
   * Etter ombygging: står man i en øvre etasje, går man rett inn i den nye verdenen for den (uten å
   * regne om høyden). Returnerer false når gåingen skal fortsette i etasje 0 (viewer gjør det).
   */
  rebuilt() {
    const k = this.walking ? this.current : 0;
    this.current = 0;
    if (!k || k >= this.all.length) {
      this.v.walk.base = 0;
      return false;
    }
    this._switch(k);
    return true;
  }

  /** Viser etasjene opp til k i oversikten. */
  show(k) {
    this.shown = k;
    this._apply();
  }

  floorY() {
    return this.at[Math.min(this.shown, this.at.length - 1)];
  }

  /** Ut av gåmodus (viewer.exitWalk): tilbake til etasje 0, som er oversiktens verden. */
  leave() {
    this.v.walk.climb.stop();
    this.v.walk.lift.stop();
    if (this.current) this._switch(0, false);
  }

  /** Kalles først i applyLook. */
  setWalking(on) {
    this.walking = on;
    for (const world of this.worlds) world.setBoost(on ? 1 : OVERVIEW_BOOST);
    this._apply();
  }

  /** Der man kommer inn i etasje k (trapp eller stige), eller null. */
  entry(k) {
    return storeyEntry(this.levels, this.wells, k);
  }

  /**
   * Står man på toppen av en sklie ned til etasjen under, går man inn i den etasjen og får banen
   * (i dens koordinater) – ellers null.
   */
  dropAt(w) {
    const k = this.current - 1;
    if (k < 0) return null;
    const [cx, cz] = [Math.floor(w.x), Math.floor(w.z)];
    const slide = this.levels[k].slides.find(({ drop, points: [[x, z]] }) => drop && x === cx && z === cz);
    if (!slide || Math.hypot(w.x - cx - 0.5, w.z - cz - 0.5) > 0.55) return null;
    const path = slidePath(this.levels[k], slide); // før byttet: virker ikke banen, blir man stående
    if (path.problem) return null;
    this.enter(k);
    return path;
  }

  /** Hver ramme i gåmodus: bytt etasje om man har krysset midten av et repos, og skjul øvre etasje over åpne terrasser. */
  follow() {
    if (this.walking && this.all.length > 1) this._apply();
    if (!this.wells.length || this.v.walk.rider.active || this.v.walk.climb.active) return;
    const w = this.v.walk.walker;
    const k = storeyAt(this.wells, this.current, w.x, w.z, this.levels[0].w);
    if (k === this.current) return;
    // Trapperommet (gen/stairwell.js): opp til øverste etasje kommer man inn i en lik etasje lenger ned, og går videre opp.
    const wrap = this.levels[0].wrap;
    if (wrap && k === wrap.top && this.current === wrap.top - 1) {
      w.floorY += this.at[this.current] - this.at[k]; // som om man gikk inn i `top`: etasjene er like
      return void this._switch(wrap.to);
    }
    this.enter(k);
  }

  /** Går inn i etasje k: samme punkt, høyden regnet om til etasjens egne koordinater. */
  enter(k) {
    if (!this.all[k] || k === this.current) return;
    this.v.walk.walker.floorY += this.at[this.current] - this.at[k];
    this._switch(k);
  }

  _switch(k, look = true) {
    const v = this.v;
    const from = this.all[this.current];
    const to = this.all[k];
    this.current = k;
    v.walk.base = this.at[k];
    from.water?.setQuality(false);
    from.floorReflection?.setEnabled(false);
    from.mirrors?.setEnabled(false);
    to.water?.setQuality(v.settings.waterReflections);
    to.water?.setSize(v._rtW, v._rtH);
    to.floorReflection?.setSize(v._rtW, v._rtH);
    v.world = to;
    v.walk.setWorld(this.levels[k], to.theme, to.field, to.doors, to);
    v.explorer?.shifts.reset(); // dørene og lysene man har gått forbi var i en annen etasje
    this._apply();
    if (look) v._applyLook();
  }

  update(time, flicker, camera, tint) {
    for (const world of this.all) {
      if (world === this.v.world || !world.group.visible) continue;
      world.setTint(tint);
      world.update(time, flicker, camera);
    }
  }

  /** Strømmen (strømbrudd) gjelder hele bygget. */
  setPower(p) {
    for (const world of this.all) world.setPower(p);
  }

  /** Om spilleren står nær en trapp eller stige opp til etasjen over (og ikke ute under åpen himmel). */
  _nearUpOpening() {
    const level = this.levels[this.current];
    const w = this.v.walk?.walker;
    if (!level || !w) return false;
    const cx = Math.floor(w.x), cz = Math.floor(w.z);
    if (cx >= 0 && cz >= 0 && cx < level.w && cz < level.h && skyCell(level, cz * level.w + cx)) return false;
    const R2 = 25; // innen 5 m fra en åpning opp
    for (const well of this.wells) {
      if (well.k !== this.current) continue;
      for (const idx of [...well.run, well.landing]) {
        const dx = (idx % level.w) + 0.5 - w.x;
        const dz = Math.floor(idx / level.w) + 0.5 - w.z;
        if (dx * dx + dz * dz <= R2) return true;
      }
    }
    for (const l of level.ladders ?? []) {
      if (l.down) continue;
      const dx = l.x + 0.5 - w.x;
      const dz = l.z + 0.5 - w.z;
      if (dx * dx + dz * dz <= R2) return true;
    }
    return false;
  }

  _apply() {
    const curLevel = this.levels[this.current];
    const hasOpenSky = this.walking && curLevel && openRoof(curLevel) !== null;
    const showAbove = !hasOpenSky || this._nearUpOpening();
    this.all.forEach((world, k) => {
      if (!this.walking) {
        world.group.visible = k <= this.shown;
      } else if (k === this.current || k === this.current - 1) {
        world.group.visible = true;
      } else if (k === this.current + 1) {
        world.group.visible = showAbove;
      } else {
        world.group.visible = false;
      }
    });
  }

  /**
   * Et område i Noclip (view3d/zones.js) blir den verdenen man går i: samme punkt, ingen ombygging. Verdenen eies av
   * områdene (world.zone), så den kastes ikke her.
   */
  adopt(level, world) {
    this.dispose();
    [this.all, this.levels, this.wells, this.at, this.current, this.spawn] = [[world], [level], [], [0], 0, 0];
    const v = this.v;
    v.level = level;
    v.walk.base = 0;
    world.water?.setQuality(v.settings.waterReflections);
    world.water?.setSize(v._rtW, v._rtH);
    world.floorReflection?.setSize(v._rtW, v._rtH);
    v.world = world;
    v.walk.lift.reset(); // før setWorld: heisene fra forrige bygg skal ikke gjelde området
    v.walk.setWorld(level, world.theme, world.field, world.doors, world);
    this._apply();
    v._applyLook();
  }

  dispose() {
    for (const world of this.all) {
      if (world.zone) continue; // områdene i Noclip eier sine egne verdener
      this.v.scene.remove(world.group);
      world.dispose();
    }
    this.all = [];
  }
}
