import { describe, expect, it } from 'vitest';
import { createLevel, TILE, LIGHT, LAYERS } from '../src/core/level.js';
import { CORNER } from '../src/core/corners.js';
import { DOOR, setDoor } from '../src/core/doors.js';
import { placeObject } from '../src/core/objects.js';
import { TIP } from '../src/core/object-tip.js';
import { mirrorDir, mirrorCorner, mirrorPoints, mirrorRects, snapLine } from '../src/core/mirror-edit.js';
import { copyRegion, rotateClip, flipClip, pasteClip, clearRegion, editObjectAt, sampleAt } from '../src/core/selection.js';
import { toolById, paintAt, applyRect } from '../src/editor/tools.js';

describe('mirror-edit', () => {
  it('speiler retninger og hjørner korrekt og er involusjon (2× = identitet)', () => {
    for (let d = 0; d < 4; d++) {
      expect(mirrorDir(mirrorDir(d, true, false), true, false)).toBe(d);
      expect(mirrorDir(mirrorDir(d, false, true), false, true)).toBe(d);
      expect(mirrorDir(mirrorDir(d, true, true), true, true)).toBe(d);
    }
    expect(mirrorDir(1, true, false)).toBe(3);
    expect(mirrorDir(0, false, true)).toBe(2);
    for (let v = 1; v <= 8; v++) {
      expect(mirrorCorner(mirrorCorner(v, true, false), true, false)).toBe(v);
      expect(mirrorCorner(mirrorCorner(v, false, true), false, true)).toBe(v);
    }
  });

  it('speiler punkter og rektangler innenfor kartet', () => {
    const level = createLevel({ w: 12, h: 10 });
    const pts = mirrorPoints(level, 2, 1, { mirrorX: true, mirrorZ: true });
    expect(pts.map((p) => [p.x, p.z])).toEqual([[2, 1], [9, 1], [2, 8], [9, 8]]);
    const rects = mirrorRects(level, { x0: 1, z0: 1, x1: 3, z1: 2 }, { mirrorX: true });
    expect(rects).toEqual([
      { x0: 1, z0: 1, x1: 3, z1: 2 },
      { x0: 8, z0: 1, x1: 10, z1: 2 },
    ]);
  });

  it('låser linjen horisontalt eller vertikalt med snapLine', () => {
    expect(snapLine([4, 4], [9, 6])).toEqual([9, 4]);
    expect(snapLine([4, 4], [5, 10])).toEqual([4, 10]);
  });

  it('speiler pensel og rektangel med mirror-opsjoner i tools', () => {
    const level = createLevel({ w: 12, h: 12 });
    paintAt(level, toolById('floor'), 2, 3, 1, false, 0.5, 0.5, { mirrorX: true, mirrorZ: false });
    expect(level.tiles[3 * 12 + 2]).toBe(TILE.FLOOR);
    expect(level.tiles[3 * 12 + 9]).toBe(TILE.FLOOR);
    applyRect(level, toolById('water'), { x0: 1, z0: 1, x1: 2, z1: 2 }, false, 3, { mirrorX: false, mirrorZ: true });
    expect(level.tiles[10 * 12 + 1]).toBe(TILE.WATER);
    expect(level.tiles[9 * 12 + 2]).toBe(TILE.WATER);
  });
});

