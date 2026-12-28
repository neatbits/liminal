// Minigolfparken på nivå 94 (core/minigolf.js, gen/scene-minigolf.js):
// 9 spillbare hull med åpen banefysikk (filtgulv + 4 kanter + hindringer), køllestativ, velkomstbue, trebro og tilgjengelige golfballer.
import { describe, expect, it } from 'vitest';
import { GOLF_HOLES, golfLaneShapes, golfBallInCup, parLabel } from '../src/core/minigolf.js';
import { FINISH } from '../src/core/finishes.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { walkReach } from '../src/gen/zone-paths.js';
import { objectFits } from '../src/core/objects.js';

describe('minigolfparken (nivå 94)', () => {
  it('hvert av de 9 hullene har åpent filtgulv, fire kanter, utslag og kopp', () => {
    expect(GOLF_HOLES).toHaveLength(9);
    for (let v = 0; v < 9; v++) {
      const s = golfLaneShapes({ x: 10, y: 0, z: 10, rot: 0 }, v, v === 4);
      // Hvert hull skal ha gulv + 4 kanter + minst 2 solide hindringer/ramper (ingen gjennomtrengelige forhøyninger).
      expect(s.boxes.length, `hull ${v + 1}`).toBeGreaterThanOrEqual(7);
      if (v === 1 || v === 5 || v === 8) expect(s.boxes.some((b) => Math.abs(b.pitch) > 0.05), `hull ${v + 1} rampe`).toBe(true);
      expect(s.tee[1]).toBeCloseTo(0.11, 2);
      expect(golfBallInCup({ x: s.cup[0], y: s.cup[1], z: s.cup[2] }, s.cup)).toBe(true);
      expect(golfBallInCup({ x: s.tee[0], y: s.tee[1], z: s.tee[2] }, s.cup)).toBe(false);
    }
    expect(parLabel(1, 3)).toBe('Hole in one!');
    expect(parLabel(2, 3)).toBe('Birdie!');
    expect(parLabel(3, 3)).toBe('Par.');
    expect(parLabel(4, 3)).toBe('Bogey.');
  });

  it('nivå 94 har alle 9 hullene, køllestativ, velkomstbue, dam med trebro og alle 9 golfballene nås til fots', () => {
    const z94 = makeZone({ index: 93, letter: 93 });
    const { level } = z94;
    const lanes = level.objects.filter((o) => o.id === 'golflane' || o.id === 'golfmill');
    const balls = level.objects.filter((o) => o.id === 'golfball');
    expect(lanes).toHaveLength(9);
    expect(balls).toHaveLength(9);
    expect(level.objects.some((o) => o.id === 'golfrack')).toBe(true);
    expect(level.objects.some((o) => o.id === 'golfarch')).toBe(true);
    expect(level.objects.some((o) => o.id === 'golfclubhouse')).toBe(true);
    expect(level.tiles.includes(2)).toBe(false); // ingen ballbinge (TILE.WATER) i minigolfparken
    expect(level.objects.some((o) => o.id === 'golfpergola')).toBe(true);
    expect(level.objects.some((o) => o.id === 'golfplanter')).toBe(true);
    expect(level.finish.includes(FINISH.LAWN)).toBe(false); // varmt flisgulv, ikke flatt kunstgress
    for (const o of level.objects) expect(objectFits(level, o), `${o.id} ${o.x},${o.z}`).toBe(true);

    const reach = walkReach(level, SEAM.S / 2 + 1.5, z94.entry + 1.5);
    for (const b of balls) expect(reach[b.z * level.w + b.x], `golfball ${b.x},${b.z}`).toBe(1);
    const goal = [level.w - SEAM.S, z94.exit + 1];
    expect(reach[goal[1] * level.w + goal[0]]).toBe(1);
  });
});
