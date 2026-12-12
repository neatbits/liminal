import { describe, expect, it } from 'vitest';
import { PAD, GAMEPAD, stickCurve, readPad, GamepadState } from '../src/core/gamepad.js';

function pad({ axes = [0, 0, 0, 0], pressed = [], triggers = {} } = {}) {
  const buttons = Array.from({ length: 16 }, (_, i) => ({
    pressed: pressed.includes(i),
    value: triggers[i] ?? (pressed.includes(i) ? 1 : 0),
  }));
  return { connected: true, axes, buttons };
}

describe('håndkontroll (core/gamepad.js)', () => {
  it('filtrerer støy i dødsonen og gir myk kurve til fullt utslag', () => {
    expect(stickCurve(0.05, -0.05, 0.16)).toEqual([0, 0]);
    const [mid] = stickCurve(0.58, 0, 0.16, 1.6);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.5);
    const [fullX, fullY] = stickCurve(1, 0, 0.16, 1.6);
    expect(fullX).toBeCloseTo(1, 5);
    expect(fullY).toBeCloseTo(0, 5);
  });

  it('leser knapper, analoge utløsere og akser, og ignorerer frakoblede kontrollere', () => {
    expect(readPad(null)).toBeNull();
    expect(readPad({ connected: false, axes: [1, 0, 0, 0], buttons: [] })).toBeNull();
    const p = readPad(pad({ axes: [0, -1, 1, 0], pressed: [PAD.A, PAD.X], triggers: { [PAD.RT]: 0.8, [PAD.LT]: 0.1 } }));
    expect(p.moveY).toBeCloseTo(-1, 5);
    expect(p.lookX).toBeCloseTo(1, 5);
    expect(p.pressed.has(PAD.A)).toBe(true);
    expect(p.pressed.has(PAD.RT)).toBe(true);
    expect(p.pressed.has(PAD.LT)).toBe(false);
  });

  it('oppdager stigende og fallende flanker, L3-løpetoggle og LT-løping', () => {
    const state = new GamepadState();
    state.step([pad({ axes: [0, -1, 0.5, 0], pressed: [PAD.X, PAD.L3] })], 0.02);
    expect(state.connected).toBe(true);
    expect(state.move[1]).toBeCloseTo(1, 5);
    expect(state.look[0]).toBeGreaterThan(0);
    expect(state.justPressed(PAD.X)).toBe(true);
    expect(state.running).toBe(true);

    // Holdes inne neste ramme: ikke justPressed lenger.
    state.step([pad({ axes: [0, -1, 0, 0], pressed: [PAD.X] })], 0.02);
    expect(state.justPressed(PAD.X)).toBe(false);
    expect(state.held(PAD.X)).toBe(true);
    expect(state.running).toBe(true); // L3-toggle holder seg mens man går

    // Sluppet og stanset: justReleased + løpetoggle nullstilles.
    state.step([pad({ axes: [0, 0, 0, 0], pressed: [] })], 0.02);
    expect(state.justReleased(PAD.X)).toBe(true);
    expect(state.running).toBe(false);

    // LT holder løping så lenge den er trykket.
    state.step([pad({ triggers: { [PAD.LT]: 0.9 } })], 0.02);
    expect(state.running).toBe(true);
  });

  it('gir ren menynavigering med forsinkelse og jevn gjentakelse', () => {
    const state = new GamepadState();
    state.step([pad({ pressed: [PAD.DOWN] })], 0.02);
    expect(state.navDir).toBe('down');
    state.step([pad({ pressed: [PAD.DOWN] })], 0.05);
    expect(state.navDir).toBeNull(); // venter på REPEAT_DELAY
    let repeats = 0;
    for (let i = 0; i < 10; i++) {
      state.step([pad({ pressed: [PAD.DOWN] })], 0.04);
      if (state.navDir === 'down') repeats++;
    }
    expect(repeats).toBeGreaterThanOrEqual(1);
    state.step([pad({ pressed: [] })], 0.02);
    expect(state.navDir).toBeNull();
    // Stikke virker også i menyer.
    state.step([pad({ axes: [0, -0.9, 0, 0] })], 0.02);
    expect(state.navDir).toBe('up');
    expect(GAMEPAD.LOOK_SPEED).toBeGreaterThan(0);
  });
});
