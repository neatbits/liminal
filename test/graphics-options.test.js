import { describe, expect, it } from 'vitest';
import { graphicsOptions, ANTIALIAS, TEXTURE_FILTER, GRAIN, grainAmount, CROSSHAIR, GRAPHICS_PRESETS, PRESET_CHOICES, graphicsPreset, presetPatch } from '../src/core/graphics.js';
import { DEFAULT_SETTINGS } from '../src/core/storage.js';
import { createLevel, TILE } from '../src/core/level.js';
import { paintWindows, skyOf } from '../src/core/windows.js';
import { shaftQuads } from '../src/world/light-shafts.js';
import { WATER_QUALITY, waterQuality, waterPatch } from '../src/core/water.js';
import { exposureScaleForLuminance } from '../src/view3d/auto-exposure.js';

describe('filmkornet (core/graphics.js)', () => {
  it('har fire nivåer, standarden er Normal, og eldre av/på leses som Normal/Off', () => {
    expect(GRAIN.map(([v]) => v)).toEqual(['off', 'light', 'normal', 'strong']);
    expect(DEFAULT_SETTINGS.grain).toBe('normal');
    const amounts = GRAIN.map(([v]) => grainAmount(v));
    expect(amounts[0]).toBe(0);
    for (let k = 1; k < amounts.length; k++) expect(amounts[k]).toBeGreaterThan(amounts[k - 1]);
    expect(grainAmount(true)).toBe(grainAmount('normal'));
    expect(grainAmount(false)).toBe(0);
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, grain: 'strong' }).grain).toBe(grainAmount('strong'));
  });
});

describe('vannvalgene (core/water.js)', () => {
  it('hvert valg lagres som av/på-verdier og leses tilbake som det samme valget', () => {
    for (const [choice] of WATER_QUALITY) expect(waterQuality(waterPatch(choice))).toBe(choice);
    expect(waterPatch('realistic')).toEqual({ waterReflections: true, waterDetail: true, waterRealism: true });
  });

  it('eldre innstillinger uten waterRealism leses som før, og standarden er Normal', () => {
    expect(waterQuality({ waterReflections: true, waterDetail: true })).toBe('detailed');
    expect(waterQuality({ waterReflections: false, waterRealism: true })).toBe('simple');
    expect(waterQuality(DEFAULT_SETTINGS)).toBe('normal');
    for (const [, text] of WATER_QUALITY) expect(text).not.toMatch(/[æøå]/i);
  });
});

