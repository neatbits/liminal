// Oppsummeringen når man går ut av en tur – Noclip, kassettjakten eller Lights out: hvor dypt, hvor langt man gikk, hvor
// lenge, kassetter og brev, og om det var lengst noensinne. Explorer (view3d/explore.js) teller underveis og lager den når
// man går ut; appen viser den (ui/run-dialogs.js, runSummaryDialog) når gåmodus er slutt. Spot the wrong, The Descent og
// Daily level har egne resultatsider og får ingen.

const MIN_TIME = 20; // s: kortere turer (en rask titt) får ingen oppsummering

export class RunStats {
  constructor() {
    this.reset();
  }

  /** En ny tur. records: rekordene før turen (loadRuns().noclip og kassettjaktens fremgang). */
  reset({ noclip = {}, deepest = 0, letters = 0 } = {}) {
    this.time = 0; // s i gåmodus, uten pauser
    this.walked = 0; // m på nivåene man har forlatt
    this.deepest = 0;
    this.skipped = false;
    this.before = { distance: noclip.bestDistance ?? 0, depth: noclip.bestDepth ?? 0, deepest, letters };
  }

  /** Modusen viser sitt eget resultat (Spot the wrong, The Descent, Daily level): ingen oppsummering denne gangen. */
  skip() {
    this.skipped = true;
  }

  /** Hver ramme (ikke på pause). */
  update(dt, depth) {
    this.time += dt;
    this.deepest = Math.max(this.deepest, depth);
  }

  /** Før et nytt nivå: walker.reset nullstiller avstanden der. */
  leaving(walker) {
    this.walked += walker.distance;
  }

  /**
   * Oppsummeringen, eller null (for kort, eller ingenting å vise). info: { mode ('noclip' | 'tapes' | 'lights'), walker,
   * depth (Noclip: dypeste), distance (Noclip: meter innover), tapes, letters (nye brev på turen) }.
   */
  summary({ mode, walker, depth = this.deepest, distance = null, tapes = 0, letters = 0 }) {
    if (this.skipped || this.time < MIN_TIME || depth < 1) return null; // aldri kommet videre (eller inn bak lagerveggen)
    const walked = Math.round(this.walked + (walker?.distance ?? 0));
    const out = { mode, depth, walked, time: this.time, tapes, letters };
    if (mode === 'noclip') {
      out.distance = Math.round(distance ?? 0);
      out.record = out.distance > this.before.distance && this.before.distance > 0;
      out.best = Math.max(out.distance, this.before.distance);
    } else {
      out.record = depth > this.before.deepest && this.before.deepest > 0;
      out.best = Math.max(depth, this.before.deepest);
    }
    return out;
  }
}
