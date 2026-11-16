import { describe, expect, it } from 'vitest';
import { LookEase } from '../src/view3d/look-ease.js';

const fakeViewer = () => {
  const looks = [];
  return { looks, renderer: { toneMappingExposure: 0 }, scene: { fog: { density: 0 } }, postfx: { setLook: (l) => looks.push(l) } };
};
const look = (exposure, fog, sat, grain = 0) => ({
  exposure, fog, bloom: exposure / 2, grain, vignette: 0.65, aberration: 0, vhs: false,
  grade: { lift: [0, 0, 0], gain: [1, 1, 1], sat, contrast: 1 },
});

describe('eksponering og sluttpass over skjøtene (view3d/look-ease.js)', () => {
  it('settes med en gang, utenom kryssingen', () => {
    const v = fakeViewer(), e = new LookEase(v);
    e.set(look(1, 0.02, 1));
    e.set(look(2, 0.05, 0.5));
    expect(v.renderer.toneMappingExposure).toBe(2);
    expect(v.scene.fog.density).toBe(0.05);
    expect(v.looks.at(-1).grade.sat).toBe(0.5);
  });

  it('glir over når man krysser – uten hopp i første bilde – og står stille mens spillet er på pause', () => {
    const v = fakeViewer(), e = new LookEase(v);
    e.set(look(1, 0.02, 1));
    e.easing = true;
    e.set(look(2, 0.06, 0.5, 0.1));
    e.easing = false;
    expect(v.renderer.toneMappingExposure).toBe(1); // ingen blink
    expect(v.looks.at(-1).grain).toBe(0.1); // det som ikke glir, byttes
    e.update(0);
    expect(v.renderer.toneMappingExposure).toBe(1);
    let last = 1;
    for (let k = 0; k < 10; k++) {
      e.update(1 / 60);
      expect(v.renderer.toneMappingExposure).toBeGreaterThan(last);
      expect(v.renderer.toneMappingExposure - last).toBeLessThan(0.05); // små steg per bilde
      last = v.renderer.toneMappingExposure;
    }
    for (let k = 0; k < 300; k++) e.update(1 / 60);
    expect(v.renderer.toneMappingExposure).toBe(2);
    expect(v.scene.fog.density).toBe(0.06);
    expect(v.looks.at(-1).grade.sat).toBe(0.5);
  });
});