describe('grafikkvalgene (core/graphics.js)', () => {
  it('standardinnstillingene gir alt på, med MSAA og høy teksturskarphet', () => {
    expect(graphicsOptions(DEFAULT_SETTINGS)).toEqual({
      bloom: true, msaa: true, smaa: false, taa: false, anisotropy: 8, detail: true, ao: true,
      sunbeams: true, clouds: true, probes: false, lampHalos: true, autoExposure: true,
      grading: true, wear: true, shafts: true, lightmaps: false, realWater: false,
      grain: grainAmount('normal'), curve: 'neutral',
    });
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, lighting: 'detailed' }).lightmaps).toBe(true);
  });

  it('realistisk vann krever speiling og brytning (Simple slår det av)', () => {
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, ...waterPatch('realistic') }).realWater).toBe(true);
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, waterRealism: true, waterReflections: false }).realWater).toBe(false);
  });

  it('Auto følger Effects: Reduced er uten glød, kantutjevning og struktur', () => {
    const g = graphicsOptions({ ...DEFAULT_SETTINGS, effects: 'reduced' });
    expect(g).toMatchObject({ bloom: false, msaa: false, smaa: false, detail: false, ao: false });
    // Men et eget valg for kantutjevning gjelder også med Reduced.
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, effects: 'reduced', antialiasing: 'smaa' })).toMatchObject({ msaa: true, smaa: true });
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, antialiasing: 'off' })).toMatchObject({ msaa: false, smaa: false });
  });

  it('teksturskarpheten holdes innenfor det skjermkortet klarer', () => {
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, textureFilter: 16 }, 8).anisotropy).toBe(8);
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, textureFilter: 16 }, 16).anisotropy).toBe(16);
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, textureFilter: 'x' }, 16).anisotropy).toBe(8);
  });

  it('hver effekt kan slås av for seg, og gamle innstillinger uten valgene får dem på', () => {
    const off = graphicsOptions({
      ...DEFAULT_SETTINGS, lightShafts: false, lampHalos: false, surfaceDetail: false, ambientOcclusion: false,
      volumetricSun: false, volumetricClouds: false, zoneReflections: false, autoExposure: false, colorGrading: false, wear: false,
    });
    expect(off).toMatchObject({ shafts: false, lampHalos: false, detail: false, ao: false, sunbeams: false, clouds: false, probes: false, autoExposure: false, grading: false, wear: false, bloom: true });
    expect(graphicsOptions({ effects: 'full' })).toMatchObject({ shafts: true, lampHalos: true, detail: true, ao: true, sunbeams: true, clouds: true, probes: false, autoExposure: true, grading: true, wear: true, msaa: true });
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, zoneReflections: true })).toMatchObject({ probes: true });
    expect(graphicsOptions({ ...DEFAULT_SETTINGS, effects: 'reduced', zoneReflections: true })).toMatchObject({ probes: false, sunbeams: false, lampHalos: false });
  });

  it('auto-eksponering øker i mørke og demper i skarpt lys innenfor trygge grenser', () => {
    const dark = exposureScaleForLuminance(0.08);
    const mid = exposureScaleForLuminance(0.42);
    const bright = exposureScaleForLuminance(2.2);
    expect(dark).toBeGreaterThan(mid);
    expect(mid).toBeCloseTo(1, 3);
    expect(bright).toBeLessThan(mid);
    expect(dark).toBeLessThanOrEqual(1.36);
    expect(bright).toBeGreaterThanOrEqual(0.74);
  });

  it('menyvalgene har engelske tekster og standardverdiene finnes blant dem', () => {
    expect(ANTIALIAS.map(([v]) => v)).toContain(DEFAULT_SETTINGS.antialiasing);
    expect(TEXTURE_FILTER.map(([v]) => v)).toContain(DEFAULT_SETTINGS.textureFilter);
    expect(CROSSHAIR.map(([v]) => v)).toContain(DEFAULT_SETTINGS.crosshair);
    for (const [, text] of [...ANTIALIAS, ...TEXTURE_FILTER, ...CROSSHAIR, ...PRESET_CHOICES]) expect(text).not.toMatch(/[æøå]/i);
  });

  it('grafikk-forhåndsvalgene matcher standarden, runder fram og tilbake, og faller tilbake til custom ved endring', () => {
    expect(graphicsPreset(DEFAULT_SETTINGS)).toBe('balanced');
    for (const [id] of GRAPHICS_PRESETS) {
      const next = { ...DEFAULT_SETTINGS, ...presetPatch(id) };
      expect(graphicsPreset(next)).toBe(id);
    }
    expect(presetPatch('custom')).toEqual({});
    expect(graphicsPreset({ ...DEFAULT_SETTINGS, wear: false })).toBe('custom');
  });
});

describe('lysstrålene fra vinduene (world/light-shafts.js)', () => {
  function room(sky) {
    const level = createLevel({ theme: 'office', w: 12, h: 10, height: 2.7 });
    for (let z = 1; z < 9; z++) for (let x = 1; x < 11; x++) level.tiles[z * 12 + x] = TILE.FLOOR;
    paintWindows(level, [[4, 0], [5, 0], [7, 0]], true);
    return { ...level, sky };
  }

  it('går fra vindusåpningen ned til solflekken på gulvet, fire sider per vindu', () => {
    const level = room('day');
    const quads = shaftQuads(level);
    expect(skyOf(level).sun).toBeTruthy();
    expect(quads.length).toBeGreaterThan(0);
    expect(quads.length % 4).toBe(0);
    for (const q of quads) {
      expect(q.t).toEqual([0, 0, 1, 1]);
      const [glass, floor] = [q.pts[0], q.pts[3]];
      expect(glass[1]).toBeGreaterThan(0.5); // i åpningen
      expect(floor[1]).toBeLessThan(0.01); // på gulvet
      expect(glass[2]).toBeCloseTo(1, 5); // veggflaten mot rommet (vinduet i z = 0)
      expect(floor[2]).toBeGreaterThan(1); // inn i rommet
      for (const [x, , z] of q.pts) {
        expect(x).toBeGreaterThan(1);
        expect(x).toBeLessThan(11);
        expect(z).toBeLessThan(9);
      }
    }
  });

  it('ingen stråler om natta', () => {
    expect(shaftQuads(room('night'))).toEqual([]);
  });
});
