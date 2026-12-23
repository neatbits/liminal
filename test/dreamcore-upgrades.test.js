import { describe, it, expect } from 'vitest';
import { HUM_BASE_HZ, SCALE, FAMILIES, midiToHz, familyForTheme, planBar } from '../src/core/harmonic-music.js';
import { rearCutoff, TakeBank } from '../src/audio/spatial.js';
import { LOOK_PARAMS, neutralDeltas, isNeutral, sanitizeDeltas, changedDeltas, applyLookDeltas, lookPresetOf, lookPresetValues } from '../src/core/look-deltas.js';
import { LOBES, lobeEmit } from '../src/world/lamp-lobe.js';

describe('harmonic generative ambient music', () => {
  it('locks G2 (MIDI 43) exactly to the 100 Hz fluorescent hum', () => {
    expect(midiToHz(43)).toBeCloseTo(HUM_BASE_HZ, 9);
    expect(midiToHz(55)).toBeCloseTo(200, 9);
  });

  it('keeps every family chord and planned note inside the shared G-major scale', () => {
    const allowed = new Set(SCALE.map((m) => m % 12));
    for (const fam of Object.keys(FAMILIES)) {
      for (let bar = 0; bar < 4; bar++) {
        const plan = planBar(fam, bar);
        for (const ev of plan.events) expect(allowed.has(ev.midi % 12)).toBe(true);
      }
    }
  });

  it('is deterministic per (family, bar) so re-entering a zone continues seamlessly', () => {
    expect(planBar('pool', 7)).toEqual(planBar('pool', 7));
    expect(planBar('pool', 7)).not.toEqual(planBar('pool', 8));
  });

  it('maps themes cleanly to modal families', () => {
    expect(familyForTheme('pool')).toBe('pool');
    expect(familyForTheme('city')).toBe('city');
    expect(familyForTheme('mall')).toBe('mall');
    expect(familyForTheme('subway')).toBe('subway');
    expect(familyForTheme('meadow')).toBe('outdoor');
  });
});

describe('spatial audio helpers & TakeBank', () => {
  it('keeps sounds in front crisp and attenuates high frequencies behind the head', () => {
    // yaw = 0 faces -Z: (0, 0, -5) is straight ahead, (0, 0, +5) is directly behind.
    const front = rearCutoff(0, 0, -5, 0);
    const side = rearCutoff(5, 0, 0, 0);
    const back = rearCutoff(0, 0, 5, 0);
    expect(front).toBeGreaterThan(15000);
    expect(side).toBeGreaterThan(back);
    expect(side).toBeLessThan(front);
    expect(back).toBeLessThan(3200);
  });

  it('TakeBank builds up to max unique takes and never repeats the last two', () => {
    let made = 0;
    const bank = new TakeBank((i) => `take-${++made}-${i}`, 6);
    const seq = Array.from({ length: 24 }, () => bank.next());
    expect(made).toBe(6);
    for (let i = 2; i < seq.length; i++) {
      expect(seq[i]).not.toBe(seq[i - 1]);
      expect(seq[i]).not.toBe(seq[i - 2]);
    }
  });
});

describe('live Look Tuner deltas', () => {
  const baseLook = {
    exposure: 1.1,
    fog: 0.02,
    bloom: 0.4,
    vignette: 0.65,
    grain: 0.05,
    grade: { lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, contrast: 1 },
  };

  it('returns the original look untouched when neutral', () => {
    const d = neutralDeltas();
    expect(isNeutral(d)).toBe(true);
    expect(changedDeltas(d)).toEqual({});
    expect(applyLookDeltas(baseLook, d)).toBe(baseLook);
  });

  it('sanitizes out-of-range values and applies deltas without mutating base look', () => {
    const d = sanitizeDeltas({ exposure: 99, temp: 0.15, contrast: 0.2, sat: -5 });
    expect(d.exposure).toBe(LOOK_PARAMS.find((p) => p.id === 'exposure').max);
    expect(d.sat).toBe(0);
    const out = applyLookDeltas(baseLook, d);
    expect(out.exposure).toBeGreaterThan(baseLook.exposure);
    expect(out.grade.gain[0]).toBeGreaterThan(1);
    expect(out.grade.gain[2]).toBeLessThan(1);
    expect(out.grade.contrast).toBeCloseTo(1.2, 5);
    expect(baseLook.exposure).toBe(1.1);
  });

  it('matches presets cleanly and detects custom tweaks', () => {
    expect(lookPresetOf(null)).toBe('default');
    expect(lookPresetOf(lookPresetValues('warm'))).toBe('warm');
    expect(lookPresetOf(lookPresetValues('dreamy'))).toBe('dreamy');
    expect(lookPresetOf({ exposure: 1.55 })).toBe('custom');
  });
});

describe('underwater pool lamp lobe', () => {
  it('damps upward transmission through the water surface while keeping full downward light', () => {
    expect(lobeEmit(LOBES.pool, 1)).toBeCloseTo(1, 9);
    expect(lobeEmit(LOBES.pool, -0.5)).toBeLessThan(LOBES.pool.omni);
  });
});
