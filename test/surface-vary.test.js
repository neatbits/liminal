// Variasjonen i flatene (world/surface-vary.js): grafikkplanen, fase 3.
import { describe, it, expect } from 'vitest';
import { STOCHASTIC, isStochastic, isTextile, varyDefines, VARY_PARS, GRID, gridOf } from '../src/world/surface-vary.js';
import { RELIEF } from '../src/textures/relief.js';
import { SURFACE_FRAG } from '../src/world/surface-shader.js';

describe('surface variation', () => {
  it('breaks up repetition only in textures without tiles or pattern, also their variants', () => {
    expect(isStochastic('carpetDamp')).toBe(true);
    expect(isStochastic('plaster_warm')).toBe(true); // variantene (core/looks.js) har samme navn med endelse
    // Fuger, stagehull, teppefliser og ribber i et rutenett: forskyvningen ville kuttet dem.
    for (const tiled of ['poolTiles', 'ceilingTiles', 'wallpaperYellow', 'hotelCarpet', 'carpetClean', 'subwayTile', 'concreteWall', 'concretePink', 'concreteFloor', 'officeCarpet', 'sand', undefined]) {
      expect(isStochastic(tiled), tiled).toBe(false);
    }
    for (const key of STOCHASTIC) expect(RELIEF[key], key).toBeGreaterThan(0); // finnes, med høydekart som brytes opp likt
  });

  it('gives carpets a sheen, and sets the shader defines', () => {
    expect(isTextile('officeCarpet')).toBe(true);
    expect(isTextile('carpetDamp')).toBe(true);
    expect(isTextile('plaster')).toBe(false);
    expect(varyDefines('carpetDamp', {})).toEqual({ USE_HEX: '', USE_SHEEN: '' });
    expect(varyDefines('poolTiles', {})).toEqual({ GRID_CELLS: '8.0' });
    expect(varyDefines('wallpaperYellow', {})).toEqual({});
  });

  it('knows the grids for moiré damping, from the table or the theme gloss grid, never on broken-up textures', () => {
    expect(gridOf('ceilingTiles')).toBe(2);
    expect(gridOf('poolTilesBlue')).toBe(8); // variantene har samme navn med endelse
    expect(gridOf('subwayTile', 4)).toBe(4); // fra temaets gloss.grid
    expect(gridOf('wallpaperYellow')).toBe(0);
    expect(gridOf(undefined)).toBe(0);
    for (const key of Object.keys(GRID)) expect(isStochastic(key), key).toBe(false);
    expect(varyDefines('carpetDamp', {}, 4).GRID_CELLS).toBeUndefined();
    expect(VARY_PARS).toContain('vec4 gridTap');
    expect(SURFACE_FRAG).toContain('gridTap(map, vUv / uTexSize)');
  });

  it('the surface shader has the variation, and no sine hash in it', () => {
    expect(SURFACE_FRAG).toContain('macroTone(vPos, n)');
    expect(SURFACE_FRAG).toContain('hexTap(map, vUv / uTexSize)');
    expect(SURFACE_FRAG.indexOf('vec4 hexTap')).toBeLessThan(SURFACE_FRAG.indexOf('float reliefTap')); // definert før relieffet
    expect(VARY_PARS).not.toMatch(/fract\(sin/);
    expect(VARY_PARS).toContain('textureGrad'); // gradientene fra den uforskjøvne koordinaten: ingen mipmap-linjer i skjøtene
  });
});
