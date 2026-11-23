import { describe, expect, it } from 'vitest';
import { EERIE_SOUNDS, eerieBuffer } from '../src/audio/eerie.js';
import { THEMES } from '../src/core/themes.js';
import { ROOM_SOUNDS } from '../src/audio/eerie-rooms.js';
import { PLACE_SOUNDS } from '../src/audio/eerie-places.js';

// Minimal AudioContext: bare det lydbyggerne bruker.
const ctx = {
  sampleRate: 8000,
  createBuffer(channels, length) {
    const data = new Float32Array(length);
    return { length, getChannelData: () => data };
  },
};

describe('skumle lyder', () => {
  it('alle lydene lages, er hørbare og holder seg innenfor ±1', () => {
    for (const name of EERIE_SOUNDS) {
      const d = eerieBuffer(ctx, name).getChannelData(0);
      let peak = 0;
      for (const v of d) {
        expect(Number.isFinite(v)).toBe(true);
        peak = Math.max(peak, Math.abs(v));
      }
      expect(peak, name).toBeGreaterThan(0.1);
      expect(peak, name).toBeLessThanOrEqual(1);
    }
  });

  it('hvert tema har sine egne lyder, og alle finnes', () => {
    for (const theme of Object.values(THEMES)) {
      expect(theme.sound.eerie.length, theme.id).toBeGreaterThan(2);
      for (const name of theme.sound.eerie) expect(EERIE_SOUNDS).toContain(name);
    }
  });

  it('de tjue nye lydene fra bygningene og stedene er spredt jevnt: tre i hvert tema, hver i minst ett og høyst like mange som de rekker', () => {
    const fresh = [...Object.keys(ROOM_SOUNDS), ...Object.keys(PLACE_SOUNDS)];
    expect(new Set(fresh).size).toBe(20);
    // Pool Day er unntaket: et rolig sted med egne lydkilder (gen/pool-day.js soundSpots), så temaet har bare drypp og gurgling.
    const themes = Object.values(THEMES).filter((t) => t.id !== 'poolday');
    const uses = Object.fromEntries(fresh.map((n) => [n, 0]));
    for (const theme of themes) {
      const mine = new Set(theme.sound.eerie.filter((n) => fresh.includes(n)));
      expect(mine.size, theme.id).toBe(3);
      for (const n of mine) uses[n]++;
    }
    // Med flere temaer enn lydene rekker til tre ganger hver (de sjeldne nivåene), deler noen lyder på ett tema til.
    const most = Math.ceil((3 * themes.length) / fresh.length);
    for (const [n, k] of Object.entries(uses)) {
      expect(k, n).toBeGreaterThanOrEqual(1);
      expect(k, n).toBeLessThanOrEqual(most);
    }
  });

  it('de nye lydene er korte, som de andre', () => {
    for (const name of [...Object.keys(ROOM_SOUNDS), ...Object.keys(PLACE_SOUNDS)]) {
      const a = eerieBuffer(ctx, name);
      expect(a.length / ctx.sampleRate, name).toBeLessThan(5);
      expect(a.length / ctx.sampleRate, name).toBeGreaterThan(0.3);
    }
  });
});
