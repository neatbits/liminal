// Lys som spretter fra gulvet (world/bounce.js, temaets `bounce`): taket og veggene oppe får lys nedenfra, gulvet ikke fra seg selv,
// og sprettlyset følger lampen (blinker med den, dør med den).
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, LIGHT } from '../src/core/level.js';
import { getTheme } from '../src/core/themes.js';
import { collectLights, createLightField } from '../src/world/lighting.js';
import { bounceLight, bounceFactor, BOUNCE_LIFT } from '../src/world/bounce.js';

function room(theme = 'backrooms', state = LIGHT.ON) {
  const level = createLevel({ theme, w: 9, h: 9 });
  for (let z = 1; z < 8; z++) for (let x = 1; x < 8; x++) level.tiles[z * 9 + x] = TILE.FLOOR;
  level.lights[4 * 9 + 4] = state;
  return level;
}
const sum = (s) => s[0] + s[1] + s[2];

describe('lyset som spretter fra gulvet', () => {
  it('Level 0 har det: én lyskilde i gulvet under hver lampe, uten armatur', () => {
    const lights = collectLights(room());
    const up = lights.filter((l) => l.up);
    expect(up).toHaveLength(1);
    expect(up[0]).toMatchObject({ cx: 4, cz: 4, y: BOUNCE_LIFT, object: true, state: LIGHT.ON });
    expect(collectLights(room('school')).some((l) => l.up)).toBe(false); // temaer uten bounce er som før
    for (const id of ['office', 'hotel', 'mall']) expect(getTheme(id).bounce, id).toBeTruthy(); // fått det etter Level 0
  });

  it('lyser bare oppover: mest rett over, ingenting under', () => {
    expect(bounceFactor(-2, 2)).toBe(1);
    expect(bounceFactor(-1, 2)).toBe(0.5);
    expect(bounceFactor(0, 2)).toBe(0);
    expect(bounceFactor(1, 2)).toBe(0);
  });

  it('taket får mer lys, gulvet det samme', () => {
    const level = room();
    const theme = getTheme('backrooms');
    const plain = createLightField(level, theme, collectLights(level).filter((l) => !l.up));
    const lit = createLightField(level, theme);
    const h = level.height;
    expect(sum(lit.sample(3.5, h, 3.5, 0, -1, 0))).toBeGreaterThan(sum(plain.sample(3.5, h, 3.5, 0, -1, 0)) * 1.3);
    expect(sum(lit.sample(3.5, 0, 3.5, 0, 1, 0))).toBeCloseTo(sum(plain.sample(3.5, 0, 3.5, 0, 1, 0)), 3);
  });

  it('følger lampen: blinker med den, og en ødelagt lampe gir ikke noe sprettlys', () => {
    const theme = getTheme('backrooms');
    const flick = room('backrooms', LIGHT.FLICKER);
    const s = createLightField(flick, theme).sample(3.5, flick.height, 3.5, 0, -1, 0);
    expect(s.slice(3).some((v) => v > 0)).toBe(true);
    const broken = room('backrooms', LIGHT.BROKEN);
    const both = createLightField(broken, theme).sample(3.5, broken.height, 3.5, 0, -1, 0);
    const none = createLightField(broken, theme, []).sample(3.5, broken.height, 3.5, 0, -1, 0);
    expect(sum(both)).toBeCloseTo(sum(none), 5);
  });

  it('har gulvets farge ganget med lampens', () => {
    const l = bounceLight({ cx: 1, cz: 2, x: 1.5, z: 2.5, state: LIGHT.ON, group: 0 }, 0.3, { power: 1, color: '#ffffff' }, [1, 0.5, 0.25]);
    expect(l.tint.map((v) => +v.toFixed(3))).toEqual([1, 0.5, 0.25]);
    expect(l.y).toBeCloseTo(0.3 + BOUNCE_LIFT);
  });
});
