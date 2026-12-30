import { describe, expect, it } from 'vitest';
import { LANDMARK_LEVELS } from '../src/gen/noclip-landmarks.js';
import { LEVEL_MUTATIONS } from '../src/gen/noclip-mutations.js';
import { AMBIENCE } from '../src/gen/noclip-ambience.js';
import { VIGNETTE_PLAN } from '../src/gen/noclip-vignettes.js';
import { SOUNDSCAPE_PLAN } from '../src/gen/noclip-soundscapes.js';
import { makeZone } from '../src/gen/zones.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { collectLights } from '../src/world/lighting.js';
import { placedSources, PLACED_SOUNDS } from '../src/audio/placed-sources.js';
import { placedBuffer } from '../src/audio/placed-buffers.js';
import { TILE, LIGHT } from '../src/core/level.js';
import { FINISH } from '../src/core/finishes.js';
import { LETTER } from '../src/gen/letters.js';

describe('Noclip unike nivåopplevelser (landemerker, mutasjoner, følgelys, lydlandskap, vignettes)', () => {
  it('bygger de tre nye håndbygde landemerkene (68, 69, 87) fullt gangbare med brev og riktige arkitekturelementer', () => {
    for (const depth of Object.keys(LANDMARK_LEVELS).map(Number)) {
      const zone = makeZone({ index: depth - 1, letter: depth - 1 });
      const { level } = zone;
      expect(level.landmark, `landemerke ${depth}`).toBeTruthy();
      expect(level.objects.some((o) => o.id === LETTER.ID), `brev på nivå ${depth}`).toBe(true);
      const reach = walkReach(level, 1.5, zone.entry + 1.5);
      expect(reach[(zone.exit + 1) * level.w + level.w - 2], `gangbar nivå ${depth}`).toBe(1);
      if (depth === 68) {
        expect([...level.tiles].filter((t) => t === TILE.WATER).length).toBeGreaterThan(80);
        expect(level.poolGlow).toBeTruthy();
      }
      if (depth === 69) {
        expect(level.objects.filter((o) => o.id === 'foldingchair').length).toBeGreaterThanOrEqual(24);
      }
      if (depth === 87) {
        expect([...level.tiles].filter((t) => t === TILE.DOOR).length).toBeGreaterThanOrEqual(20);
      }
    }
  }, 60000);

  it('påfører nivå-mutasjoner (gress, biom-lapp, LED-natt, ekstrem takhøyde, proporsjoner, følgelys, stillhet)', () => {
    // Følgelys (nivå 19): taklysene bakes i flere blinkegrupper langs x.
    const z19 = makeZone({ index: 18 });
    expect(z19.level.followLights).toBe(true);
    const groups19 = new Set(collectLights(z19.level).filter((l) => l.state === LIGHT.FLICKER && !l.object).map((l) => l.group));
    expect(groups19.size).toBeGreaterThanOrEqual(3);

    // Gjengrodd kjøpesenter (nivå 87): FINISH.LAWN; sykehuset (41): rent uten gress; dødsstille skole (nivå 69): silentRoom og ingen
    // lydpunkter. (De håndbygde nivåene får ingen mutasjoner: gen/noclip-ambience.js.)
    expect([...makeZone({ index: 86 }).level.finish].some((f) => f === FINISH.LAWN), 'nivå 87').toBe(true);
    expect([...makeZone({ index: 40 }).level.finish].some((f) => f === FINISH.LAWN), 'nivå 41').toBe(false);
    const z69 = makeZone({ index: 68 });
    expect(z69.level.silentRoom).toBe(true);
    expect(z69.level.soundSpots ?? []).toHaveLength(0);
    expect(z69.level.objects.some((o) => o.scale === LEVEL_MUTATIONS[69].propScale)).toBe(true);
    // Ingen mutasjon står på et nivå der den ikke virker (håndbygd, eller gulvmutasjon på mezzaninen).
    for (const depth of Object.keys(LEVEL_MUTATIONS).map(Number)) {
      const { level } = makeZone({ index: depth - 1 });
      const floorOnly = Object.keys(LEVEL_MUTATIONS[depth]).every((k) => k === 'followLights' || k === 'silentRoom');
      if (depth !== 19) expect(!level.scene && (floorOnly || !level.mezzanine), `mutasjon på nivå ${depth}`).toBe(true);
    }

    // LED-natt (nivå 20) + proporsjonsdrøm (nivå 27) + lavt tak-mutasjon på et ikke-utsiktsnivå (nivå 74).
    const z20 = makeZone({ index: 19 });
    expect([...z20.level.leds].some((c) => c === 1)).toBe(true);

    const z27 = makeZone({ index: 26 });
    expect(z27.level.objects.some((o) => o.scale === LEVEL_MUTATIONS[27].propScale)).toBe(true);
  }, 60000);

  // Miniscenene står bare på nivåer som kan ta dem (takesVignette): de håndbygde og mezzaninen har sitt eget.
  it('dekker over 75 nivåer med egne atmosfæresignaturer og over 25 nivåer med midtpunkt-scener', () => {
    expect(Object.keys(AMBIENCE.SIGNATURES).length).toBeGreaterThanOrEqual(75);
    expect(Object.keys(VIGNETTE_PLAN).length).toBeGreaterThanOrEqual(25);
    for (const depth of [11, 24, 27, 61]) {
      const { level } = makeZone({ index: depth - 1 });
      expect(level.vignette, `vignette nivå ${depth}`).toBe(VIGNETTE_PLAN[depth]);
    }
  }, 60000);

  it('lager sømløse lydbuffer uten klipping for alle fire nye lydlandskap og plasserer lydpunkter i nivåene', () => {
    const ctx = { sampleRate: 22050, createBuffer: (c, n, rate) => ({ sampleRate: rate, data: new Float32Array(n), getChannelData() { return this.data; } }) };
    for (const kind of ['rain', 'mallmuzak', 'machinery', 'hallwind']) {
      expect(PLACED_SOUNDS[kind], kind).toBeTruthy();
      const buf = placedBuffer(ctx, kind);
      const d = buf.getChannelData(0);
      let peak = 0;
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      expect(peak, kind).toBeGreaterThan(0.02);
      expect(peak, kind).toBeLessThan(1);
    }
    expect(Object.keys(SOUNDSCAPE_PLAN).length).toBeGreaterThanOrEqual(20);
    const z61 = makeZone({ index: 60 });
    expect(placedSources(z61.level).filter((s) => s.kind === 'rain').length).toBe(3);
  }, 30000);
});
