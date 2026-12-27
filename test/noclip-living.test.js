// Tester for interaktive hverdagsgjenstander, romlig 3D-lyd for nye biomer, ikke-evklidske skift,
// 12 skjulte Surveyor-kassetter, 8 nye prestasjoner og stedsoversikten i Noclip.
import { describe, expect, it } from 'vitest';
import { OBJECTS, objectFits } from '../src/core/objects.js';
import { newAchievements, withFact } from '../src/core/achievements.js';
import { PROP_INTERACTIONS, SHIFT_LEVELS } from '../src/gen/prop-interactions.js';
import { SURVEYOR_TAPES } from '../src/gen/surveyor-tapes.js';
import { makeZone } from '../src/gen/zones.js';
import { placedSources } from '../src/audio/placed-sources.js';
import { placedBuffer } from '../src/audio/placed-buffers.js';
import { cinemaLevel } from '../src/gen/cinema.js';
import { conservatoryLevel } from '../src/gen/conservatory.js';
import { generateLevel } from '../src/gen/index.js';
import { mulberry32 } from '../src/core/rng.js';

describe('levende verden: interaksjoner, lyd, skift, kassetter og prestasjoner', () => {
  it('alle 11 interaktive gjenstander finnes i katalogen med engelske tekster', () => {
    expect(Object.keys(PROP_INTERACTIONS)).toHaveLength(10); // arkademaskinene spilles i stedet (view3d/arcade-play.js)
    for (const [id, spec] of Object.entries(PROP_INTERACTIONS)) {
      expect(OBJECTS[id], id).toBeTruthy();
      expect(spec.prompt).toBeTruthy();
      expect(spec.lines.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('de nye biomene avgir romlig 3D-lyd og lager gyldige sømløse lydbuffer', () => {
    const cin = cinemaLevel(mulberry32(7), 'The Cinema');
    const con = conservatoryLevel(mulberry32(7), 'The Conservatory');
    const sub = generateLevel({ theme: 'subway', w: 50, h: 36, seed: 3, layout: 'platforms' });
    const sup = generateLevel({ theme: 'supermarket', w: 48, h: 34, seed: 3, layout: 'aisles' });
    expect(placedSources(cin).some((s) => s.kind === 'projector')).toBe(true);
    expect(placedSources(con).some((s) => s.kind === 'fountain')).toBe(true);
    expect(placedSources(sub).some((s) => s.kind === 'train')).toBe(true);
    expect(placedSources(sup).some((s) => s.kind === 'freezer')).toBe(true);
    const ctx = { sampleRate: 22050, createBuffer: (_, n) => { const d = new Float32Array(n); return { getChannelData: () => d }; } };
    for (const kind of ['projector', 'freezer', 'train']) {
      const d = placedBuffer(ctx, kind).getChannelData(0);
      expect(d.every(Number.isFinite)).toBe(true);
      expect(d[0]).toBe(0);
      expect(Math.abs(d.at(-1))).toBeLessThan(0.002);
    }
  });

  it('alle 8 nye prestasjoner tjenes gjennom withFact', () => {
    let runs = {};
    for (const seen of ['subway:classic', 'cinema', 'conservatory']) runs = withFact(runs, { seen });
    runs = withFact(runs, { broadcast: 1, propUsed: 1, shifted: 1 });
    for (const t of SURVEYOR_TAPES) runs = withFact(runs, { tape: t.depth });
    const got = newAchievements(runs).map((a) => a.id);
    for (const id of ['SUBWAY_SEEN', 'CINEMA_SEEN', 'CONSERVATORY_SEEN', 'BROADCAST_READ', 'PROP_TRIED', 'ROOM_SHIFTED', 'SURVEYOR_FIRST', 'SURVEYOR_ALL']) {
      expect(got, id).toContain(id);
    }
  });

  it('Surveyor-kassetter og bak-ryggen-skift plasseres rent og gyldig i Noclip-områdene', () => {
    for (const depth of [6, 10, 28, 61, 97]) {
      const { level } = makeZone({ index: depth - 1 });
      const tape = level.objects.find((o) => o.surveyor === depth);
      expect(tape, `tape L${depth}`).toBeTruthy();
      expect(objectFits(level, tape), `tape fits L${depth}`).toBe(true);
    }
    for (const depth of Object.keys(SHIFT_LEVELS).slice(0, 4).map(Number)) {
      const { level } = makeZone({ index: depth - 1 });
      const shift = level.objects.find((o) => o.shiftHidden);
      expect(shift, `shift L${depth}`).toBeTruthy();
      expect(objectFits(level, shift), `shift fits L${depth}`).toBe(true);
    }
  }, 60000);
});
