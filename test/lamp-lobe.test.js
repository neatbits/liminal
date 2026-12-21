// Formen på lyset fra armaturene (world/lamp-lobe.js, brukt i world/lighting.js): grafikkplanen, fase 2.
import { describe, it, expect } from 'vitest';
import { LOBES, lobeFor, lobeEmit } from '../src/world/lamp-lobe.js';
import { createLevel, setLight, TILE, LIGHT } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { collectLights, createLightField } from '../src/world/lighting.js';
import { getTheme } from '../src/core/themes.js';

describe('lamp lobes', () => {
  it('every lamp gives full light straight down, and the shapes rank from flat panel to bare tube', () => {
    for (const lobe of Object.values(LOBES)) expect(lobeEmit(lobe, 1)).toBeCloseTo(1, 9);
    const sideways = ['panel', 'disc', 'dome', 'tube'].map((k) => lobeEmit(LOBES[k], 0));
    expect(sideways).toEqual([...sideways].sort((a, b) => a - b));
    expect(lobeEmit(LOBES.panel, -0.5)).toBe(LOBES.panel.omni); // over lampen: bare det som går i alle retninger
    expect(lobeEmit(null, -1)).toBe(1);
  });

  it('the theme fixture picks the lobe, and fixture.lobe overrides it', () => {
    expect(lobeFor({ shape: 'panel' })).toBe(LOBES.panel);
    expect(lobeFor({ shape: 'panel', lobe: null })).toBeNull();
    expect(lobeFor(undefined)).toBeNull();
  });

  const office = () => {
    const level = createLevel({ w: 12, h: 12, height: 3, theme: 'office' });
    fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 10 }), TILE.FLOOR);
    setLight(level, 5, 5, LIGHT.ON);
    return level;
  };
  const omni = (level) => collectLights(level).map(({ lobe, ...l }) => l);

  it('a recessed panel lights the floor under it as before, but hardly the ceiling around it', () => {
    const level = office();
    const theme = getTheme(level.theme);
    expect(theme.fixture.shape).toBe('panel');
    expect(collectLights(level)[0].lobe).toBe(LOBES.panel);
    const shaped = createLightField(level, theme);
    const flat = createLightField(level, theme, omni(level));
    const under = (f) => f.sample(5.5, 0, 5.5, 0, 1, 0)[0];
    const ceiling = (f) => f.sample(6.5, 3, 5.5, 0, -1, 0)[0];
    expect(under(shaped)).toBeCloseTo(under(flat), 6);
    expect(ceiling(shaped)).toBeLessThan(ceiling(flat) * 0.6);
  });

  it('walls get the lamp at a slant, so they are darker toward the ceiling than at eye height under a panel', () => {
    const level = office();
    const field = createLightField(level, getTheme(level.theme));
    const wall = (y) => field.sample(10.99, y, 5.5, -1, 0, 0)[0];
    expect(wall(1.4)).toBeGreaterThan(wall(2.8));
  });
});
