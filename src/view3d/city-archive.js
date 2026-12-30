// Kjøretidsstyring for Byens arkiv (gen/city-archive.js: plaketter og blåkopier; PC-terminaler kjøres
// direkte i 3D på skjermen via view3d/terminal-play.js), kortbølgeradio, 16mm-fremviser og UV-filteret (U).
import { CITY_ARCHIVE, ARCHIVE_BY_ID } from '../gen/city-archive.js';
import { loadRuns } from '../core/storage.js';
import { posed } from './pose-cache.js';
import { noteAchievements } from './achievements.js';
import { switchClick } from '../audio/handling.js';
import { openArchiveEntry } from '../ui/archive-dialog.js';
import { openRadioDialog } from '../ui/radio-dialog.js';

const REACH = 2.15;

/** Har spilleren låst opp UV-arkitektfilteret (alle 12 deler av Byens arkiv)? */
export function hasUvFilter() {
  const ids = loadRuns().facts?.cityArchive ?? [];
  return ids.length >= CITY_ARCHIVE.length;
}

export class CityArchive {
  /** @param noclip view3d/noclip.js (NoclipRun) */
  constructor(noclip) {
    this.noclip = noclip;
    this._modalOpen = false;
  }

  get v() { return this.noclip.ex.v; }

  _level() {
    const z = this.noclip.zones;
    return this.noclip.run && z.active ? z.zone?.level ?? null : null;
  }

  _foundSet() {
    return new Set(loadRuns().facts?.cityArchive ?? []);
  }

  reset() {
    if (this._modalOpen) {
      this._modalOpen = false;
      this.v.walk.session?.endModal?.();
    }
  }

  update() {}

  /** Lagrer et funnet by-dokument (kalles også fra 3D CRT-terminalen) og melder fra ved 12/12 (UV-filter). */
  collect(id) {
    const before = this._foundSet();
    if (!before.has(id)) {
      noteAchievements(this.v, { cityArchive: id }, this.noclip._live());
      const after = this._foundSet();
      if (before.size === 0 && after.size >= 1) {
        setTimeout(() => {
          this.v.hud.flash('City Archive unlocked in the Main Menu (1/12).', 6000, { big: true });
        }, 600);
      } else if (after.size >= CITY_ARCHIVE.length) {
        setTimeout(() => {
          this.v.hud.flash('UV Architect Filter unlocked — press U with the flashlight to reveal hidden markings.', 7000, { big: true });
        }, 600);
      }
      return after.size;
    }
    return before.size;
  }

  _pauseForModal() {
    this._modalOpen = true;
    this.v.walk.session?.beginModal?.();
  }

  _resumeAfterModal() {
    this._modalOpen = false;
    this.v.walk.session?.endModal?.();
  }

  _near() {
    const level = this._level();
    if (!level) return null;
    const w = this.v.walk.walker;
    let best = null, bestD = REACH;
    for (const o of level.objects ?? []) {
      const isArchiveProp = o.cityArchive && o.id !== 'pc' && o.id !== 'laptop';
      const ok = isArchiveProp || o.id === 'radio' || o.id === 'boombox';
      if (!ok || o.moment || o.gate || o.shiftHidden) continue;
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
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (o.cityArchive) {
      const rec = ARCHIVE_BY_ID.get(o.cityArchive);
      if (rec?.kind === 'blueprint') return `${e} inspect blueprint (${rec.code})`;
      return `${e} read municipal plaque (${rec?.code ?? ''})`;
    }
    if (o.id === 'radio' || o.id === 'boombox') return `${e} tune shortwave radio`;
    return null;
  }

  use() {
    const o = this._near();
    if (!o) return false;
    const audio = this.v.walk.sound ? this.v.audio : null;
    if (audio?.ctx) switchClick(audio, true);
    this._pauseForModal();

    if (o.cityArchive) {
      const rec = ARCHIVE_BY_ID.get(o.cityArchive);
      const count = this.collect(o.cityArchive);
      openArchiveEntry(rec, { foundCount: count, onClose: () => this._resumeAfterModal() });
      return true;
    }
    if (o.id === 'radio' || o.id === 'boombox') {
      openRadioDialog({ audio, onClose: () => this._resumeAfterModal() });
      return true;
    }
    return false;
  }
}
