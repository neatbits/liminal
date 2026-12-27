// Buede gangbroer og balkonger (core/curved-bridges.js og world/curved-bridges.js):
// høyder, kollisjon langs buen, sømløse skjøter mot rette avsatser, 3D-geometri og ekte gange over nivå 70 og 94.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { History } from '../src/core/history.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { compileBridge, bridgeGroundAt, bridgeHeadAt, bridgeCellHeight } from '../src/core/curved-bridges.js';
import { addBridge, removeBridgesAt, bridgesAt, bridgeProblem } from '../src/core/curved-bridge-edit.js';
import { groundAt, headAt } from '../src/core/heights.js';
import { railSides } from '../src/core/railings.js';
import { moveCircle, resolveCircle } from '../src/world/collision.js';
import { buildWorldMeshes } from '../src/world/world-meshes.js';
import { makeZone } from '../src/gen/zones.js';
import { buildOverlook } from '../src/gen/overlook-kit.js';
import { runLevel } from './noclip-bot.js';

describe('buede gangbroer og balkonger', () => {
  it('nivå 94 (Minigolfen) har en jevnt buet S-bro som kobler sømløst til vest- og østavsatsen', () => {
    const { level } = makeZone({ index: 93, letter: 93 });
    expect(level.bridges).toHaveLength(1);
    const bridge = level.bridges[0];
    const c = compileBridge(bridge);
    expect(bridge.kind).toBe('ribbon');
    expect(c.left.length).toBeGreaterThan(30);
    expect(c.pillars).toHaveLength(3);

    // Skjøten på vest- og østavsatsen har åpne kanter (ingen tversgående rutenett-rekkverk over broåpningen).
    for (let z = bridge.westJoin.z0; z <= bridge.westJoin.z1; z++) {
      expect(railSides(level, bridge.westJoin.x, z).some((s) => s.dx === 1 && s.dz === 0)).toBe(false);
    }
    for (let z = bridge.eastJoin.z0; z <= bridge.eastJoin.z1; z++) {
      expect(railSides(level, bridge.eastJoin.x, z).some((s) => s.dx === -1 && s.dz === 0)).toBe(false);
    }

    // Høyden er 5,0 m både på avsatsen, rett over skjøten og midt ute på den buede broen – og 0 m under broen.
    const [midX, midZ] = bridge.points[Math.floor(bridge.points.length / 2)];
    expect(groundAt(level, midX, midZ, 5.0)).toBeCloseTo(5.0, 5);
    expect(groundAt(level, midX, midZ, 0.0)).toBeCloseTo(0.0, 5);
    expect(headAt(level, midX, midZ, 0.0)).toBeCloseTo(5.0 - bridge.thickness, 5);
    expect(bridgeGroundAt(level, bridge.points[0][0], bridge.points[0][1], 5.0)).toBeCloseTo(5.0, 5);
    expect(bridgeHeadAt(level, midX, midZ, 5.0)).toBeNull();
    expect(bridgeCellHeight(level, Math.floor(midX), Math.floor(midZ))).toBeCloseTo(5.0, 5);

    // Spilleren kan ikke gå utfor det buede rekkverket på noen side av broen.
    const r = 0.28;
    const [pxN, pzN] = moveCircle(level, midX, midZ, 0, -4.0, r, true, 5.0);
    expect(groundAt(level, pxN, pzN, 5.0)).toBeCloseTo(5.0, 5);
    const [pxS, pzS] = moveCircle(level, midX, midZ, 0, 4.0, r, true, 5.0);
    expect(groundAt(level, pxS, pzS, 5.0)).toBeCloseTo(5.0, 5);

    // Kryssing fra vestavsats ut på broen uten å støte mot noe.
    const [sx, sz] = [bridge.points[0][0] - 0.8, bridge.points[0][1]];
    const [ex, ez] = moveCircle(level, sx, sz, 2.0, 0, r, true, 5.0);
    expect(ex).toBeCloseTo(sx + 2.0, 2);
    expect(groundAt(level, ex, ez, 5.0)).toBeCloseTo(5.0, 5);
  });

  it('nivå 70 (Ballsalen) har tre buede balkonger uten trappehjørner og med trygge rekkverk', () => {
    const { level } = makeZone({ index: 69, letter: 69 });
    expect(level.bridges).toHaveLength(3);
    for (const b of level.bridges) {
      expect(b.kind).toBe('bow');
      // Rett innenfor balkongen: gulvet ligger i 6,0 m, og spilleren stoppes av det buede rekkverket.
      expect(groundAt(level, b.cx, b.zEdge + b.rz * 0.5, 6.0)).toBeCloseTo(6.0, 5);
      const [px, pz] = moveCircle(level, b.cx, b.zEdge + 0.5, 0, b.rz + 2.0, 0.28, true, 6.0);
      expect(pz).toBeLessThan(b.zEdge + b.rz);
      expect(groundAt(level, px, pz, 6.0)).toBeCloseTo(6.0, 5);
    }
  });

  it('diagbridge i overlook-kit bygger buet S-bro uten sikksakk', () => {
    const { level } = buildOverlook({ theme: 'mall', shape: 'diagbridge', w: 56, h: 36, floor: 4.5, height: 10 });
    expect(level.bridges).toHaveLength(1);
    const [x, z] = level.bridges[0].points[28];
    expect(groundAt(level, x, z, 4.5)).toBeCloseTo(4.5, 5);
    const [nx, nz] = resolveCircle(level, x, z, 0.28, 4.5);
    expect(Math.hypot(nx - x, nz - z)).toBeLessThan(0.01);
  });

  it('3D-geometrien for buede broer bygger gyldige flater uten NaN', () => {
    for (const index of [69, 93]) {
      const { level } = makeZone({ index, letter: index });
      const { meshes } = buildWorldMeshes(level);
      for (const key of ['floor', 'wall', 'ceiling', 'rail', 'bars']) {
        expect(meshes[key].vertexCount, `nivå ${index + 1} ${key}`).toBeGreaterThan(0);
        for (let i = 0; i < meshes[key].pos.length; i++) {
          expect(Number.isFinite(meshes[key].pos[i])).toBe(true);
        }
      }
    }
  });

  it('roboten (noclip-bot) går hele veien over både nivå 70 og nivå 94 uten å sette seg fast', { timeout: 30000 }, () => {
    expect(runLevel(69)).toMatchObject({ depth: 70, ok: true, fails: [] });
    expect(runLevel(93)).toMatchObject({ depth: 94, ok: true, fails: [] });
  });

  it('editoren kan tegne frihånds buede broer, åpne plattformrekkverk, angre, slette og lagre til JSON', () => {
    const level = createLevel({ theme: 'playroom', w: 32, h: 24, height: 9 });
    level.tiles.fill(TILE.FLOOR);
    // To hevede plattformer i 4,0 m (vest og øst) med åpent rom imellom.
    for (let z = 4; z <= 18; z++) {
      for (let x = 2; x <= 6; x++) level.floors[z * level.w + x] = 40;
      for (let x = 24; x <= 28; x++) level.floors[z * level.w + x] = 40;
    }
    // Før broen har kanten ved x=6, z=10 rekkverk mot øst.
    expect(railSides(level, 6, 10).some((s) => s.dx === 1 && s.dz === 0)).toBe(true);

    const history = new History();
    history.push(level, 0);
    const cells = [
      [6, 10], [8, 10], [10, 12], [13, 14], [16, 14], [19, 11], [21, 9], [24, 9],
    ];
    expect(bridgeProblem(level, cells, { y: 2.0, width: 3 })).toBeNull();
    // Høyden følger startplattformen (4,0 m) automatisk.
    expect(addBridge(level, cells, { y: 2.0, width: 3, pillars: true })).toBe(true);
    expect(level.bridges).toHaveLength(1);
    expect(level.bridges[0].y).toBeCloseTo(4.0, 5);
    expect(level.bridges[0].openEnds).toEqual([true, true]);
    // Rekkverket på plattformkanten åpnet seg automatisk der broen kobler til!
    expect(railSides(level, 6, 10).some((s) => s.dx === 1 && s.dz === 0)).toBe(false);
    expect(railSides(level, 24, 9).some((s) => s.dx === -1 && s.dz === 0)).toBe(false);

    // Midt på den buede broen: bakken er 4,0 m, spilleren stoppes av rekkverkene, og 3D bygger rent.
    const mid = level.bridges[0].points[level.bridges[0].points.length >> 1];
    expect(groundAt(level, mid[0], mid[1], 4.0)).toBeCloseTo(4.0, 5);
    expect(bridgesAt(level, mid[0], mid[1])).toEqual([0]);
    const [px, pz] = moveCircle(level, mid[0], mid[1], 0, 5.0, 0.28, true, 4.0);
    expect(groundAt(level, px, pz, 4.0)).toBeCloseTo(4.0, 5);
    const { meshes } = buildWorldMeshes(level);
    expect(meshes.rail.vertexCount).toBeGreaterThan(0);

    // Lagring til JSON og tilbake bevarer broen.
    const loaded = levelFromJSON(levelToJSON(level));
    expect(loaded.bridges).toHaveLength(1);
    expect(loaded.bridges[0].y).toBeCloseTo(4.0, 5);
    expect(groundAt(loaded, mid[0], mid[1], 4.0)).toBeCloseTo(4.0, 5);

    // Angre fjerner broen og gjenoppretter plattformrekkverket; gjør om legger den tilbake.
    history.undo(level);
    expect(level.bridges).toHaveLength(0);
    expect(railSides(level, 6, 10).some((s) => s.dx === 1 && s.dz === 0)).toBe(true);
    history.redo(level);
    expect(level.bridges).toHaveLength(1);
    expect(railSides(level, 6, 10).some((s) => s.dx === 1 && s.dz === 0)).toBe(false);

    // Høyreklikk-sletting fjerner broen.
    expect(removeBridgesAt(level, mid[0], mid[1])).toBe(1);
    expect(level.bridges).toHaveLength(0);
    expect(railSides(level, 6, 10).some((s) => s.dx === 1 && s.dz === 0)).toBe(true);
  });

  it('frihåndsbro som ender i løse luften får lukket enderekkverk', () => {
    const level = createLevel({ theme: 'mall', w: 24, h: 24, height: 8 });
    level.tiles.fill(TILE.FLOOR);
    expect(addBridge(level, [[4, 10], [8, 12], [12, 14], [16, 12]], { y: 3.5, width: 3, pillars: false })).toBe(true);
    const b = level.bridges[0];
    expect(b.openEnds).toEqual([false, false]);
    expect(b.pillars).toHaveLength(0);
    // 2 siderekkverk + 2 lukkede enderekkverk.
    expect(compileBridge(b).rails).toHaveLength(4);
  });
});
