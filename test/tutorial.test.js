// Opplæringen i editoren (core/tutorial.js): stegene går videre av det man faktisk gjør med verktøyene, regnet fra da steget begynte.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE } from '../src/core/level.js';
import { getTheme } from '../src/core/themes.js';
import { toolById, paintLine, paintAt, applyRect } from '../src/editor/tools.js';
import { STEPS, NEXT_TOOLS, TUTORIAL_ROOM, tutorialStats } from '../src/core/tutorial.js';

const step = (id) => STEPS.find((s) => s.id === id);
const seen = (o = {}) => ({ shape: 'brush', looked: false, walked: false, saved: false, ...o });

describe('opplæringen i editoren', () => {
  it('begynner i et lite, helt tomt rom', () => {
    const level = createLevel(TUTORIAL_ROOM);
    expect([level.w, level.h, level.theme]).toEqual([24, 16, 'backrooms']);
    expect(tutorialStats(level)).toEqual({ floor: 0, water: 0, doorways: 0, lights: 0 });
  });

  it('kan gås gjennom med verktøyene slik editoren bruker dem', () => {
    const level = createLevel(TUTORIAL_ROOM);
    const spacing = getTheme(level.theme).lightSpacing;
    let base = tutorialStats(level);
    const done = (id, s = seen()) => step(id).done(tutorialStats(level), base, s);
    const next = () => (base = tutorialStats(level));

    // 1: gulv med penselen – litt er ikke nok.
    paintLine(level, toolById('floor'), [2, 3], [6, 3], 1, false);
    expect(done('floor')).toBe(false);
    paintLine(level, toolById('floor'), [2, 4], [6, 6], 3, false);
    expect(done('floor')).toBe(true);
    next();

    // 2: et rom til med Rectangle – med en vegg imellom; bare når formen er valgt.
    applyRect(level, toolById('floor'), { x0: 10, z0: 3, x1: 14, z1: 7 }, false);
    expect(done('rect')).toBe(false);
    expect(done('rect', seen({ shape: 'rect' }))).toBe(true);
    next();

    // 3: en døråpning inn i en vegg teller ikke, mellom rommene gjør den.
    paintAt(level, toolById('door'), 8, 1, 1, false);
    expect(done('door')).toBe(false);
    paintLine(level, toolById('floor'), [7, 5], [8, 5], 1, false);
    paintAt(level, toolById('door'), 9, 5, 1, false);
    expect(level.tiles[5 * level.w + 9]).toBe(TILE.DOOR);
    expect(done('door')).toBe(true);
    next();

    // 4: et basseng.
    paintLine(level, toolById('water'), [11, 4], [13, 4], 2, false);
    expect(done('water')).toBe(true);
    next();

    // 5: lys i jevnt mønster med Rectangle (et lite rom kan få bare én lampe).
    expect(done('lights')).toBe(false);
    applyRect(level, toolById('light'), { x0: 2, z0: 3, x1: 6, z1: 7 }, false, spacing);
    expect(done('lights')).toBe(true);
    next();

    // 6–8: det UI-et ser – 3D-visningen, gåturen og lagringen.
    for (const [id, key] of [['look', 'looked'], ['walk', 'walked'], ['save', 'saved']]) {
      expect(done(id)).toBe(false);
      expect(done(id, seen({ [key]: true }))).toBe(true);
    }
  });

  it('åtte steg med engelsk tekst, og forslagene etterpå er ekte verktøy', () => {
    expect(STEPS).toHaveLength(8);
    expect(new Set(STEPS.map((s) => s.id)).size).toBe(8);
    for (const s of STEPS) expect(s.text).toMatch(/^[A-Z][\x20-\x7e’–→▶]+$/);
    for (const [, tool] of NEXT_TOOLS) expect(toolById(tool).id).toBe(tool);
  });
});
