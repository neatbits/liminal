// Bølgesklien (core/slides.js WAVE, world/slide-wave.js): bred, rett og med bølger nedover, fra en plattform ut i vannet.
import { describe, expect, it } from 'vitest';
import { createLevel, TILE, WATER_SURFACE } from '../src/core/level.js';
import { fillTiles, rectIndices } from '../src/core/ops.js';
import { fillZone } from '../src/core/zones.js';
import { addSlide, slidePath, slideColliders, slideEntry, SLIDE, WAVE } from '../src/core/slides.js';
import { levelToJSON, levelFromJSON } from '../src/core/serialize.js';
import { buildSlides } from '../src/world/slides.js';
import { waveProfile } from '../src/world/slide-wave.js';
import { railSides } from '../src/core/railings.js';
import { Rider } from '../src/view3d/rider.js';

const still = { forward: 0, strafe: 0, running: false, consumeLook: () => [0, 0] };

// Plattform i 3 m (x 1–3, z 2–8) og basseng fra x 8; sklien rett østover midt på plattformen.
function pool({ wall = false } = {}) {
  const l = createLevel({ w: 22, h: 11, height: 6, theme: 'pool' });
  fillTiles(l, rectIndices(l, { x0: 1, z0: 1, x1: 20, z1: 9 }), TILE.FLOOR);
  fillZone(l, 'floor', rectIndices(l, { x0: 1, z0: 2, x1: 3, z1: 8 }), 3);
  fillTiles(l, rectIndices(l, { x0: 8, z0: 1, x1: 20, z1: 9 }), TILE.WATER);
  if (wall) fillTiles(l, rectIndices(l, { x0: 10, z0: 4, x1: 11, z1: 4 }), TILE.WALL); // rett ved siden av midtlinjen
  addSlide(l, [[3, 5], [4, 5], [5, 6], [6, 5], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [12, 5], [13, 5], [14, 5], [15, 5], [16, 5]], 'wave', 'green');
  return l;
}

describe('bølgesklien', () => {
  it('går rett fra plattformen til vannet, flat først, og har bølger med korte motbakker nedover', () => {
    const l = pool();
    const p = slidePath(l, l.slides[0]);
    expect(p.problem).toBeNull();
    expect([p.wave, p.tube, p.half]).toEqual([true, false, WAVE.HALF]);
    expect(p.samples.every((s) => Math.abs(s.z - 5.5) < 1e-9)).toBe(true); // rett, selv om man dro skjevt (5, 6)
    expect(p.samples[0].y).toBeCloseTo(3 + SLIDE.LIP);
    expect(p.samples.at(-1).y).toBeCloseTo(SLIDE.EXIT);
    const rises = p.samples.slice(1).filter((s, i) => s.y > p.samples[i].y + 1e-4 && s.s > p.launch);
    expect(rises.length).toBeGreaterThanOrEqual(2); // bølgene
    expect(p.samples.every((s) => s.bank === 0)).toBe(true);
    expect(p.supports.length % 2).toBe(0); // to ben, ett under hver side
  });

  it('trenger plass til hele bredden', () => {
    expect(slidePath(pool({ wall: true }), pool({ wall: true }).slides[0]).problem).toMatch(/room for a wave slide/);
  });

  it('kollisjonen og innstigningen gjelder hele bredden, og rekkverket åpnes for den', () => {
    const l = pool();
    const p = slidePath(l, l.slides[0]);
    expect(slideColliders(l).some((c) => Math.abs(c.hw - (WAVE.HALF + 0.1)) < 1e-9)).toBe(true);
    const s = p.samples[0];
    expect(slideEntry(l, s.x, s.z + 0.8, s.y)).toBe(p); // fra siden av starten
    // Plattformkanten ved x 3/4 har vern, unntatt der sklien går ut (z 4–6 er innenfor bredden).
    const guard = (z) => railSides(l, 3, z).some((r) => r.dx === 1 && r.kind === 'guard');
    expect([4, 5, 6].map(guard)).toEqual([false, false, false]);
    expect(guard(2)).toBe(true);
  });

  it('lagres og leses inn igjen som bølgesklie', () => {
    const l = pool();
    const back = levelFromJSON(JSON.parse(JSON.stringify(levelToJSON(l))));
    expect(back.slides[0]).toMatchObject({ wave: true, tube: false, color: 'green' });
  });

  it('i 3D: et bredt tverrsnitt med flat bunn og høye sider, innside og utside', () => {
    const prof = waveProfile();
    expect(Math.min(...prof.map((q) => q.u))).toBeCloseTo(-WAVE.HALF);
    expect(Math.max(...prof.map((q) => q.u))).toBeCloseTo(WAVE.HALF);
    expect(Math.max(...prof.map((q) => q.v))).toBeCloseTo(WAVE.SIDE);
    expect(prof.find((q) => q.u === 0).v).toBe(0);
    const out = buildSlides(pool(), null);
    expect(out.slideIn_green.quadCount).toBeGreaterThan(200);
    expect(out.slideOut_green.quadCount).toBeGreaterThan(out.slideIn_green.quadCount);
    expect(out.slideLeg.quadCount).toBeGreaterThan(0);
  });

  it('man sklir hele veien ned, også over bølgene, og lander i vannet', () => {
    const l = pool();
    const rider = new Rider();
    rider.start(slidePath(l, l.slides[0]), 0);
    let landed = null;
    for (let i = 0; i < 1200 && !landed; i++) landed = rider.update(1 / 60, still);
    expect(landed).not.toBeNull();
    expect(landed.x).toBeGreaterThan(16);
    expect(l.tiles[Math.floor(landed.z) * l.w + Math.floor(landed.x)]).toBe(TILE.WATER);
    expect(WATER_SURFACE).toBeLessThan(SLIDE.EXIT);
  });
});
