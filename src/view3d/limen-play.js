// Kobler 3D-bordet `limenboard` i gåmodus (Pool Day, Noclip, egne rom) til brettspillet LIMEN,
// seiersprestasjonene (core/achievements.js) og relikviet «The Brass Keeper» (view3d/keeper-relic.js).
import { posed } from './pose-cache.js';
import { openLimenOverlay } from '../ui/limen-overlay.js';
import { limenSound } from '../audio/limen.js';
import { noteAchievements } from './achievements.js';
import { KeeperRelic } from './keeper-relic.js';

const REACH = 2.15;

export class LimenPlay {
  constructor(viewer) {
    this.v = viewer;
    this.overlay = null;
    this.keeper = new KeeperRelic(viewer);
    this._levelRef = null;
    this._pendingNote = false;
    if (typeof window !== 'undefined') {
      window.limenTest = (arg) => {
        if (arg === 'note') { this.keeper.showNote(); return true; }
        return this.keeper.setTest(arg === undefined ? !this.keeper.testOn : Boolean(arg));
      };
    }
  }

  get active() {
    return this.overlay !== null || this.keeper.noteModal !== null;
  }

  _near() {
    const w = this.v.walk;
    if (!w.active || w.rider.active || w.climb?.active || w.walker.seated) return null;
    const wk = w.walker;
    let best = null, bestD = REACH;
    for (const o of w.level?.objects ?? []) {
      if (o.id !== 'limenboard') continue;
      const p = posed(w.level, o);
      if (Math.abs(p.y - wk.floorY) > 0.75) continue;
      const d = Math.hypot(p.x - wk.x, p.z - wk.z);
      if (d < bestD) [best, bestD] = [o, d];
    }
    return best;
  }

  prompt() {
    if (this.active) return null;
    if (this._near()) return `${this.v.walk.session?.touch ? 'Tap Use to' : 'E –'} play LIMEN`;
    return this.keeper.prompt();
  }

  use() {
    if (this.active) return true;
    if (this._near()) { this.open(); return true; }
    return this.keeper.useTrophy();
  }

  open() {
    if (this.overlay) return;
    const { walk } = this.v;
    walk.input.reset();
    walk.input.enabled = false;
    walk.hud.setPrompt(null);
    const wasUnlocked = this.keeper.unlocked;
    this.overlay = openLimenOverlay({
      host: this.v.container,
      sound: (kind) => this.v.walk.sound && limenSound(this.v.audio, kind),
      onClose: () => this._closed(),
      onWin: (reason) => {
        noteAchievements(this.v, { limenWins: 1, ...(reason === 'checkmate' ? { limenMates: 1 } : {}) });
        this.keeper.syncTrophy();
        if (!wasUnlocked) this._pendingNote = true;
        this.v.hud.flash('✦ The Brass Keeper is yours — press K in the halls.', 4800);
      },
    });
    if (document.pointerLockElement) document.exitPointerLock();
  }

  _closed() {
    this.overlay = null;
    const { walk } = this.v;
    if (!walk.active) return;
    walk.input.reset();
    if (this._pendingNote) {
      this._pendingNote = false;
      this.keeper.showNote();
      return;
    }
    walk.lock();
  }

  update(dt) {
    if (this._levelRef !== this.v.walk.level) {
      this._levelRef = this.v.walk.level;
      this.keeper.syncTrophy();
    }
    this.keeper.update(dt);
  }

  release() {
    this.overlay?.close();
    this.overlay = null;
    this._pendingNote = false;
    this.keeper.release();
  }
}
