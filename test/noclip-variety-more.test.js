import { describe, expect, it } from 'vitest';
import { planRhythm, RHYTHM } from '../src/gen/noclip-rhythm.js';
import { NOCLIP_LEVELS, LAST_LEVEL, OWN_SIZE } from '../src/gen/noclip-levels.js';
import { makeZone, SEAM, seamDoorX } from '../src/gen/zones.js';
import { seamSpec } from '../src/gen/seam-kinds.js';
import { STORY } from '../src/gen/story.js';
import { PHONE_LEVELS, LOCK_LEVELS, THINGS } from '../src/gen/noclip-things.js';
import { reachableCells } from '../src/gen/tapes.js';
import { TILE } from '../src/core/level.js';
import { voidCell } from '../src/core/sky-cells.js';
import { DOOR, doorInfo } from '../src/core/doors.js';
import { ceilingAt } from '../src/core/heights.js';
import { withFact, achievementStats, newAchievements } from '../src/core/achievements.js';

describe('rytmen i de hundre nivåene (gen/noclip-rhythm.js)', () => {
  const plan = planRhythm(LAST_LEVEL);

  it('små, vanlige, store og enorme nivåer, ingen like etter hverandre, og en pustepause etter de enorme', () => {
    const count = (k) => plan.filter((r) => r.size === k).length;
    for (const size of Object.keys(RHYTHM.SIZE)) expect(count(size), size).toBeGreaterThan(5);
    plan.slice(0, RHYTHM.CALM).forEach((r) => expect(r).toEqual({ size: 'medium', density: 'normal' }));
    // Reglene gjelder nivåene slik de blir, med de bevisste unntakene (OWN_SIZE: aulaen på 69, gen/noclip-levels.js).
    const actual = NOCLIP_LEVELS.map((l) => ({ size: l.size, density: l.density }));
    for (let i = 1; i < actual.length; i++) {
      const [a, b] = [actual[i - 1], actual[i]];
      expect(a.size === 'small' && b.size === 'small', `nivå ${i + 1}`).toBe(false);
      expect(['large', 'huge'].includes(a.size) && ['large', 'huge'].includes(b.size), `nivå ${i + 1}`).toBe(false);
      expect(a.density === 'dense' && b.density === 'dense', `nivå ${i + 1}`).toBe(false);
      expect(b.size === 'huge' && b.density === 'dense').toBe(false);
    }
    expect(NOCLIP_LEVELS.every((l, i) => l.size === (OWN_SIZE[l.depth] ?? plan[i].size) && l.density === plan[i].density)).toBe(true);
    expect(Object.keys(OWN_SIZE).length).toBeLessThanOrEqual(2); // unntak, ikke en ny plan
  });

  it('de små nivåene er tydelig mindre enn de enorme', () => {
    // Bare de genererte nivåene: de håndbygde (scenene, craft-rommene, byen) og mezzaninen har sine egne mål.
    const area = (size) => {
      const levels = NOCLIP_LEVELS.filter((l) => l.size === size && !['meadow', 'concrete'].includes(l.theme))
        .map((l) => makeZone({ index: l.depth - 1 }).level)
        .filter((l) => !l.scene && !l.mezzanine && !l.flight)
        .slice(0, 3);
      expect(levels.length, size).toBeGreaterThan(0);
      return levels.reduce((n, l) => n + l.w * l.h, 0) / levels.length;
    };
    expect(area('huge')).toBeGreaterThan(area('small') * 2.5);
  }, 120000);
});

describe('overgangene: en dør man må åpne og en krypegang (gen/seam-kinds.js, gen/zones.js)', () => {
  const find = (kind) => Array.from({ length: LAST_LEVEL - 1 }, (_, k) => k + 1).find((t) => seamSpec(t, LAST_LEVEL).kind === kind);

  it('krypegangen ligger over skjøten på samme sted i begge områdene, og man kommer ellers gjennom', () => {
    const t = find('crawl');
    expect(t).toBeTruthy();
    const before = makeZone({ index: t - 1 });
    const after = makeZone({ index: t });
    for (let k = 0; k < 4; k++) {
      expect(before.level.tiles[(before.exit + 1) * before.level.w + before.level.w - SEAM.S + 1 + k]).toBe(TILE.CRAWL);
      expect(after.level.tiles[(after.entry + 1) * after.level.w + 1 + k]).toBe(TILE.CRAWL);
      expect(after.level.tiles[after.entry * after.level.w + 1 + k]).toBe(TILE.WALL);
    }
  }, 60000);

  // Alle overgangene i Noclip er åpne (gen/zone-corridor.js): døråpningen står der, men uten lukket dørblad.
  it('døråpningen i gangen ut står åpen', () => {
    const t = find('door');
    const { level, exit } = makeZone({ index: t - 1 });
    const x = seamDoorX(level, false);
    expect(level.tiles[(exit + 1) * level.w + x]).toBe(TILE.DOOR);
    expect(doorInfo(level, x, exit + 1)?.state).not.toBe(DOOR.CLOSED);
  }, 60000);
});

