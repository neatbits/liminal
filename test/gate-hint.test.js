// Hjelp når man står fast i Noclip (world/gate-hint.js): lyden fra tingen blir stille og trinnvis tydeligere jo lenger man leter.
import { describe, expect, it } from 'vitest';
import { gateHint, sayHint, GATE_HINT } from '../src/world/gate-hint.js';
import { GATE_VIEW } from '../src/view3d/noclip-gate.js';

describe('hjelp når man står fast', () => {
  it('er som før i starten: samme takt og styrke som sperren alltid har hatt', () => {
    const h = gateHint(0);
    expect(h.k).toBe(0);
    expect(h.every).toEqual(GATE_VIEW.EVERY);
    expect(h.gain).toBeCloseTo(0.32);
    expect(h.hear).toBe(1);
    expect(gateHint(GATE_HINT.CALM)).toEqual(h);
  });

  it('blir jevnt tydeligere: oftere, sterkere, hørbar lenger unna – og ikke mer etter FULL', () => {
    let last = gateHint(GATE_HINT.CALM);
    for (let t = GATE_HINT.CALM + 15; t <= GATE_HINT.FULL; t += 15) {
      const h = gateHint(t);
      expect(h.every[0]).toBeLessThan(last.every[0]);
      expect(h.gain).toBeGreaterThan(last.gain);
      expect(h.hear).toBeGreaterThan(last.hear);
      last = h;
    }
    expect(gateHint(GATE_HINT.FULL * 3)).toEqual(gateHint(GATE_HINT.FULL));
    expect(gateHint(GATE_HINT.FULL).every[0]).toBeGreaterThan(2); // aldri masete
  });

  it('hintet i teksten kommer én gang, når man krysser SAY', () => {
    const steps = [];
    for (let t = 0; t < 600; t += 1 / 30) if (sayHint(t, t + 1 / 30)) steps.push(t);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toBeCloseTo(GATE_HINT.SAY, 0);
    expect(GATE_HINT.SAY).toBeGreaterThan(GATE_HINT.CALM);
  });
});
