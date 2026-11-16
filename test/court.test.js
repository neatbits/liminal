import { describe, it, expect } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { FINISH, FINISHES } from '../src/core/finishes.js';
import { courtRect, courtFrame, courtSize, basketSpots } from '../src/core/court.js';
import { generateLevel } from '../src/gen/index.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { buildSurfaces } from '../src/world/surfaces.js';
import { surfaceFor } from '../src/view3d/walker.js';
import { getTheme } from '../src/core/themes.js';
import { objectColliders, objectPose, OBJECTS, FACING } from '../src/core/objects.js';

/** En sal på 20 × 12 ruter (x 2–21, z 3–14) med idrettsgulv, og vanlig gulv rundt. */
function hall() {
  const l = createLevel({ theme: 'school', w: 26, h: 20, height: 7 });
  for (let z = 1; z < 19; z++) for (let x = 1; x < 25; x++) l.tiles[z * l.w + x] = TILE.FLOOR;
  for (let z = 3; z <= 14; z++) for (let x = 2; x <= 21; x++) l.finish[z * l.w + x] = FINISH.COURT;
  return l;
}

describe('the sports floor in the gym', () => {
  it('measures the sports floor around the cell, or the open floor without it', () => {
    const l = hall();
    expect(courtRect(l, 10, 8)).toEqual({ x0: 2, x1: 21, z0: 3, z1: 14 });
    expect(courtRect(l, 23, 8)).toEqual({ x0: 1, x1: 24, z0: 1, z1: 18 }); // utenfor: hele gulvet
  });

  it('gives the court in the object’s own axes, whichever way it is turned', () => {
    const l = hall();
    // Midten av salen er (12, 9); ruten (11, 8) har midten i (11.5, 8.5).
    expect(courtFrame(l, { x: 11, z: 8, rot: 0 })).toEqual({ L: 20, W: 12, dx: 0.5, dz: 0.5 });
    for (const rot of [1, 2, 3]) {
      const f = courtFrame(l, { x: 11, z: 8, rot });
      expect([f.L, f.W]).toEqual(rot & 1 ? [12, 20] : [20, 12]);
      // Tilbake til verden (som tipOrigin): dreid -rot · 90°.
      const a = (-rot * Math.PI) / 2;
      expect(f.dx * Math.cos(a) + f.dz * Math.sin(a)).toBeCloseTo(0.5);
      expect(-f.dx * Math.sin(a) + f.dz * Math.cos(a)).toBeCloseTo(0.5);
    }
  });

  it('has its own floor mesh, sounds like a hard floor and survives saving', () => {
    const l = hall();
    expect(buildSurfaces(l, null)[`finishFloor_${FINISH.COURT}`].vertexCount).toBeGreaterThan(0);
    expect(surfaceFor(getTheme('school'), TILE.FLOOR, FINISH.COURT)).toBe('tile');
    expect(FINISHES[FINISH.COURT].label).toBe('Sports floor');
    expect(levelFromJSON(levelToJSON(l)).finish[8 * l.w + 10]).toBe(FINISH.COURT);
  });

  it('the court lines lie flat: nothing to walk into', () => {
    const l = hall();
    l.objects = [{ id: 'courtlines', x: 11, z: 8, rot: 0 }];
    expect(OBJECTS.courtlines.flat).toBe(true);
    for (const c of objectColliders(l, 11, 8)) expect(c.top - c.bottom).toBeLessThan(0.01);
  });

  it('a generated gym gets the sports floor in front of the stands, with court lines in the middle', () => {
    for (const seed of [1, 7, 23]) {
      const rooms = [];
      const l = generateLevel({ theme: 'school', w: 48, h: 40, seed, layout: 'gym', onPlan: (p) => rooms.push(...p) });
      const gym = rooms.find((r) => r.kind === 'gym');
      const court = [...l.finish.keys()].filter((i) => l.finish[i] === FINISH.COURT);
      expect(court.length).toBeGreaterThan(60);
      for (const i of court) expect(l.floors[i]).toBe(0); // ikke på tribunen
      const lines = l.objects.filter((o) => o.id === 'courtlines');
      expect(lines.length).toBe(1);
      const f = courtFrame(l, lines[0]);
      expect(f.L * f.W).toBe(court.length); // hele idrettsgulvet, som et rektangel
      expect(Math.abs(f.dx) <= 0.5 && Math.abs(f.dz) <= 0.5).toBe(true);
      expect(gym).toBeTruthy();
      // Kurvene på stolpe står med ringen rett over kurvene i oppmerkingen, vendt mot midten; tavla henger på en vegg.
      const spots = basketSpots(l, lines[0]);
      const stands = l.objects.filter((o) => o.id === 'hoopstand');
      expect(stands.length).toBe(2);
      for (const o of stands) {
        const p = objectPose(l, o);
        const [fx, fz] = FACING[p.rot];
        const rim = [p.x + fx * OBJECTS.hoopstand.rim, p.z + fz * OBJECTS.hoopstand.rim];
        expect(spots.some((s) => Math.hypot(s.x - rim[0], s.z - rim[1]) < 1e-6 && s.face[0] === fx && s.face[1] === fz)).toBe(true);
      }
      expect(l.objects.some((o) => o.id === 'hoop')).toBe(false);
      const board = l.objects.filter((o) => o.id === 'scoreboard');
      expect(board.length).toBe(1);
      expect(objectPose(l, board[0]).y).toBeCloseTo(OBJECTS.scoreboard.lift, 1);
    }
  });

  it('the court has full size when there is room, and keeps a free zone to the walls', () => {
    expect(courtSize(44, 22)).toMatchObject({ hl: 14, hw: 7.5, s: 1, keys: true });
    expect(courtSize(20, 12)).toMatchObject({ hl: 9, hw: 5, keys: true });
    expect(courtSize(6, 4).keys).toBe(false);
  });

  it('puts the baskets 1.575 m in from each baseline, facing the middle, whichever way the court lies', () => {
    const l = hall();
    for (const rot of [0, 1]) {
      const spots = basketSpots(l, { x: 11, z: 8, rot });
      const along = rot ? [12, 20] : [20, 12]; // L, W i oppmerkingens akser
      const { hl, s } = courtSize(...along);
      const reach = hl - 1.575 * s;
      const key = ([x, z]) => [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000];
      expect(spots.map((p) => key([p.x, p.z]))).toEqual((rot ? [[12, 9 - reach], [12, 9 + reach]] : [[12 - reach, 9], [12 + reach, 9]]).map(key));
      expect(spots.map((p) => p.face)).toEqual(rot ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]);
    }
  });
});
