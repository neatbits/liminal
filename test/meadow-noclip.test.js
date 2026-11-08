import { describe, expect, it } from 'vitest';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { outdoorMask, houses, ghostWalls } from '../src/core/houses.js';
import { TILE } from '../src/core/level.js';
import { doorInfo } from '../src/core/doors.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';

describe('landskapet i Noclip (gen/zones.js meadowZone)', () => {
  it('feltet ligger innenfor gangene, gangene er skur med døråpning ut mot feltet, og kanten utenfor gjerdet er usynlig', { timeout: 60000 }, () => {
    const { level, entry, exit } = makeZone({ index: 11, letter: 11 }); // nivå 12, det første landskapet (gen/noclip-plan.js)
    expect(level.theme).toBe('meadow');
    expect(level.edge).toBe(SEAM.S);
    const mask = outdoorMask(level);
    const at = (x, z) => z * level.w + x;
    // Gangene er inne (tak, tapet), feltet er ute.
    expect(mask[at(SEAM.S - 2, entry + 1)]).toBe(0);
    expect(mask[at(level.w - SEAM.S + 1, exit + 1)]).toBe(0);
    expect(mask[at(Math.floor(level.w / 2), Math.floor(level.h / 2))] || mask[at(level.spawn.x | 0, level.spawn.z | 0)]).toBe(1);
    // Foran hver gang: en vegg på tvers med en døråpning (to sider, uten dørblad).
    for (const [x, row] of [[SEAM.S, entry], [level.w - SEAM.S - 1, exit]]) {
      const doors = [];
      for (let z = row - 1; z <= row + 3; z++) if (level.tiles[at(x, z)] === TILE.DOOR) doors.push(doorInfo(level, x, z));
      expect(doors).toHaveLength(1);
      expect(doors[0].oneSided).toBeFalsy();
    }
    // Skurene får tak: de er hus (rektangelet går til kanten av kartet).
    const sheds = houses(level).filter((h) => h.x0 <= 0 || h.x1 >= level.w);
    expect(sheds).toHaveLength(2);
    // Kanten utenfor gjerdet synes ikke – unntatt veggene rundt gangene.
    const ghost = ghostWalls(level, mask);
    expect(ghost[at(3, 2)]).toBe(1);
    expect(ghost[at(5, entry - 1)]).toBe(0);
    expect(ghost[at(5, entry - 3)]).toBe(1);
  });

  it('flatene: skuret har kledning utvendig og tak, og bakken utenfor begynner ved gjerdet', { timeout: 60000 }, () => {
    const { level, entry } = makeZone({ index: 35 }); // nivå 36
    const { meshes } = buildWorldMeshes(level);
    // Kledning på utsiden av skurveggen nord for gangen (flaten mot den usynlige kanten).
    const z = entry - 1;
    let outside = 0;
    for (let v = 0; v < meshes.wall.vertexCount; v++) {
      const [x, , vz] = [meshes.wall.pos[v * 3], meshes.wall.pos[v * 3 + 1], meshes.wall.pos[v * 3 + 2]];
      if (Math.abs(vz - z) < 1e-6 && x > SEAM.S / 2 && x <= SEAM.S) outside++;
    }
    expect(outside).toBeGreaterThan(0);
    expect(meshes.roof.vertexCount).toBeGreaterThan(0);
    expect(meshes.groundFar.vertexCount).toBeGreaterThan(0);
    expect(meshes.ceiling.vertexCount).toBe(0); // ute er det ikke noe tak – gangen har husets tak (houseCeiling)
    expect(meshes.houseCeiling.vertexCount).toBeGreaterThan(0);
  });
});
