import { describe, it, expect } from 'vitest';
import { PIECE_AT, ESCALATOR_RUNS, LIFT_RUNS, seamSpec, seamLift, SAME_UNTIL } from '../src/gen/seam-kinds.js';
import { LAYOUTS, flightAt } from '../src/gen/seam-pieces.js';
import { makeZone } from '../src/gen/zones.js';
import { SEAM } from '../src/gen/zone-corridor.js';
import { NOCLIP_LEVELS } from '../src/gen/noclip-levels.js';
import { OBJECTS } from '../src/core/object-catalog.js';
import { TILE } from '../src/core/level.js';
import { ESCALATOR, ESCALATOR_DOWN } from '../src/core/escalators.js';
import { getTheme } from '../src/core/themes.js';
import { isOverlook } from '../src/gen/noclip-overlooks.js';
import { LETTER } from '../src/gen/letters.js';

const S = SEAM.S;
const zone = (depth) => makeZone({ index: depth - 1, letter: depth - 1 });
/** Gjenstandene fra overgang t i et område, i gangens mål (u, v) – likt fra begge sider? */
const piece = (z, t, west) => {
  const [x0, row] = west ? [0, z.entry] : [z.level.w - S, z.exit];
  return z.level.objects.filter((o) => o.seam === t)
    .map((o) => [o.id, o.x - x0 + o.off[0], o.z - row + o.off[1], o.rot, o.v ?? null].map((n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 : n)).join())
    .sort();
};

describe('overgangene med en scene', () => {
  it('står på flate overganger inne, etter de faste, og finnes i katalogen', () => {
    for (const [t, kind] of Object.entries(PIECE_AT).map(([t, k]) => [+t, k])) {
      expect(t).toBeGreaterThanOrEqual(SAME_UNTIL);
      expect(seamLift(t)).toBe(0);
      expect(seamSpec(t, 100)).toMatchObject({ kind, piece: kind });
      const [a, b] = [NOCLIP_LEVELS[t - 1], NOCLIP_LEVELS[t]];
      expect([a, b].some((l) => getTheme(l.theme)?.outdoor)).toBe(false);
      if (kind === 'garage') expect([t, t + 1].some((d) => isOverlook(d) || NOCLIP_LEVELS[d - 1].layout === 'mezzanine')).toBe(false); // krypegang
    }
    const ids = Object.values(LAYOUTS).flatMap((f) => f({ lift: 1, signs: [3, 4] }, 40).concat(f({ lift: -1, signs: [5, 4] }, 40)).map(([id]) => id));
    for (const id of ids) expect(OBJECTS[id], id).toBeTruthy();
  });

  it('hver scene holder seg mellom sperrens kolonne (0) og brevets (7)', () => {
    for (const [name, f] of Object.entries(LAYOUTS)) {
      for (const [id, u, v, rot] of [...f({ lift: 1, signs: [3, 4] }, 40), ...f({ lift: -1, signs: [5, 4] }, 40)]) {
        const [w, , d] = OBJECTS[id].size;
        const half = (rot & 1 ? d : w) / 2;
        expect(u - half, `${name} ${id}`).toBeGreaterThan(name === 'escalator' || name === 'stairwell' || name === 'stage' ? -0.01 : 0.9);
        expect(v, `${name} ${id}`).toBeGreaterThanOrEqual(0);
        expect(v, `${name} ${id}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it('trappene: rulletrapper i to rekker, ellers etasjeskilt som teller feil (3, 4, 4, 4, 5)', () => {
    const runs = LIFT_RUNS.map(([first, n]) => Array.from({ length: n }, (_, j) => seamSpec(first + j, 100)));
    runs.forEach((run, r) => {
      const first = LIFT_RUNS[r][0];
      if (ESCALATOR_RUNS.includes(first)) return run.forEach((s) => expect(s.piece).toBe('escalator'));
      run.forEach((s) => expect(s.piece).toBe('stairwell'));
      const signs = run.map((s) => s.signs);
      for (let j = 1; j < signs.length; j++) expect(signs[j][0]).toBe(signs[j - 1][1]); // det man så øverst, ser man nederst i neste
      expect(signs.some(([a, b]) => a === b)).toBe(true); // og ett sted står det samme tallet i begge ender
    });
    expect(flightAt(0, true)).toBe(0);
    expect(flightAt(3, true)).toBeCloseTo(1.8);
    expect(flightAt(8, false)).toBe(0);
    expect(flightAt(5, false)).toBeCloseTo(1.8);
  });

  it('begge områdene bygger scenen likt, og man kommer gjennom (brevet henger forbi den)', { timeout: 120000 }, () => {
    for (const t of Object.keys(PIECE_AT).map(Number)) {
      const [a, b] = [zone(t), zone(t + 1)];
      const [out, inn] = [piece(a, t, false), piece(b, t, true)];
      expect(out.length, `t=${t}`).toBeGreaterThan(0);
      expect(inn, `t=${t}`).toEqual(out);
      const letter = b.level.objects.find((o) => o.id === LETTER.ID);
      expect(letter?.x, `t=${t}: brevet`).toBe(S - 1);
      if (PIECE_AT[t] === 'garage') {
        for (const [z, x0, row] of [[a, a.level.w - S, a.exit], [b, 0, b.entry]]) {
          for (let r = 0; r < 3; r++) expect(z.level.tiles[(row + r) * z.level.w + x0 + 3]).toBe(TILE.CRAWL);
        }
      }
    }
  });

  it('rulletrappene går av seg selv videre: opp mot øst, eller ned mot øst', { timeout: 60000 }, () => {
    for (const first of ESCALATOR_RUNS) {
      const up = seamLift(first) > 0;
      const z = zone(up ? first : first + 1); // trinnene står på den nederste siden
      const [x0, row] = up ? [z.level.w - S, z.exit] : [0, z.entry];
      const cells = [];
      for (let c = 0; c < S; c++) for (let r = 0; r < 3; r++) cells.push((row + r) * z.level.w + x0 + c);
      const steps = cells.filter((i) => z.level.tiles[i] === TILE.STAIRS);
      expect(steps.length).toBe(9);
      for (const i of steps) {
        expect(z.level.meta[i] & ESCALATOR).toBeTruthy();
        expect(!!(z.level.meta[i] & ESCALATOR_DOWN)).toBe(!up);
      }
    }
  });
});
