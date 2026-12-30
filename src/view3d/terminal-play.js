// Spillbare 3D CRT-terminaler i gåmodus (samme mønster som view3d/arcade-play.js, uten popup):
// gå bort til en PC (`pc`) eller laptop (`laptop`) og trykk E — kameraet glir mykt rett inn foran
// 3D-skjermen, du skriver ekte DOS-kommandoer rett på bilderøret (HELP, MANUAL, DIR, TYPE, EXIT …),
// og Esc eller EXIT går mykt tilbake uten å åpne pausemenyen.
import * as THREE from 'three';
import { DosSession } from '../core/terminal-dos.js';
import { getDosProfile } from '../core/dos-profiles.js';
import { ARCHIVE_BY_ID } from '../gen/city-archive.js';
import { getTheme } from '../core/themes.js';
import { loadRuns } from '../core/storage.js';
import { store } from '../core/store-backend.js';
import { switchClick } from '../audio/handling.js';
import { holdEscape, letGoEscape } from './boat-escape.js';
import { posed } from './pose-cache.js';
import { TerminalScreen } from './terminal-screen.js';

const REACH = 2.1;
const EASE = 0.35; // s: kameraet glir inn foran CRT-skjermen
const POWER = 0.35;
const SCORE_KEY = 'liminal.dos.scores.v1';

function loadDosScores() {
  try { return JSON.parse(store()?.getItem(SCORE_KEY) || '{}'); } catch { return {}; }
}
function saveDosScore(game, val) {
  try { const s = loadDosScores(); s[game] = Math.max(s[game] || 0, val); store()?.setItem(SCORE_KEY, JSON.stringify(s)); } catch { /* lagring blokkert */ }
}

/** Ekte 1984 PC-speaker firkantbølge-pip for DOS-spillene CORRIDOR.EXE og RELAY.EXE. */
function pcBeep(audio, kind) {
  const ctx = audio?.ctx;
  if (!ctx) return;
  const seq = {
    start: [[523, 0, 0.06], [659, 0.065, 0.08]],
    pickup: [[660, 0, 0.05], [990, 0.055, 0.08]],
    level: [[523, 0, 0.06], [659, 0.065, 0.06], [784, 0.13, 0.11]],
    bump: [[150, 0, 0.05]],
    gameover: [[330, 0, 0.09], [247, 0.1, 0.1], [165, 0.21, 0.18]],
    exit: [[440, 0, 0.05], [330, 0.055, 0.07]],
    step: [[280, 0, 0.018]],
  }[kind];
  if (!seq) return;
  const now = ctx.currentTime;
  for (const [freq, off, dur] of seq) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(kind === 'step' ? 0.012 : 0.038, now + off);
    g.gain.exponentialRampToValueAtTime(0.0008, now + off + dur);
    o.connect(g).connect(ctx.destination);
    o.start(now + off); o.stop(now + off + dur + 0.01);
  }
}

export class TerminalPlay {
  constructor(viewer) {
    this.v = viewer;
    this.on = null; // { o, pose, session, screen, world, t, baseFov }
    this._key = (e) => {
      if (!this.on || this.v.walk.paused || e.ctrlKey || e.metaKey || /^F\d+$/.test(e.code)) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // blokkerer WASD, E, F, M, L, U, Esc osv. så all skriving går rett til DOS
      if (e.code === 'Escape' && !this.on.session.app) { this.release(true); return; }
      const res = this.on.session.key(e.key, e.code);
      if (res.beep && this.v.walk.sound && this.v.audio?.ctx) {
        if (res.beep === 'key' || res.beep === 'enter') switchClick(this.v.audio, res.beep === 'enter');
        else pcBeep(this.v.audio, res.beep);
      }
      if (res.exit) this.release(false);
    };
  }

  get active() {
    return this.on !== null;
  }

  _near() {
    const w = this.v.walk;
    if (!w.active || w.rider.active || w.climb?.active || w.walker.seated || w.power < POWER) return null;
    const level = w.level;
    if (!level) return null;
    const wk = w.walker;
    let best = null, bestD = REACH;
    for (const o of level.objects ?? []) {
      if (o.id !== 'pc' && o.id !== 'laptop') continue;
      if (o.moment || o.gate || o.shiftHidden || o.tip || o.archiveLocked) continue;
      const p = posed(level, o);
      if (Math.abs(p.y - wk.floorY) > 1.35) continue;
      const pad = Math.min(0.8, Math.max(p.w, p.d) * 0.45);
      const d = Math.hypot(p.x - wk.x, p.z - wk.z) - pad;
      if (d < bestD) [best, bestD] = [{ o, pose: p }, d];
    }
    return best;
  }

