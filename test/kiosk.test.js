import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { objectFits, OBJECTS } from '../src/core/objects.js';
import { propKey } from '../src/world/props.js';
import { KIOSK, KIOSK_STATES } from '../src/world/props-kiosk.js';

/** Et rom med nordvegg i rad 0; kiosken står i rad 1 med ryggen mot den (rot 0: forsiden mot +z). */
function room() {
  const level = createLevel({ w: 12, h: 8, theme: 'backrooms' });
  fillTiles(level, rectIndices(level, { x0: 1, z0: 1, x1: 10, z1: 6 }), TILE.FLOOR);
  return level;
}
const kiosk = (x = 5, z = 1, rot = 0) => ({ id: 'kiosk', x, z, rot });

describe('gatekjøkkenkiosken: bygget inn i veggen', () => {
  it('står bare mot en hel vegg like bred som den selv – ikke midt på gulvet, mot et vindu eller en vegg som slutter', () => {
    expect(OBJECTS.kiosk.backWall).toBe(true);
    const level = room();
    expect(objectFits(level, kiosk())).toBe(true); // nordveggen, x 4–6
    expect(objectFits(level, kiosk(5, 3))).toBe(false); // midt på gulvet
    const open = room();
    open.tiles[0 * open.w + 6] = TILE.FLOOR; // en åpning i veggen bak den ene enden
    expect(objectFits(open, kiosk())).toBe(false);
    const glass = room();
    glass.meta[0 * glass.w + 4] = 1; // et vindu bak
    expect(objectFits(glass, kiosk())).toBe(false);
    const side = room();
    expect(objectFits(side, kiosk(1, 3, 3))).toBe(true); // mot vestveggen (forsiden mot +x)
  });

  it('tar med seg temaets tapet og høyden opp til taket der den står', () => {
    const level = room();
    level.look = 2;
    const key = propKey(OBJECTS.kiosk, level, kiosk());
    const [, sign, theme, look, height, state] = key.split(':');
    expect(Number(state)).toBeGreaterThanOrEqual(0); // gitteret og lysrørene (props-kiosk.js)
    expect(Number(state)).toBeLessThan(KIOSK_STATES);
    expect(Number(sign)).toBeGreaterThanOrEqual(0);
    expect([theme, look]).toEqual(['backrooms', '2']);
    expect(Number(height) / 10).toBeGreaterThanOrEqual(KIOSK.LOW);
    expect(Number(height) / 10).toBeLessThanOrEqual(KIOSK.HIGH);
    const states = new Set(Array.from({ length: 40 }, (_, k) => Number(propKey(OBJECTS.kiosk, level, kiosk(k, 1)).split(':')[5]) % 3));
    expect([...states].sort()).toEqual([0, 1, 2]); // gitteret oppe, halvveis og nede – fast for samme rute
    expect(propKey(OBJECTS.kiosk, level, kiosk())).toBe(key);
    const school = Object.assign(room(), { theme: 'school' });
    expect(propKey(OBJECTS.kiosk, school, kiosk()).split(':')[1]).toBe('school'); // skolens eget skilt
  });
});
