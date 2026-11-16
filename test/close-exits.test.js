// Rom fra editoren har ingen dører ut (gen/exits.js closeExits, app/actions.js): man utforsker sitt eget kart og havner ikke
// plutselig på et annet nivå (view3d/explore.js homeWalk).
import { describe, expect, it } from 'vitest';
import { closeExits } from '../src/gen/exits.js';
import { generateBuilding } from '../src/gen/new-building.js';
import { storeyCount, storeyLevel } from '../src/core/storeys.js';
import { TILE } from '../src/core/level.js';
import { doorInfo } from '../src/core/doors.js';

const exitsIn = (level) => {
  let n = 0;
  for (let i = 0; i < level.tiles.length; i++) {
    if (level.tiles[i] === TILE.DOOR && doorInfo(level, i % level.w, Math.floor(i / level.w))?.oneSided) n++;
  }
  return n;
};
const floors = (room) => Array.from({ length: storeyCount(room) }, (_, k) => storeyLevel(room, k));

describe('ingen dører ut av et eget rom (gen/exits.js closeExits)', () => {
  it('et generert bygg får utganger, og alle blir vegg – i alle etasjene, eller bare i den ene', () => {
    const make = () => generateBuilding({ theme: 'office', w: 40, h: 30, seed: 7, floors: 2 });
    const room = make();
    expect(floors(room).reduce((n, l) => n + exitsIn(l), 0)).toBeGreaterThan(0);
    const closed = closeExits(room);
    expect(closed).toBeGreaterThan(0);
    for (const level of floors(room)) expect(exitsIn(level)).toBe(0);
    const one = make();
    const upper = exitsIn(storeyLevel(one, 1));
    closeExits(one, 0);
    expect(exitsIn(one)).toBe(0);
    expect(exitsIn(storeyLevel(one, 1))).toBe(upper); // dører man har satt inn selv i de andre etasjene, får stå
  });

  it('der utgangen var, er det vegg uten lys eller dørblad', () => {
    const room = generateBuilding({ theme: 'backrooms', w: 30, h: 30, seed: 3, floors: 1 });
    const doors = [];
    for (let i = 0; i < room.tiles.length; i++) if (room.tiles[i] === TILE.DOOR && doorInfo(room, i % room.w, Math.floor(i / room.w))?.oneSided) doors.push(i);
    expect(doors.length).toBeGreaterThan(0);
    closeExits(room);
    for (const i of doors) expect([room.tiles[i], room.meta[i], room.lights[i]]).toEqual([TILE.WALL, 0, 0]);
  });
});
