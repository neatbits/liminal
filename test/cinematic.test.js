import { describe, it, expect } from 'vitest';
import { CinematicCamera } from '../src/view3d/cinematic.js';

function fakeWalk() {
  return {
    walker: { bobScale: 1 },
    drift: { on: false },
    hud: { messages: [], flash(msg) { this.messages.push(msg); } },
  };
}

describe('CinematicCamera (F7)', () => {
  it('passes raw input through untouched when disabled', () => {
    const c = new CinematicCamera(fakeWalk());
    const raw = { forward: 1, strafe: 0, running: false, consumeLook: () => [20, 0] };
    expect(c.input(0.016, raw)).toBe(raw);
  });

  it('smoothly damps mouse look while preserving total look distance', () => {
    const w = fakeWalk();
    const c = new CinematicCamera(w);
    c.set(true);
    expect(w.walker.bobScale).toBe(0);

    let pending = [100, -40];
    let sumX = 0;
    let sumY = 0;
    const first = c.input(0.016, { forward: 0, strafe: 0, running: false, consumeLook: () => { const p = pending; pending = [0, 0]; return p; } });
    const [fx, fy] = first.consumeLook();
    expect(fx).toBeGreaterThan(0);
    expect(fx).toBeLessThan(10); // damped, never snaps full 55 px in one frame
    sumX += fx;
    sumY += fy;

    for (let i = 0; i < 200; i++) {
      const out = c.input(0.016, { forward: 0, strafe: 0, running: false, consumeLook: () => [0, 0] });
      const [lx, ly] = out.consumeLook();
      sumX += lx;
      sumY += ly;
    }
    expect(sumX).toBeCloseTo(55, 1); // 100 * LOOK_SCALE (0.55)
    expect(sumY).toBeCloseTo(-22, 1); // -40 * LOOK_SCALE (0.55)
  });

  it('ramps movement gently, clamps speed nudges, and restores bobScale on off', () => {
    const w = fakeWalk();
    const c = new CinematicCamera(w);
    c.set(true);
    const a = c.input(0.016, { forward: 1, strafe: 0, running: false, consumeLook: () => [0, 0] });
    expect(a.forward).toBeGreaterThan(0);
    expect(a.forward).toBeLessThan(0.1); // soft start

    for (let i = 0; i < 10; i++) c.nudgeSpeed(0.2);
    expect(c.speed).toBe(1.5);
    for (let i = 0; i < 20; i++) c.nudgeSpeed(-0.2);
    expect(c.speed).toBe(0.3);

    c.set(false);
    expect(w.walker.bobScale).toBe(1);
  });
});
