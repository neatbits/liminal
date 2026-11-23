// Esc fra båten (view3d/boat-escape.js): roret slippes uten at gåmodusen mister Esc-låsen i fullskjerm, ellers går neste Esc ut av
// fullskjermen (og man havner i editoren) i stedet for å pause.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { holdEscape, letGoEscape, BOAT_ESCAPE } from '../src/view3d/boat-escape.js';

function stub(fullscreen) {
  const keyboard = { lock: vi.fn(() => Promise.resolve()), unlock: vi.fn() };
  vi.stubGlobal('navigator', { keyboard });
  vi.stubGlobal('document', { fullscreenElement: fullscreen ? {} : null });
  return keyboard;
}

afterEach(() => vi.unstubAllGlobals());

describe('Esc fra båten', () => {
  it('slipper aldri Esc-låsen i fullskjerm: neste Esc pauser, og går ikke ut av fullskjermen', () => {
    const keyboard = stub(true);
    holdEscape();
    letGoEscape({ paused: false }, true);
    letGoEscape(null, false);
    expect(keyboard.unlock).not.toHaveBeenCalled();
    expect(keyboard.lock).toHaveBeenLastCalledWith(['Escape']);
  });

  it('utenfor fullskjerm: ingen lås, men tapet av musa like etter Esc pauser ikke', () => {
    const keyboard = stub(false);
    const session = { paused: false, resume: vi.fn() };
    letGoEscape(session, true);
    expect(keyboard.lock).not.toHaveBeenCalled();
    expect(performance.now() - session.escapeGrace).toBeLessThan(BOAT_ESCAPE.GRACE);
    const paused = { paused: true, lostAt: performance.now(), resume: vi.fn() };
    letGoEscape(paused, true);
    expect(paused.resume).toHaveBeenCalled(); // pausen kom før Esc nådde oss
  });
});
