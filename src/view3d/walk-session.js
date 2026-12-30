// Pause og gjenopptaking av gåmodus. Berøring trenger ikke pointer lock; desktop
// pauser når musa slippes. Et uttrykkelig Resume tillater også fallback med dra-mus.
import { isTyping } from '../ui/dom.js';
import { canDiveAt } from '../core/dive.js';
import { BOAT_ESCAPE } from './boat-escape.js';

export class WalkSession {
  constructor(walk) {
    this.walk = walk;
    this.paused = false;
    this.modalActive = false;
    this.focused = true;
    this.touch = !globalThis.window?.liminalDesktop && (globalThis.matchMedia?.('(pointer: coarse)').matches ?? false);
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyK' && walk.active && !this.paused && !e.repeat) {
        e.preventDefault();
        walk.limen?.keeper?.setTest();
        return;
      }
      if (!walk.active || this.paused || this.modalActive || e.repeat || e.ctrlKey || e.metaKey || isTyping(e)) return;
      if (e.code === 'KeyE') walk.useDoor();
      else if (e.code === 'KeyC') this.crawl();
      else if (e.code === 'KeyF') this.flash();
      else if (e.code === 'KeyK') walk.limen?.keeper?.use();
      else if (e.code === 'KeyR') { if (!walk.play?.putter?.resetNearBall()) this.chalk(true); }
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'KeyR') this.chalk(false); });
    document.addEventListener('pointerlockchange', () => this.syncLock());
    window.addEventListener('blur', () => {
      this.focused = false;
      if (walk.active) this.setPaused(true);
    });
    window.addEventListener('focus', () => { this.focused = true; });
    document.addEventListener('visibilitychange', () => document.hidden && walk.active && this.setPaused(true));
  }

  /** C (eller knappen på mobil): ned på alle fire, eller opp igjen. */
  crawl() {
    const w = this.walk;
    if (!w.active || this.paused || w.climb?.active || w.rider.active || w.sea?.active || w.plane?.active) return;
    if (w.walker.diving || canDiveAt(w.level, w.walker.x, w.walker.z, w.walker.floorY)) return; // C dykker i dypt vann
    w.walker.toggleCrawl();
  }

  /** R holdt nede: krittet tegner der man ser (view3d/chalk-marks.js); sluppet, eller pause: ferdig. */
  chalk(on) {
    const w = this.walk;
    const ok = on && w.active && !this.paused && !w.climb?.active && !w.rider.active && !w.sea?.active && !w.plane?.active && w.chalk.begin(); // begin: false uten kritt
    if (!ok) w.chalk.end();
    w.hud.setChalk?.(ok);
  }

  /** F (eller knappen på mobil): lommelykten. */
  flash() {
    const w = this.walk;
    if (w.active && !this.paused) w.flashlight.toggle(w.sound ? w.audio : null);
  }

  syncLock() {
    const w = this.walk;
    w.input.locked = document.pointerLockElement === w.canvas;
    if (!w.input.locked) this.lostAt = performance.now();
    // Esc slapp roret på lekebåten (view3d/boat-escape.js): da er det ikke en pause – et klikk gir musa tilbake.
    if (!w.input.locked && performance.now() - (this.escapeGrace ?? -Infinity) < BOAT_ESCAPE.GRACE && !document.hidden && this.focused) {
      this.escapeGrace = -Infinity;
      return this.setPaused(false);
    }
    // Mens man sitter ved LIMEN-brettet eller leser en plakat/terminal/radio/korktavle, skal ikke manglende pointer lock åpne pausemenyen.
    if ((w.limen?.active || this.modalActive) && !document.hidden && this.focused) return;
    this.setPaused(w.active && (document.hidden || !this.focused || (!w.input.locked && !this.touch)));
  }

  /** Åpner en in-world modal (plakat, blåkopi, terminal, radio, fremviser, korktavle) uten å trigge pausemenyen. */
  beginModal() {
    const w = this.walk;
    this.modalActive = true;
    w.input.reset();
    w.input.enabled = false;
    w.walker.vx = w.walker.vz = 0;
    w.hud.setPrompt(null);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Lukker en in-world modal og gir gåkontrollen + muselåsen rett tilbake. */
  endModal() {
    const w = this.walk;
    this.modalActive = false;
    if (!w.active) return;
    w.input.reset();
    w.input.enabled = !this.paused;
    if (!this.paused) w.lock();
  }

  resume() {
    this.focused = true; // uttrykkelig brukerhandling, også ved dra-mus-fallback
    this.setPaused(false);
  }

  setPaused(on) {
    const w = this.walk;
    if (!w.active) this.modalActive = false;
    const changed = this.paused !== on || w.input.enabled !== (w.active && !on);
    this.paused = on;
    if (on) this.chalk(false); // pause midt i et strøk: krittet løftes
    w.input.enabled = w.active && !on;
    if (changed) {
      w.input.reset();
      if (on || !w.active) {
        w.walker.vx = w.walker.vz = 0;
        w.audio.stop();
      } else if (w.sound) w.audio.start(w.theme);
    }
    w.hud.setLocked(w.input.locked, w.active, on);
  }
}

/** Venter bare mens gåmodus kjører. Utgang eller en ny økt avbryter gamle overganger. */
export async function waitWhileWalking(viewer, ms, current) {
  while (ms > 0) {
    if (viewer.mode !== 'walk' || !current()) return false;
    const start = performance.now();
    const paused = viewer.walk.paused;
    await new Promise((resolve) => setTimeout(resolve, Math.min(ms, 50)));
    if (!paused && !viewer.walk.paused) ms -= performance.now() - start;
  }
  return viewer.mode === 'walk' && current();
}
