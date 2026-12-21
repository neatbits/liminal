import { describe, expect, it } from 'vitest';
import { airParticleSpec, sampleAirCells } from '../src/world/air-particles.js';
import { ELLIS_TRACES } from '../src/gen/ellis-traces.js';
import { WAYFINDING_THEMES } from '../src/gen/noclip-wayfinding.js';
import { SEAM_KINDS, seamSpec } from '../src/gen/seam-kinds.js';
import { EVENTS, EVENT_PLAN } from '../src/gen/noclip-events.js';
import { LOCK_LEVELS } from '../src/gen/noclip-things.js';
import { DOOR, doorInfo, closedLeafBox } from '../src/core/doors.js';
import { makeZone } from '../src/gen/zones.js';
import { getTheme } from '../src/core/themes.js';
import { boardFromKey } from '../src/world/chalk-marks.js';
import { objectFits } from '../src/core/objects.js';

describe('Noclip-løft: luftpartikler, Ellis-spor, skilting, skjøter og mikrohendelser', () => {
  it('velger riktige luftpartikler per biom og hopper over utendørsrom', () => {
    expect(airParticleSpec({ theme: 'pool' }, getTheme('pool'))?.kind).toBe('mist');
    expect(airParticleSpec({ theme: 'subway', floodWater: 0.14 }, getTheme('subway'))?.kind).toBe('mist');
    expect(airParticleSpec({ theme: 'conservatory' }, getTheme('conservatory'))?.kind).toBe('pollen');
    expect(airParticleSpec({ theme: 'cinema' }, getTheme('cinema'))?.kind).toBe('projector');
    expect(airParticleSpec({ theme: 'subway' }, getTheme('subway'))?.kind).toBe('grit');
    expect(airParticleSpec({ theme: 'level0' }, getTheme('level0'))?.kind).toBe('dust');
    expect(airParticleSpec({ theme: 'meadow' }, getTheme('meadow'))).toBeNull();
  });

  it('plasserer Ellis-hvilehjørner, gyldige krittvegger og EXIT-skilting i Noclip-områdene', () => {
    const sampleDepths = [6, 14, 31, 57];
    for (const depth of sampleDepths) {
      expect(ELLIS_TRACES[depth]).toBeTruthy();
      const { level } = makeZone({ index: depth - 1 });
      const pts = sampleAirCells(level, 80);
      expect(pts.length, `partikler nivå ${depth}`).toBeGreaterThanOrEqual(24);
      expect(level.ellisMark, `Ellis-kritt nivå ${depth}`).toBeTruthy();
      expect(boardFromKey(level, level.ellisMark.key), `gyldig krittvegg nivå ${depth}`).toBeTruthy();
      const camp = level.objects.filter((o) => o.ellisCamp);
      expect(camp.length, `hvilehjørne nivå ${depth}`).toBeGreaterThanOrEqual(1);
      for (const o of camp) expect(objectFits(level, o), `passer nivå ${depth}`).toBe(true);
      // Ikke på håndbygde nivåer, bynivåer og mezzaninen (gen/noclip-wayfinding.js): der er skiltene tatt bort.
      if (WAYFINDING_THEMES.has(level.theme) && !level.scene && !level.flight && !level.mezzanine) {
        const signs = level.objects.filter((o) => o.wayfinding);
        expect(signs.length, `EXIT-skilt nivå ${depth}`).toBeGreaterThanOrEqual(1);
        for (const s of signs) expect(objectFits(level, s), `skilt passer nivå ${depth}`).toBe(true);
      }
    }
  }, 60000);

  it('har de nye overgangsskjøtene (inkl. de 20 nye typene) og mikrohendelsene (shadowSteps, pipeKnock)', () => {
    const built = Array.from({ length: 100 }, (_, i) => seamSpec(i + 1, 100).kind);
    const expectedSeams = [
      'shutter', 'flooded', 'service', 'chicane', 'airlock', 'canal', 'colonnade', 'funnel', 'vault',
      'neon', 'velvet', 'cathedral', 'blacklight', 'amber', 'strobe', 'tiled', 'garden', 'court', 'cafe', 'tech', 'sluice', 'duct', 'alcove',
    ];
    for (const kind of expectedSeams) {
      expect(SEAM_KINDS[kind]).toBeTruthy();
      expect(built, kind).toContain(kind);
    }
    const plan = Object.values(EVENT_PLAN);
    for (const kind of ['shadowSteps', 'pipeKnock']) {
      expect(EVENTS[kind]).toBeTruthy();
      expect(plan.filter((e) => e.kind === kind).length, kind).toBeGreaterThanOrEqual(6);
    }
  });

  it('alle låste dører i Noclip (LOCK_LEVELS, inkl. nivå 43) er alltid helt lukket med kollisjon', () => {
    for (const depth of LOCK_LEVELS) {
      const { level } = makeZone({ index: depth - 1 });
      for (const i of level.locks ?? []) {
        const info = doorInfo(level, i % level.w, Math.floor(i / level.w));
        expect(info?.state, `låst dør på nivå ${depth}`).toBe(DOOR.CLOSED);
        expect(closedLeafBox(info), `kollisjon på nivå ${depth}`).toBeTruthy();
      }
    }
  }, 60000);
});
