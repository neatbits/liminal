// Byen rundt et Noclip-område laget i bakgrunnen (world/city-remote.js) og vinduene i skyggeleggeren til byen.
import { describe, it, expect } from 'vitest';
import { cityArrays } from '../src/world/flight-city-geometry.js';
import { cityLayout } from '../src/world/flight-city.js';
import { cityRemote } from '../src/world/city-remote.js';
import { cityAroundSpec } from '../src/world/city-around.js';
import { generateLevel } from '../src/gen/index.js';
import { textureKeys } from '../src/world/texture-warm.js';
import { CITY_SURFACES } from '../src/world/basement-city-surfaces.js';

const calls = (src, name) => src.split(`${name}(`).length - 1;

describe('byen i bakgrunnen', () => {
  const level = generateLevel({ theme: 'office', w: 24, h: 20, seed: 1, vary: false });
  const spec = cityAroundSpec(level, [0], { origin: [40, 12], near: [], span: [0, 24], open: { west: [4, 7], east: null } });

  it('gir de samme verteksene når oppsettet er sendt til en tråd (structuredClone)', () => {
    if (!spec) throw new Error('kontoret skal ha byen rundt');
    const city = cityLayout(spec, [level.w, level.h]);
    const [here, there] = [cityArrays(city), cityArrays(structuredClone(cityLayout(structuredClone(spec), [level.w, level.h])))];
    expect(there).toEqual(here);
    const [x, y, z, r] = here.sphere, p = here.arrays.position;
    for (let i = 0; i < p.length; i += 3) if (Math.hypot(p[i] - x, p[i + 1] - y, p[i + 2] - z) > r + 0.01) throw new Error('utenfor kula');
    expect(Math.max(...[0, 1, 2].map(() => here.index.reduce((a, b) => Math.max(a, b), 0)))).toBeLessThan(p.length / 3);
  });

  it('uten bakgrunnstråder lages den her', async () => {
    expect(await cityRemote(spec, [24, 20])).toBe(null);
    expect(await cityRemote(null, [24, 20])).toBe(null);
  });

  it('vindusrommene limes inn ett sted: D3D kopierer koden for hvert kall', () => {
    expect(calls(CITY_SURFACES, 'cityWindow')).toBe(2); // definisjonen og ett kall
  });
});

describe('teksturene som males på forhånd', () => {
  it('butikkene og fontenen bare når flatene finnes', () => {
    const level = generateLevel({ theme: 'mall', w: 24, h: 20, seed: 1, vary: false });
    expect(textureKeys(level)).not.toContain('departmentFloor');
    const keys = textureKeys(level, { shopFloor_0: { vertexCount: 4 }, fountainStone: { vertexCount: 4 }, shopWall_3: { vertexCount: 0 } });
    expect(keys).toContain('departmentFloor');
    expect(keys).toContain('fountainStone');
    expect(keys).not.toContain('cafeTiles');
  });
});