  prompt() {
    if (this.on) return null;
    const near = this._near();
    if (!near) return null;
    const e = this.v.walk.session?.touch ? 'Tap Use to' : 'E –';
    if (near.o.dosProfile) {
      const prof = getDosProfile(near.o.dosProfile);
      if (prof?.promptTag) return this.v.walk.session?.touch ? prof.promptTag.replace('E –', 'Tap Use to') : prof.promptTag;
    }
    if (near.o.cityArchive) {
      const rec = ARCHIVE_BY_ID.get(near.o.cityArchive);
      return `${e} use Meridian terminal (${rec?.code ?? 'ARCHIVE'})`;
    }
    return `${e} use CRT terminal`;
  }

  /** E: setter seg foran 3D CRT-skjermen (hvis ikke allerede i gang; når man sitter ved skjermen går E til skriving!). */
  use() {
    if (this.on) return true;
    const near = this._near();
    const { walk } = this.v;
    if (!near || !walk.world?.group) return false;
    const level = walk.level;
    const nc = this.v.explorer?.noclip;
    const rec = near.o.cityArchive ? ARCHIVE_BY_ID.get(near.o.cityArchive) : null;
    const depth = nc?.active && nc.zones.active ? (nc.zones.c ?? 0) + 1 : (rec?.depth ?? 0);
    if (rec && nc?.things?.archive) nc.things.archive.collect(rec.id);
    const foundIds = loadRuns().facts?.cityArchive ?? [];
    const session = new DosSession({
      record: rec,
      depth,
      themeName: getTheme(level?.theme)?.name ?? level?.theme ?? 'Sector 0',
      lightCount: level?.lights?.filter((x) => x > 0).length ?? 0,
      foundIds,
      profile: near.o.dosProfile ?? null,
      scores: loadDosScores(),
      onScore: saveDosScore,
    });
    const screen = new TerminalScreen(near.o.id, near.pose, near.o.scale ?? 1);
    walk.world.group.add(screen.group);
    this.on = { o: near.o, pose: near.pose, session, screen, world: walk.world, t: 0, baseFov: this.v.camera.fov };
    if (this.v.hud?.crosshair) this.v.hud.crosshair.style.visibility = 'hidden';
    this.v.hud?.setPrompt?.(null);
    walk.input.reset();
    window.addEventListener('keydown', this._key, true);
    holdEscape();
    if (walk.sound && this.v.audio?.ctx) switchClick(this.v.audio, true);
    return true;
  }

  release(byEscape = false) {
    if (!this.on) return;
    const { walk, camera } = this.v;
    this.on.screen.dispose();
    camera.fov = this.on.baseFov;
    camera.updateProjectionMatrix();
    this.on = null;
    if (this.v.hud?.crosshair) this.v.hud.crosshair.style.visibility = '';
    window.removeEventListener('keydown', this._key, true);
    walk.input.reset();
    if (byEscape) letGoEscape(walk.session, true);
    if (walk.sound && this.v.audio?.ctx) switchClick(this.v.audio, false);
  }

  /** Hver ramme: tegner den levende CRT-skjermen og glir kameraet mykt inn foran bilderøret. */
  update(dt) {
    const on = this.on, { walk, camera } = this.v;
    if (!on || walk.paused) return;
    if (!walk.active || walk.world !== on.world) return this.release();
    walk.input.consumeLook();
    on.t += dt;
    const tickRes = on.session.tick(dt);
    if (tickRes?.beep && walk.sound && this.v.audio?.ctx) pcBeep(this.v.audio, tickRes.beep);
    on.screen.draw(on.session, on.t, walk.power < POWER ? 0 : Math.min(1, walk.power));
    const u = Math.min(1, on.t / EASE), k = u * u * (3 - 2 * u);
    const { eye, target } = on.screen.eyeAndTarget();
    const turn = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, target, camera.up));
    camera.position.lerp(eye, k);
    camera.quaternion.slerp(turn, k);
    // Litt smalere FOV (56°) gir knivskarp DOS-tekst mens hele 3D-skjermrammen og rommet rundt fortsatt synes!
    const wantFov = Math.min(on.baseFov, 56);
    if (Math.abs(camera.fov - wantFov) > 0.05) {
      camera.fov += (wantFov - camera.fov) * k;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
}
