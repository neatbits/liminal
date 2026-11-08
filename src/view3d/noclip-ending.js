// Slutten på Noclip i gåmodus (gen/noclip-ending.js): døren på nivå 100 fører tilbake til butikken, som har forandret seg
// (lørdag ettermiddag), og E ved ekspeditøren («tell him Ellis says hello») avslutter turen. Det lagres som fullført, og appen
// viser sluttsiden (viewer.options.onEnding, ui/run-dialogs.js noclipEndingDialog).
import { ENDING, endingState, saturdayStore, withEnding } from '../gen/noclip-ending.js';
import { objectPose } from '../core/objects.js';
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
    this.active = false; // ekspeditøren venter
    this.done = false;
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
    const walk = this.noclip.ex.v.walk;
    const cashier = walk.level?.objects?.find((o) => o.id === 'cashier');
    if (!cashier) return false;
    const p = objectPose(walk.level, cashier);
    return Math.hypot(p.x - walk.walker.x, p.z - walk.walker.z) < ENDING.REACH;
  }

  prompt() {
    if (!this.active || this.done || this.noclip.zones.active || !this._near()) return null;
    return `${this.noclip.ex.v.walk.session.touch ? 'Tap Use to' : 'E –'} tell him Ellis says hello`;
  }

  /** E: sier det til ekspeditøren. Returnerer true når det ble brukt. */
  use() {
    if (!this.prompt()) return false;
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