describe('selection copy/rotate/flip/paste/clear', () => {
  it('kopierer alle lag og objekter, roterer 4× tilbake til identitet, og limer inn rent', () => {
    const level = createLevel({ w: 16, h: 16 });
    applyRect(level, toolById('floor'), { x0: 2, z0: 2, x1: 5, z1: 4 }, false, 3);
    const stairIdx = 2 * 16 + 3;
    level.tiles[stairIdx] = TILE.STAIRS;
    level.meta[stairIdx] = 1 | 16; // øst + STAIR_THROUGH
    level.lights[3 * 16 + 4] = LIGHT.FLICKER;
    level.corners[4 * 16 + 2] = (CORNER.ROUNDED - 1) * 4 + 0 + 1; // NW avrundet
    level.ceilings[3 * 16 + 3] = 45;
    placeObject(level, 4, 3, 'desk', false);
    const origObj = level.objects[0];

    const clip = copyRegion(level, { x0: 2, z0: 2, x1: 5, z1: 4 });
    expect(clip.w).toBe(4);
    expect(clip.h).toBe(3);
    expect(clip.objects).toHaveLength(1);

    // 4× rotasjon skal gi nøyaktig identisk utklipp
    const r1 = rotateClip(clip);
    expect(r1.w).toBe(3);
    expect(r1.h).toBe(4);
    expect(r1.objects[0].rot).toBe((origObj.rot + 1) & 3);
    const r4 = rotateClip(rotateClip(rotateClip(r1)));
    for (const key of LAYERS) expect(Array.from(r4.layers[key])).toEqual(Array.from(clip.layers[key]));
    expect(r4.objects).toEqual(clip.objects);

    // 2× speiling skal gi identisk utklipp
    const fx2 = flipClip(flipClip(clip, 'x'), 'x');
    const fz2 = flipClip(flipClip(clip, 'z'), 'z');
    for (const key of LAYERS) {
      expect(Array.from(fx2.layers[key])).toEqual(Array.from(clip.layers[key]));
      expect(Array.from(fz2.layers[key])).toEqual(Array.from(clip.layers[key]));
    }
    expect(fx2.objects).toEqual(clip.objects);
    expect(fz2.objects).toEqual(clip.objects);

    // Lim inn et annet sted
    const changed = pasteClip(level, clip, 9, 9);
    expect(changed).toBeGreaterThan(0);
    expect(level.tiles[9 * 16 + 10]).toBe(TILE.STAIRS);
    expect(level.meta[9 * 16 + 10]).toBe(1 | 16);
    expect(level.lights[10 * 16 + 11]).toBe(LIGHT.FLICKER);
    expect(level.ceilings[10 * 16 + 10]).toBe(45);
    expect(level.objects).toHaveLength(2);
    expect(level.objects[1]).toMatchObject({ id: 'desk', x: 11, z: 10 });

    // Tøm utvalg
    expect(clearRegion(level, { x0: 9, z0: 9, x1: 12, z1: 11 })).toBeGreaterThan(0);
    expect(level.tiles[9 * 16 + 10]).toBe(TILE.WALL);
    expect(level.lights[10 * 16 + 11]).toBe(LIGHT.NONE);
    expect(level.objects).toHaveLength(1);
  });
});

describe('object inspector & eyedropper', () => {
  it('redigerer rotasjon, skala og tip immutabelt og kan slette objekt', () => {
    const level = createLevel({ w: 12, h: 12 });
    applyRect(level, toolById('floor'), { x0: 2, z0: 2, x1: 9, z1: 9 }, false, 3);
    placeObject(level, 5, 5, 'desk', false);
    const before = level.objects;
    expect(editObjectAt(level, 0, { rot: 2, scale: 1.5, tip: TIP.BACK })).toEqual({ ok: true, index: 0 });
    expect(level.objects).not.toBe(before);
    expect(level.objects[0]).toMatchObject({ rot: 2, scale: 1.5, tip: TIP.BACK });
    editObjectAt(level, 0, { scale: 1, tip: TIP.UP });
    expect(level.objects[0].scale).toBeUndefined();
    expect(level.objects[0].tip).toBeUndefined();
    expect(editObjectAt(level, 0, { delete: true })).toEqual({ ok: true, index: -1 });
    expect(level.objects).toHaveLength(0);
  });

  it('pipetten plukker objekt, dør, lys, hevet gulv, vann og vegg', () => {
    const level = createLevel({ w: 12, h: 12 });
    applyRect(level, toolById('floor'), { x0: 1, z0: 1, x1: 10, z1: 10 }, false, 3);
    applyRect(level, toolById('wall'), { x0: 5, z0: 1, x1: 5, z1: 10 }, false, 3);
    setDoor(level, 5, 5, DOOR.AJAR, false);
    placeObject(level, 3, 3, 'desk', false);
    level.lights[2 * 12 + 2] = LIGHT.FLICKER;
    level.floors[2 * 12 + 7] = 15;
    level.tiles[8 * 12 + 8] = TILE.WATER;

    expect(sampleAt(level, 3, 3)).toMatchObject({ tool: 'object', objectId: 'desk' });
    expect(sampleAt(level, 5, 5)).toMatchObject({ tool: 'leaf', doorState: DOOR.AJAR });
    expect(sampleAt(level, 2, 2)).toMatchObject({ tool: 'flicker' });
    expect(sampleAt(level, 7, 2)).toMatchObject({ tool: 'raise', zone: ['floor', 1.5] });
    expect(sampleAt(level, 8, 8)).toMatchObject({ tool: 'water' });
    expect(sampleAt(level, 0, 0)).toMatchObject({ tool: 'wall' });
  });
});
