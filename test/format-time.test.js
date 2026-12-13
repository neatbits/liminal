// Tiden i resultatene (core/format-time.js).
import { describe, expect, it } from 'vitest';
import { formatTime } from '../src/core/format-time.js';

describe('formatTime', () => {
  it('minutter og sekunder, timer når det trengs, aldri negativt', () => {
    expect(formatTime(247.9)).toBe('4:07');
    expect(formatTime(3727)).toBe('1:02:07');
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(-5)).toBe('0:00');
  });
});
