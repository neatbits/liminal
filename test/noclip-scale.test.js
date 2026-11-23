// Feil skala i Noclip: på noen nivåer er man liten (gen/noclip-scale.js, view3d/walker.js).
import { describe, it, expect } from 'vitest';
import { SMALL, SMALL_LEVELS, playerSize } from '../src/gen/noclip-scale.js';
import { Walker, EYE } from '../src/view3d/walker.js';
import { BODY, crawlPrompt } from '../src/core/crawl.js';
import { CRAWL_HEIGHT } from '../src/core/level.js';
import { getTheme } from '../src/core/themes.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { tunnel } from './crawl.test.js';

const input = (forward) => ({ forward, strafe: 0, running: false, jumping: false, consumeLook: () => [0, 0] });
const camera = () => ({ position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, rotation: { set() {} } });

function walkEast(size, seconds = 10) {
  const l = tunnel();
  const w = new Walker();
  w.size = size;
  w.reset(l, { x: 5.5, z: 6.5, a: -Math.PI / 2 });
  const theme = getTheme(l.theme);
  let upright = true;
  for (let t = 0; t < seconds; t += 1 / 60) {
    w.update(1 / 60, input(1), l, theme);
    if (l.tiles[Math.floor(w.z) * l.w + Math.floor(w.x)] === 6) upright &&= !w.down;
  }
  return { w, upright };
}

describe('liten i Noclip', () => {
  it('på noen faste, møblerte nivåer etter de rolige første', () => {
    expect(SMALL_LEVELS.length).toBeGreaterThanOrEqual(3);
    for (const d of SMALL_LEVELS) {
      expect(playerSize(d)).toBe(SMALL);
      expect(d).toBeGreaterThan(20);
      expect(['backrooms', 'office', 'hotel', 'school', 'ward', 'basement']).toContain(NOCLIP_LEVELS[d - 1].theme);
    }
    expect(playerSize(1)).toBe(1);
    expect(BODY * SMALL).toBeLessThan(CRAWL_HEIGHT); // liten nok til å stå i en krypegang
  });

  it('liten går man oppreist gjennom en krypegang – uten hint om å krype – stor kommer man ikke gjennom uten', () => {
    const small = walkEast(SMALL);
    expect(small.w.x).toBeGreaterThan(11);
    expect(small.upright).toBe(true);
    expect(walkEast(1).w.x).toBeLessThan(7); // stående stopper ved åpningen
    const w = new Walker();
    w.size = SMALL;
    const l = tunnel();
    w.reset(l, { x: 6.2, z: 6.5, a: -Math.PI / 2 });
    expect(crawlPrompt(w, l)).toBe(null);
  });

  it('øynene, farten og skrittene følger størrelsen', () => {
    const l = tunnel();
    const theme = getTheme(l.theme);
    const [big, small] = [1, SMALL].map((size) => {
      const w = new Walker();
      w.size = size;
      w.reset(l, { x: 2.5, z: 3.5, a: -Math.PI / 2 });
      let steps = 0;
      for (let t = 0; t < 2; t += 1 / 60) if (w.update(1 / 60, input(1), l, theme)) steps++;
      const cam = camera();
      w.bobScale = 0;
      w.applyToCamera(cam);
      return { w, eye: cam.position.y, steps, speed: Math.hypot(w.vx, w.vz) };
    });
    expect(big.eye).toBeCloseTo(EYE, 1);
    expect(small.eye).toBeCloseTo(EYE * SMALL, 1);
    expect(small.speed).toBeLessThan(big.speed * 0.8);
    expect(small.steps).toBeGreaterThan(big.steps); // flere, små skritt
  });

  it('størrelsen glir over på et par sekunder, ikke i ett sprang', () => {
    const l = tunnel();
    const theme = getTheme(l.theme);
    const w = new Walker();
    w.reset(l, { x: 2.5, z: 3.5, a: -Math.PI / 2 });
    w.size = SMALL;
    w.update(1 / 60, input(0), l, theme);
    expect(w.scale).toBeGreaterThan(0.95);
    for (let t = 0; t < 1; t += 1 / 60) w.update(1 / 60, input(0), l, theme);
    expect(w.scale).toBeLessThan(0.9);
    expect(w.scale).toBeGreaterThan(SMALL + 0.1);
    for (let t = 0; t < 8; t += 1 / 60) w.update(1 / 60, input(0), l, theme);
    expect(w.scale).toBe(SMALL);
  });
});
