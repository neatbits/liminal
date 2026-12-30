// City Archive i gåmodus (gen/archive-room.js): det stille 3D-arkivrommet fra hovedmenyen.
// Låses opp når spilleren finner det første dokumentet i Noclip, og fylles gradvis med
// ekte 3D-plaketter, blåkopier, spillbare 3D DOS CRT-terminaler, kortbølgeradio og 16mm-fremviser.
// Testbryter: F9 inne i rommet skifter raskt mellom 1/12, 4/12, 8/12 og 12/12!
import { archiveRoomLevel } from '../gen/archive-room.js';
import { CITY_ARCHIVE, ARCHIVE_BY_ID } from '../gen/city-archive.js';
import { mulberry32 } from '../core/rng.js';
import { loadRuns, saveRuns } from '../core/storage.js';
import { posed } from './pose-cache.js';
import { switchClick } from '../audio/handling.js';
import { openArchiveEntry } from '../ui/archive-dialog.js';
import { openRadioDialog } from '../ui/radio-dialog.js';
import { createTripodProjection } from '../world/cinema-slideshow.js';
import { lockMood, quietMood } from './mood.js';

const REACH = 2.2;
const SEED = 1984;
const TEST_STAGES = [1, 4, 8, 12];

export class ArchiveRun {
  /** @param explorer view3d/explore.js */
  constructor(explorer) {
    this.ex = explorer;
    this.run = null;
    this._modalOpen = false;
    this.proj = null; // aktiv 3D 16mm-projeksjon mot lerretet på føtter
    this._onKey = (e) => {
      if (!this.run || e.code !== 'F9' || this._modalOpen || this.ex.v.walk.paused || this.ex.v.walk.terminal?.active) return;
      e.preventDefault();
      this.cycleTestStage();
    };
  }

  get active() {
    return this.run !== null;
  }

  _foundIds() {
    return loadRuns().facts?.cityArchive ?? [];
  }

  start(overrideIds = null) {
    const ex = this.ex, v = ex.v;
    ex.home ??= v.level;
    ex.tapeCount = () => 0;
    ex.depth = 1;
    const ids = overrideIds ?? this._foundIds();
    const level = archiveRoomLevel(ids);
    this.run = { level, ids: [...ids] };
    ex.arrive(level, mulberry32(SEED), { loops: false });
    v.walk.noDrift = true;
    lockMood(v, true);
    ex.tapes.clear();
    ex.found = ex.total = 0;
    v.hud.title('CITY ARCHIVE', `Meridian Prototype IV · ${ids.length} of ${CITY_ARCHIVE.length} recovered`);
    v.hud.fade(false);
    window.addEventListener('keydown', this._onKey);
    clearTimeout(this._hint);
    const msg = ids.length >= CITY_ARCHIVE.length
      ? 'All 12 municipal records recovered. Press U with the flashlight to inspect the south wall.'
      : 'Walk the archive to inspect your recovered records. Press F9 to preview archive stages.';
    this._hint = setTimeout(() => this.run && v.hud.flash(msg, 6000), 2600);
  }

  /** Testbryter (F9 i arkivrommet): skifter mellom 1/12, 4/12, 8/12 og 12/12 og bygger rommet live! */
  cycleTestStage() {
    const cur = this._foundIds().length;
    const next = TEST_STAGES.find((n) => n > cur) ?? TEST_STAGES[0];
    const ids = CITY_ARCHIVE.slice(0, next).map((r) => r.id);
    const runs = loadRuns();
    saveRuns({ ...runs, facts: { ...(runs.facts ?? {}), cityArchive: ids } });
    const v = this.ex.v, wk = v.walk.walker;
    const keep = { x: wk.x, z: wk.z, yaw: wk.yaw, pitch: wk.pitch };
    this._stopProj();
    const level = archiveRoomLevel(ids);
    this.run = { level, ids };
    v.setLevel(level, { explorer: true });
    wk.x = keep.x; wk.z = keep.z; wk.yaw = keep.yaw; wk.pitch = keep.pitch;
    wk.settle(v.walk.level);
    v.hud.flash(`Archive test stage: ${next} / ${CITY_ARCHIVE.length} records loaded`, 3500);
  }

  extra() {
    if (!this.run) return null;
    return `CITY ARCHIVE · ${this.run.ids.length} / ${CITY_ARCHIVE.length}`;
  }

  update(dt) {
    if (this.proj && !this.ex.v.walk.paused) this.proj.update(dt);
  }

  _stopProj() {
    this.proj?.dispose();
    this.proj = null;
  }

