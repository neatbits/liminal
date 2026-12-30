// «The Brass Keeper» – seiersbelønningen for å slå den tomme stolen i LIMEN:
// • Tast K: Seam Sense (6 s gyllen retningstråd gjennom vegger mot utgang, brev, tape, nøkkel)
//   og Gate Step (glir rett gjennom én låst dør eller tynn innervegg, 12 s nedkjøling).
// • Fysisk gyllen Messing-Keeper-statuett + notat på LIMEN-bord og butikkdisken (Level 0).
// • Test-bryter: Ctrl+Shift+K eller window.limenTest(on?) i konsollen.
import * as THREE from 'three';
import { loadRuns } from '../core/storage.js';
import { posed } from './pose-cache.js';
import { KEEPER, CHAIR_NOTE, hasBrassKeeper, findSeamTargets, findGateStep } from '../core/limen/reward.js';
import { limenSound } from '../audio/limen.js';
import { makeKeeperTrophy } from '../world/props-limen.js';

const V = new THREE.Vector3();

export class KeeperRelic {
  constructor(viewer) {
    this.v = viewer;
    this.testOn = false;
    this.senseLeft = 0;
    this.gateReadyAt = 0;
    this.targets = [];
    this.noteModal = null;
    this.trophyGroup = null;
    this.storeSpots = [];

    this.layer = document.createElement('div');
    this.layer.className = 'keeper-layer';
    this.pulseEl = document.createElement('div');
    this.pulseEl.className = 'keeper-pulse';
    this.phaseEl = document.createElement('div');
    this.phaseEl.className = 'keeper-phase';
    this.badgeEl = document.createElement('div');
    this.badgeEl.className = 'keeper-badge';
    this.badgeEl.hidden = true;
    this.layer.append(this.pulseEl, this.phaseEl, this.badgeEl);
    viewer.container.append(this.layer);
    this.beaconEls = [];
  }

  get unlocked() {
    return hasBrassKeeper(loadRuns(), this.testOn);
  }

  /** Test-bryter (Ctrl+Shift+K eller window.limenTest): skrur på/av relikviet uten å endre ekte lagring. */
  setTest(on = !this.testOn) {
    this.testOn = Boolean(on);
    this.gateReadyAt = 0;
    this.syncTrophy();
    this.v.hud.flash(
      this.testOn
        ? 'TEST: Brass Keeper ON — press K (Seam Sense / Gate Step through doors & thin walls)'
        : 'TEST: Brass Keeper OFF',
      3200,
    );
    return this.testOn;
  }

  /** Kalles etter seier eller nivåbytte for å vise trofeet og HUD-merket. */
  syncTrophy() {
    if (this.trophyGroup) {
      this.v.scene.remove(this.trophyGroup);
      this.trophyGroup = null;
    }
    this.storeSpots = [];
    const level = this.v.walk.level;
    this._syncBadge();
    if (!this.unlocked || !level) return;

    const grp = new THREE.Group();
    const baseY = this.v.walk.base ?? 0;
    const objs = level.objects ?? [];
    for (const o of objs) {
      if (o.id === 'limenboard') {
        const p = posed(level, o);
        const m = makeKeeperTrophy({ note: false }); // ren statuett på bordhjørnet (ingen kollisjon med E – play LIMEN)
        m.position.set(p.x + 0.30, p.y + baseY + 0.745, p.z + 0.28);
        grp.add(m);
      }
    }
    if (level.theme === 'store') {
      // Velg den ledige disken (30,5) uten kassaapparat oppå.
      const freeCounter = objs.find((o) => o.id === 'counter' && !objs.some((q) => q !== o && q.x === o.x && q.z === o.z));
      const p = freeCounter ? posed(level, freeCounter) : { x: 30.5, y: 0, z: 5.5, h: 0.92 };
      const m = makeKeeperTrophy({ note: true });
      m.position.set(p.x, p.y + baseY + (freeCounter ? p.h : 0.92), p.z);
      grp.add(m);
      this.storeSpots.push({ x: p.x, y: p.y, z: p.z });
    } else if (level.poolDay) {
      // Pool Day: på den ledige halvdelen av det utskårne hjørnebordet ved peisen (godt unna bordlampen og LIMEN-bordet).
      const side = objs.find((o) => o.id === 'sidetable');
      const p = side ? posed(level, side) : { x: 2.5, y: 0, z: 26.53, h: 0.75 };
      const x = p.x - 0.36, z = p.z - 0.06;
      const m = makeKeeperTrophy({ note: true });
      m.position.set(x, p.y + baseY + (side ? p.h : 0.75), z);
      m.rotation.y = Math.PI; // lappen vendt naturlig mot spilleren ved bordet
      grp.add(m);
      this.storeSpots.push({ x, y: p.y, z });
    }
    if (grp.children.length) {
      this.trophyGroup = grp;
      this.v.scene.add(grp);
    }
  }

