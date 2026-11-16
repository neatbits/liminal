// Slutten på Noclip i gåmodus (gen/noclip-ending.js): døren på nivå 100 fører rett inn i butikken (gen/end-store.js), som har
// forandret seg – lørdag ettermiddag, men tom. Brev 99: «If the store is empty, wait by the lamps.» Står man stille ved lampen på
// disken en stund, er turen slutt. Det lagres som fullført, og appen viser sluttsiden (viewer.options.onEnding, ui/run-dialogs.js
// noclipEndingDialog).
import { ENDING, endingState, saturdayStore, withEnding } from '../gen/noclip-ending.js';
import { endLamp } from '../gen/end-store.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { noteAchievements } from './achievements.js';

const FADE = 1400; // ms med svart skjerm før sluttsiden

export class NoclipEnding {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this.reset();
  }

  /** Ny tur. */
  reset() {
    this.arrived = false; // kom gjennom døren på nivå 100 på denne turen
    this.active = false; // man er i den tomme butikken, og slutten venter
    this.done = false;
    this.waited = 0; // s man har stått stille ved lampen
  }

  /** Gjennom døren på nivå 100 og inn i butikken (view3d/noclip.js). */
  arrive() {
    this.arrived = this.active = true;
    this.waited = 0;
  }

  /** Før man kommer inn i butikken: blir den lørdag, og venter ekspeditøren? Endrer butikken etter det. */
  prepare(store) {
    const finished = loadRuns().noclip?.finished ?? 0;
    const state = endingState({ arrived: this.arrived, finished });
    if (state.saturday) saturdayStore(store, { changed: this.arrived });
    this.active = state.ending;
    return state.saturday;
  }

  _near() {
    const { walker } = this.noclip.ex.v.walk;
    const lamp = endLamp();
    return !!this.noclip.zones.zone?.store && Math.hypot(lamp.x - walker.x, lamp.z - walker.z) < ENDING.REACH;
  }

  prompt() {
    if (!this.active || this.done || !this._near()) return null;
    return this.waited > ENDING.WAIT / 2 ? 'Ellis says hello.' : 'Wait by the lamp…';
  }

  /** Ingenting å trykke på: man venter (update). */
  use() {
    return false;
  }

  /** Hver ramme: står man stille ved lampen i ENDING.WAIT sekunder, er det slutt. */
  update(dt) {
    if (!this.active || this.done) return;
    const { walker } = this.noclip.ex.v.walk;
    const still = this._near() && Math.hypot(walker.vx ?? 0, walker.vz ?? 0) < ENDING.STILL;
    this.waited = still ? this.waited + dt : Math.max(0, this.waited - dt * 2);
    if (this.waited >= ENDING.WAIT) this.finish();
  }

  /** Slutten: svart skjerm, lagret som fullført, og sluttsiden. */
  finish() {
    if (this.done) return;
    this.done = true;
    const ex = this.noclip.ex;
    const v = ex.v;
    const runs = loadRuns();
    const noclip = withEnding(runs.noclip);
    if (!this.noclip.run?.test) saveRuns({ ...runs, noclip }); // en testtur lagrer ikke slutten
    noteAchievements(v); // Ellis says hello (core/achievements.js)
    v.hud.fade(true);
    setTimeout(() => {
      if (v.mode !== 'walk') return;
      ex.stats.skip(); // sluttsiden har tallene; ingen oppsummering i tillegg
      v.exitWalk(false);
      v.options.onEnding?.({ letters: this.noclip.letters.count, runs: (noclip.runs ?? 0) + 1, bestDistance: noclip.bestDistance ?? 0, finished: noclip.finished });
    }, FADE);
    return true;
  }
}