  stop() {
    clearTimeout(this._hint);
    this._stopProj();
    window.removeEventListener('keydown', this._onKey);
    if (this._modalOpen) {
      this._modalOpen = false;
      this.ex.v.walk.session?.endModal?.();
    }
    if (this.run) {
      this.ex.v.walk.noDrift = false;
      lockMood(this.ex.v, false);
      if (this.mood) quietMood(this.ex.v, this.mood);
    }
    this.run = null;
  }

  _pauseForModal() {
    this._modalOpen = true;
    this.ex.v.walk.session?.beginModal?.();
  }

  _resumeAfterModal() {
    this._modalOpen = false;
    this.ex.v.walk.session?.endModal?.();
  }

  _near() {
    const level = this.run?.level;
    if (!level) return null;
    const w = this.ex.v.walk.walker;
    let best = null, bestD = REACH;
    for (const o of level.objects ?? []) {
      const isFoundDoc = o.cityArchive && o.id !== 'pc' && o.id !== 'laptop';
      const ok = isFoundDoc || o.archiveMissing || o.archiveLocked || o.id === 'boombox' || o.id === 'archiveprojector' || (o.id === 'tripodscreen' && !!this.proj);
      if (!ok) continue;
      const p = posed(level, o);
      const pad = Math.min(1.4, Math.max(p.w, p.d) * 0.45);
      const d = Math.hypot(p.x - w.x, p.z - w.z) - pad;
      if (d < bestD) [best, bestD] = [o, d];
    }
    return best;
  }

  prompt() {
    const o = this._near();
    if (!o) return null;
    const e = this.ex.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (o.cityArchive) {
      const rec = ARCHIVE_BY_ID.get(o.cityArchive);
      if (rec?.kind === 'blueprint') return `${e} inspect blueprint (${rec.code})`;
      return `${e} read municipal plaque (${rec?.code ?? ''})`;
    }
    if (o.archiveLocked) {
      const rec = ARCHIVE_BY_ID.get(o.archiveLocked);
      return `${rec?.code ?? 'Terminal'} · Level ${rec?.depth ?? '?'} — offline (find in Noclip)`;
    }
    if (o.archiveMissing) {
      const rec = ARCHIVE_BY_ID.get(o.archiveMissing);
      const kind = rec?.kind === 'blueprint' ? 'blueprint slot' : 'plaque mount';
      return `${rec?.code ?? ''} · Empty ${kind} (find on Level ${rec?.depth ?? '?'})`;
    }
    if (o.id === 'boombox') return `${e} tune shortwave radio`;
    if (o.id === 'archiveprojector') return `${e} ${this.proj ? 'switch off' : 'switch on'} 16mm archive projector`;
    if (o.id === 'tripodscreen' && this.proj) return `${e} next archive slide`;
    return null;
  }

  use() {
    const o = this._near();
    if (!o) return false;
    const v = this.ex.v;
    const audio = v.walk.sound ? v.audio : null;
    if (o.archiveLocked || o.archiveMissing) {
      const rec = ARCHIVE_BY_ID.get(o.archiveLocked ?? o.archiveMissing);
      v.hud.flash(`${rec?.code ?? 'Record'} has not been recovered yet — look on Noclip Level ${rec?.depth ?? '?'}.`, 4000);
      return true;
    }
    if (o.id === 'archiveprojector') {
      if (audio?.ctx) switchClick(audio, true);
      if (this.proj) { this._stopProj(); v.hud.flash('16mm archive projector switched off.', 2500); return true; }
      const screen = this.run.level.objects.find((x) => x.id === 'tripodscreen');
      if (screen && v.world?.group) {
        this.proj = createTripodProjection(v.world, this.run.level, o, screen, {
          onAdvance: () => { if (v.walk.sound && v.audio?.ctx) switchClick(v.audio, true); },
        });
        v.hud.flash('16mm projector running — press E at the screen to skip slides.', 4000);
      }
      return true;
    }
    if (o.id === 'tripodscreen' && this.proj) {
      this.proj.next();
      return true;
    }
    if (audio?.ctx) switchClick(audio, true);
    this._pauseForModal();
    if (o.cityArchive) {
      const rec = ARCHIVE_BY_ID.get(o.cityArchive);
      openArchiveEntry(rec, { foundCount: this.run.ids.length, onClose: () => this._resumeAfterModal() });
      return true;
    }
    if (o.id === 'boombox') {
      openRadioDialog({ audio, onClose: () => this._resumeAfterModal() });
      return true;
    }
    return false;
  }
}