describe('den høye der brevene nevner ham (gen/story.js)', () => {
  it('står på nivåene til brev 22, 45, 67 og 84, ikke i gangene, under taket, og blir borte (vanish)', () => {
    const levels = Object.entries(STORY).filter(([, items]) => items.some((i) => i.id === 'tallone')).map(([n]) => +n);
    expect(levels).toEqual([21, 44, 66, 83]);
    for (const n of levels) {
      const { level } = makeZone({ index: n, letter: n });
      const tall = level.objects.find((o) => o.id === 'tallone');
      expect(tall?.vanish, `nivå ${n + 1}`).toBe(true);
      expect(tall.x >= SEAM.S && tall.x < level.w - SEAM.S).toBe(true);
      expect(voidCell(level, tall.z * level.w + tall.x), `nivå ${n + 1}: skal ikke sveve i luft`).toBe(false);
      if (n === 21) expect(level.floors[tall.z * level.w + tall.x], 'nivå 22: må stå på takdekket').toBeGreaterThan(0);
      expect(2.4 * (tall.scale ?? 1)).toBeLessThan(ceilingAt(level, tall.x, tall.z));
    }
  }, 60000);
});

describe('telefonene og de låste dørene (gen/noclip-things.js)', () => {
  it('kommer på faste nivåer, med god avstand, i temaene der det finnes pulter og rom', () => {
    for (const [list, themes] of [[PHONE_LEVELS, THINGS.PHONE_THEMES], [LOCK_LEVELS, THINGS.LOCK_THEMES]]) {
      expect(list.length).toBeGreaterThan(5);
      list.forEach((d, i) => {
        expect(themes).toContain(NOCLIP_LEVELS[d - 1].theme);
        if (i) expect(d - list[i - 1]).toBeGreaterThanOrEqual(THINGS.GAP);
      });
    }
    expect(PHONE_LEVELS.some((d) => LOCK_LEVELS.includes(d))).toBe(false);
  });

  it('hver telefon står, og den låste døren er aldri på veien videre – nøkkelen ligger der man når uten den', () => {
    for (const d of PHONE_LEVELS) expect(makeZone({ index: d - 1 }).level.objects.some((o) => o.id === 'deskphone' && o.ring), `nivå ${d}`).toBe(true);
    for (const d of LOCK_LEVELS) {
      const { level, entry, exit } = makeZone({ index: d - 1 });
      expect(level.locks?.length, `nivå ${d}`).toBe(1);
      const door = level.locks[0];
      const shut = reachableCells(level, SEAM.S + 0.5, entry + 1.5, new Set([door]));
      expect(shut[(exit + 1) * level.w + level.w - SEAM.S - 1], `nivå ${d}: veien videre`).toBe(1);
      const key = level.objects.find((o) => o.id === 'key' && o.opens === door);
      expect(shut[key.z * level.w + key.x], `nivå ${d}: nøkkelen`).toBe(1);
    }
  }, 120000);

  it('svare, låse opp og se bort teller som fakta, og gir prestasjonene', () => {
    let runs = withFact({}, { answered: 1 });
    runs = withFact(runs, { answered: 1, unlocked: 1, vanished: 1 });
    expect(achievementStats(runs)).toMatchObject({ answered: 2, unlocked: 1, vanished: 1 });
    const got = newAchievements(runs).map((a) => a.id);
    for (const id of ['ANSWERED', 'SPARE_KEY', 'IT_ONLY_ARRIVES']) expect(got).toContain(id);
  });

});
