// Håndkontroll-løkke (Xbox, PlayStation, Steam Deck): leser navigator.getGamepads() hver ramme via
// den rene tilstandsmaskinen i core/gamepad.js og styrer både menyer/modaler, pause og gåmodus
// (inkludert Noclip-kartet, kritt/dugg, lekebåt og Night Shift).
import { PAD, GamepadState } from '../core/gamepad.js';

const FOCUSABLE = 'button, input, select, textarea, a[href], [tabindex]';
const DISMISS_BTNS = [PAD.A, PAD.B, PAD.X, PAD.Y, PAD.START];

function visibleFocusables(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
}

function moveFocus(root, delta) {
  const items = visibleFocusables(root);
  if (!items.length) return;
  const at = items.indexOf(document.activeElement);
  const next = at < 0 ? (delta > 0 ? 0 : items.length - 1) : (at + delta + items.length) % items.length;
  items[next].focus();
  items[next].scrollIntoView?.({ block: 'nearest' });
}

function stepControl(el, delta) {
  if (!el) return false;
  if (el.tagName === 'INPUT' && el.type === 'range') {
    const step = Number(el.step) || 0.05;
    const min = el.min === '' ? -Infinity : Number(el.min);
    const max = el.max === '' ? Infinity : Number(el.max);
    const next = Math.max(min, Math.min(max, Number(el.value) + delta * step));
    el.value = String(Number(next.toFixed(6)));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
  if (el.tagName === 'SELECT' && el.options.length) {
    const next = (el.selectedIndex + delta + el.options.length) % el.options.length;
    el.selectedIndex = next;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}

function dispatchKey(target, code, key) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true }));
}

function handleModal(pad, modal) {
  if (modal.classList.contains('warning-screen')) {
    if (DISMISS_BTNS.some((b) => pad.justPressed(b))) dispatchKey(document, 'Enter', 'Enter');
    return;
  }
  const active = modal.contains(document.activeElement) ? document.activeElement : null;
  if (pad.navDir === 'down') moveFocus(modal, 1);
  else if (pad.navDir === 'up') moveFocus(modal, -1);
  else if (pad.navDir === 'right') { if (!stepControl(active, 1)) moveFocus(modal, 1); }
  else if (pad.navDir === 'left') { if (!stepControl(active, -1)) moveFocus(modal, -1); }
  if (pad.justPressed(PAD.A)) {
    if (active?.tagName === 'SELECT') stepControl(active, 1);
    else if (active && active !== modal && typeof active.click === 'function') active.click();
    else modal.querySelector('.btn-accent')?.click();
  }
  if (pad.justPressed(PAD.B)) dispatchKey(document, 'Escape', 'Escape');
}

function handlePause(pad, viewer) {
  const bar = viewer.hud?.walkbar;
  if (pad.justPressed(PAD.START) || pad.justPressed(PAD.B)) {
    viewer.walk.lock();
    return;
  }
  if (!bar) return;
  if (pad.navDir === 'down' || pad.navDir === 'right') moveFocus(bar, 1);
  else if (pad.navDir === 'up' || pad.navDir === 'left') moveFocus(bar, -1);
  if (pad.justPressed(PAD.A)) {
    const active = bar.contains(document.activeElement) ? document.activeElement : bar.querySelector('.hud-resume');
    active?.click();
  }
}

function handleWalk(pad, viewer) {
  const walk = viewer.walk;
  if (pad.justPressed(PAD.START)) {
    walk.input.setGamepad();
    if (walk.locked) document.exitPointerLock();
    walk.session.setPaused(true);
    viewer.hud?.walkbar?.querySelector('.hud-resume')?.focus();
    return;
  }
  const shift = Boolean(viewer.explorer?.shift?.active);
  const boat = Boolean(walk.boat?.active || viewer.explorer?.poolday?.boat?.active);
  walk.input.setGamepad({
    x: pad.move[0],
    y: pad.move[1],
    lookX: pad.look[0],
    lookY: pad.look[1],
    run: pad.running,
    jump: !shift && pad.held(PAD.A),
  });
  if (shift) {
    if (pad.justPressed(PAD.A)) dispatchKey(window, 'Space', ' ');
    if (pad.justPressed(PAD.X)) dispatchKey(window, 'KeyL', 'l');
    if (pad.justPressed(PAD.LB) || pad.justPressed(PAD.LEFT)) dispatchKey(window, 'ArrowLeft', 'ArrowLeft');
    if (pad.justPressed(PAD.RB) || pad.justPressed(PAD.RIGHT)) dispatchKey(window, 'ArrowRight', 'ArrowRight');
    return;
  }
  if (walk.arcade?.active) { // spakene og A går til spillet; B og X går fra maskinen
    if (pad.justPressed(PAD.B)) dispatchKey(window, 'Escape', 'Escape');
    else if (pad.justPressed(PAD.X)) walk.useDoor();
    return;
  }
  if (boat && pad.justPressed(PAD.B)) {
    dispatchKey(window, 'Escape', 'Escape');
    return;
  }
  if (pad.justPressed(PAD.X)) walk.useDoor();
  if (pad.justPressed(PAD.B)) walk.session.crawl();
  if (pad.justPressed(PAD.Y)) walk.session.flash();
  if (pad.justPressed(PAD.RT)) walk.session.chalk(true);
  if (pad.justReleased(PAD.RT)) walk.session.chalk(false);
  if (pad.justPressed(PAD.BACK)) {
    if (!viewer.explorer?.noclip?.map?.toggle()) viewer.photo();
  }
  if (pad.justPressed(PAD.RB)) viewer.photo();
  if (pad.justPressed(PAD.LB)) {
    if (!viewer.explorer?.noclip?.map?.toggle()) walk.drift.toggle();
  }
}

/** Starter kontrollerløkken for hele appen. Returnerer { state, stop }. */
export function startGamepad(getViewer) {
  const state = new GamepadState();
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return { state, stop() {} };
  }
  let raf = 0;
  let last = performance.now();
  let wasConnected = false;

  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    let raw;
    try {
      raw = navigator.getGamepads();
    } catch {
      return;
    }
    state.step(raw, dt);
    const viewer = getViewer?.();
    if (!state.connected) {
      if (wasConnected) {
        wasConnected = false;
        viewer?.walk?.input?.setGamepad();
      }
      return;
    }
    wasConnected = true;
    const modal = document.querySelector('.modal');
    if (modal) {
      viewer?.walk?.input?.setGamepad();
      handleModal(state, modal);
    } else if (viewer?.mode === 'walk' && viewer.walk.paused) {
      viewer.walk.input.setGamepad();
      handlePause(state, viewer);
    } else if (viewer?.mode === 'walk') {
      handleWalk(state, viewer);
    } else {
      viewer?.walk?.input?.setGamepad();
    }
  };

  raf = requestAnimationFrame(tick);
  return { state, stop: () => cancelAnimationFrame(raf) };
}
