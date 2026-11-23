// Bølgene i Pool Day slår ikke hardt (audio/synth.js lapBuffer): et mykt sus som vokser og legger seg, uten anslag, og mørkt.
import { describe, expect, it } from 'vitest';
import { lapBuffer } from '../src/audio/synth.js';

function context(sampleRate) {
  return { sampleRate, createBuffer: (channels, length) => {
    const d = new Float32Array(length);
    return { length, duration: length / sampleRate, getChannelData: () => d };
  } };
}

const rms = (d, a, b) => Math.sqrt(d.slice(a, b).reduce((s, v) => s + v * v, 0) / Math.max(1, b - a));

describe('bølgen mot kanten', () => {
  for (const rate of [22050, 48000]) {
    it(`har ingen anslag, topp etter ca. et halvt sekund, og ender i stillhet (${rate} Hz)`, () => {
      const d = lapBuffer(context(rate)).getChannelData(0);
      const at = (s) => Math.floor(s * rate);
      const win = at(0.05);
      const levels = Array.from({ length: Math.floor(d.length / win) }, (_, k) => rms(d, k * win, (k + 1) * win));
      const top = levels.indexOf(Math.max(...levels));
      expect(top * 0.05).toBeGreaterThan(0.3); // ikke noe smell i starten
      expect(top * 0.05).toBeLessThan(0.9);
      expect(levels[0]).toBeLessThan(levels[top] * 0.15);
      expect(Math.abs(d[d.length - 1])).toBeLessThan(1e-3); // ingen klikk i enden
      // Mørkt: lite energi i det som skifter fort fra prøve til prøve (diskant).
      const part = d.slice(at(0.3), at(0.8));
      const diff = part.map((v, i) => (i ? v - part[i - 1] : 0));
      expect(rms(diff, 0, diff.length)).toBeLessThan(rms(d, at(0.3), at(0.8)) * 0.25);
    });
  }
});