  _syncBadge() {
    const show = this.unlocked && this.v.walk.active && !this.v.walk.paused;
    this.badgeEl.hidden = !show;
    if (!show) return;
    const cd = Math.ceil((this.gateReadyAt - performance.now()) / 1000);
    const tag = this.testOn && !hasBrassKeeper(loadRuns(), false) ? ' · TEST' : '';
    this.badgeEl.innerHTML = cd > 0
      ? `<b>◇ K</b> Keeper · Gate ${cd}s${tag}`
      : `<b>◇ K</b> Brass Keeper${tag}`;
  }

  prompt() {
    const w = this.v.walk;
    if (!this.unlocked || !w.active || !this.storeSpots.length) return null;
    const wk = w.walker;
    for (const s of this.storeSpots) {
      if (Math.hypot(s.x - wk.x, s.z - wk.z) < 2.2) return 'E – read the Empty Chair’s note';
    }
    return null;
  }

  useTrophy() {
    if (!this.prompt()) return false;
    this.showNote();
    return true;
  }

  /** Åpner det kryptiske notatet fra den tomme stolen. */
  showNote() {
    if (this.noteModal) return;
    const wrap = document.createElement('div');
    wrap.className = 'keeper-note-bg';
    wrap.innerHTML = `
      <div class="keeper-note" role="dialog" aria-modal="true" aria-label="${CHAIR_NOTE.title}">
        <div class="keeper-note-crown">◇ THE BRASS KEEPER ◇</div>
        <h3>${CHAIR_NOTE.title}</h3>
        ${CHAIR_NOTE.lines.map((l) => `<p>${l}</p>`).join('')}
        <button type="button" class="limen-btn" data-act="close">Keep the relic (Esc)</button>
      </div>`;
    const close = () => {
      if (!this.noteModal) return;
      this.noteModal = null;
      window.removeEventListener('keydown', onKey, true);
      wrap.remove();
      if (this.v.walk.active && !this.v.walk.limen?.active) this.v.walk.lock();
    };
    const onKey = (e) => {
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    };
    window.addEventListener('keydown', onKey, true);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-act="close"]')) close();
    });
    this.noteModal = { close };
    this.v.container.append(wrap);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Tast K: Gate Step gjennom låst dør/tynn vegg rett foran deg, ellers Seam Sense-puls. */
  use() {
    const w = this.v.walk;
    if (!this.unlocked || !w.active || w.paused || w.limen?.active || w.arcade?.active || w.terminal?.active) return false;
    if (w.rider.active || w.climb?.active || w.sea?.active || w.plane?.active || w.walker.seated) return false;
    const wk = w.walker;
    const now = performance.now();

    const step = findGateStep(w.level, wk.x, wk.z, wk.floorY, wk.yaw);
    if (step && now >= this.gateReadyAt) {
      wk.x = step.x;
      wk.z = step.z;
      wk.floorY = step.floorY;
      wk.y = step.floorY;
      wk.vx = wk.vz = wk.vy = 0;
      this.gateReadyAt = now + KEEPER.GATE_COOLDOWN * 1000;
      if (w.sound) limenSound(this.v.audio, 'phase');
      this._triggerFx(this.phaseEl);
      this.v.hud.flash(step.kind === 'door' ? 'Gate Step — slipped past the door.' : 'Gate Step — passed through the wall.', 2200);
      this._syncBadge();
      return true;
    }

    // Seam Sense: gyllen resonans som viser utgang, brev, taper og nøkler gjennom vegger.
    this.targets = findSeamTargets(w.level, wk.x, wk.z);
    this.senseLeft = KEEPER.SENSE_SEC;
    if (w.sound) limenSound(this.v.audio, 'sense');
    this._triggerFx(this.pulseEl);
    this._rebuildBeacons();
    if (step && now < this.gateReadyAt) {
      const cd = Math.ceil((this.gateReadyAt - now) / 1000);
      this.v.hud.flash(`Seam Sense active · Gate Step ready in ${cd}s`, 2000);
    } else if (!this.targets.length) {
      this.v.hud.flash('The Brass Keeper hums quietly.', 1800);
    }
    return true;
  }

  _triggerFx(el) {
    el.classList.remove('go');
    void el.offsetWidth;
    el.classList.add('go');
  }

  _rebuildBeacons() {
    for (const el of this.beaconEls) el.remove();
    this.beaconEls = this.targets.map((t) => {
      const el = document.createElement('div');
      el.className = `keeper-beacon ${t.kind}`;
      el.innerHTML = `<span class="kb-dir">◇</span><span class="kb-txt">${t.label}</span><span class="kb-dist"></span>`;
      this.layer.append(el);
      return el;
    });
  }

  update(dt) {
    this._syncBadge();
    if (this.senseLeft <= 0) return;
    this.senseLeft = Math.max(0, this.senseLeft - dt);
    if (this.senseLeft === 0 || !this.v.walk.active) {
      for (const el of this.beaconEls) el.remove();
      this.beaconEls = [];
      return;
    }
    const cam = this.v.camera;
    const baseY = this.v.walk.base ?? 0;
    const wk = this.v.walk.walker;
    const W = this.v.container.clientWidth || window.innerWidth;
    const H = this.v.container.clientHeight || window.innerHeight;
    const alpha = Math.min(1, this.senseLeft / 1.1);

    for (let i = 0; i < this.targets.length; i++) {
      const t = this.targets[i], el = this.beaconEls[i];
      if (!el) continue;
      V.set(t.x, t.y + baseY, t.z).project(cam);
      const behind = V.z > 1;
      let sx = (V.x * 0.5 + 0.5) * W;
      let sy = (-V.y * 0.5 + 0.5) * H;
      if (behind) { sx = W - sx; sy = H - 56; }
      const pad = 44;
      const clamped = behind || sx < pad || sx > W - pad || sy < pad || sy > H - pad;
      sx = Math.max(pad, Math.min(W - pad, sx));
      sy = Math.max(pad, Math.min(H - pad, sy));
      el.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -50%)`;
      el.style.opacity = alpha.toFixed(2);
      el.classList.toggle('edge', clamped);
      const dist = Math.max(1, Math.round(Math.hypot(t.x - wk.x, t.z - wk.z)));
      el.querySelector('.kb-dist').textContent = `${dist}m`;
      el.querySelector('.kb-dir').textContent = !clamped ? '◇' : sx <= pad + 2 ? '◀' : sx >= W - pad - 2 ? '▶' : sy <= pad + 2 ? '▲' : '▼';
    }
  }

  release() {
    this.noteModal?.close();
    this.senseLeft = 0;
    for (const el of this.beaconEls) el.remove();
    this.beaconEls = [];
    this.badgeEl.hidden = true;
  }
}
