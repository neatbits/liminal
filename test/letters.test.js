import { describe, expect, it } from 'vitest';
import { LETTERS, LETTER, nextLetter, placeLetter, pickedLetters, withLetter, letterText } from '../src/gen/letters.js';
import { makeZone, SEAM } from '../src/gen/zones.js';
import { recordNoclip } from '../src/gen/noclip.js';
import { reachableCells } from '../src/gen/tapes.js';
import { objectFits, OBJECTS } from '../src/core/objects.js';
import { mulberry32 } from '../src/core/rng.js';

describe('brevene i Noclip: tekstene', () => {
  it('er hundre korte, ulike brev på engelsk', () => {
    expect(LETTERS).toHaveLength(100);
    expect(new Set(LETTERS).size).toBe(100);
    for (const [i, text] of LETTERS.entries()) {
      expect(text.trim().length, `letter ${i + 1}`).toBeGreaterThan(40);
      expect(text.length, `letter ${i + 1} fits on the sheet`).toBeLessThan(420);
      expect(text, `letter ${i + 1}`).not.toMatch(/[æøåÆØÅ]/);
    }
    expect(letterText(0)).toBe(LETTERS[0]);
    expect(letterText(100)).toBe('');
  });

  it('henger sammen: tallene i teksten stemmer med rekkefølgen, og det siste er til den som har plukket opp alle', () => {
    expect(LETTERS[11]).toMatch(/This is twelve/);
    for (const [n, word] of [[20, 'Twenty'], [30, 'Thirty'], [40, 'Forty'], [50, 'Fifty'], [60, 'Sixty'], [70, 'Seventy'], [80, 'Eighty'], [90, 'Ninety']]) {
      expect(LETTERS[n - 1], `letter ${n}`).toMatch(word);
    }
    expect(LETTERS[32]).toMatch(/number 31/); // svarer på brev 31
    expect(LETTERS[42]).toMatch(/41/);
    expect(LETTERS[99]).toMatch(/all hundred/);
  });
});

describe('brevene i Noclip: hvilket og hvor', () => {
  const none = new Set();

  it('kommer i rekkefølge, hopper over det man har eller som ligger ute, og er sjeldne', () => {
    expect(nextLetter(() => 0.99, { picked: none, placed: none, first: true })).toBe(0); // det første ligger alltid i det første området
    expect(nextLetter(() => 0.99, { picked: new Set([0]), placed: none, first: true })).toBeNull();
    expect(nextLetter(() => 0, { picked: new Set([0, 1, 3]), placed: new Set([2]) })).toBe(4);
    expect(nextLetter(() => 0, { picked: new Set(LETTERS.keys()), placed: none })).toBeNull();
    const rand = mulberry32(5);
    let got = 0;
    for (let k = 0; k < 2000; k++) if (nextLetter(rand, { picked: new Set([0]), placed: none }) !== null) got++;
    expect(got / 2000).toBeGreaterThan(LETTER.CHANCE - 0.05);
    expect(got / 2000).toBeLessThan(LETTER.CHANCE + 0.05);
  });

  it('ligger på gulvet et stykke inn i området, der man når til fots, utenfor gangene', () => {
    for (const index of [0, 1, 2, 3, 5]) {
      const zone = makeZone({ index, seed: 77, mood: 'liminal', letter: 7 });
      const { level } = zone;
      const letters = level.objects.filter((o) => o.id === LETTER.ID);
      expect(letters, `zone ${index}`).toHaveLength(1);
      const [o] = letters;
      expect(o.n).toBe(7);
      expect(objectFits(level, o)).toBe(true);
      expect(o.x).toBeGreaterThan(SEAM.S);
      expect(o.x).toBeLessThan(level.w - SEAM.S - 1);
      const from = zone.entry !== null ? [1.5, zone.entry + 1.5] : [level.spawn.x, level.spawn.z];
      expect(reachableCells(level, Math.floor(from[0]), Math.floor(from[1]))[o.z * level.w + o.x]).toBe(1);
    }
  }, 60000);

  it('ligger like innenfor, rett etter at man er kommet inn i området, og nær veien videre', () => {
    for (const seed of [77, 78, 79]) {
      for (const [index, n] of [[0, 0], [1, 5], [3, 5]]) {
        const zone = makeZone({ index, seed, mood: 'liminal', letter: n });
        const { level } = zone;
        const o = level.objects.find((q) => q.id === LETTER.ID);
        const from = zone.entry !== null ? [1.5, zone.entry + 1.5] : [level.spawn.x, level.spawn.z];
        const d = Math.hypot(o.x + 0.5 - from[0], o.z + 0.5 - from[1]);
        expect(d, `seed ${seed} zone ${index}`).toBeGreaterThanOrEqual(LETTER.NEAR[0]);
        expect(d, `seed ${seed} zone ${index}`).toBeLessThanOrEqual(LETTER.NEAR[1]);
        // Omveien innom brevet er kort: avstanden langs gulvet fra inngangen via brevet til gangen ut.
        const reach = reachableCells(level, Math.floor(from[0]), Math.floor(from[1]));
        const walk = (sx, sz) => {
          const out = new Int32Array(level.w * level.h).fill(-1);
          const q = [sz * level.w + sx];
          out[q[0]] = 0;
          for (let k = 0; k < q.length; k++) {
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const [x, z] = [(q[k] % level.w) + dx, Math.floor(q[k] / level.w) + dz];
              const j = z * level.w + x;
              if (x >= 0 && z >= 0 && x < level.w && z < level.h && reach[j] && out[j] < 0) { out[j] = out[q[k]] + 1; q.push(j); }
            }
          }
          return out;
        };
        const a = walk(Math.floor(from[0]), Math.floor(from[1]));
        const b = walk(level.w - 2, zone.exit + 1);
        const best = a[(zone.exit + 1) * level.w + level.w - 2];
        expect(a[o.z * level.w + o.x] + b[o.z * level.w + o.x], `seed ${seed} zone ${index}`).toBeLessThanOrEqual(best + LETTER.ROUTE);
      }
    }
  }, 120000);

  it('et område med brev er ellers likt et uten', () => {
    const plain = makeZone({ index: 2, seed: 9, mood: 'abandoned' });
    const withOne = makeZone({ index: 2, seed: 9, mood: 'abandoned', letter: 3 });
    expect(Array.from(withOne.level.tiles)).toEqual(Array.from(plain.level.tiles));
    expect(withOne.level.objects.filter((o) => o.id !== LETTER.ID)).toEqual(plain.level.objects);
    expect(plain.level.objects.some((o) => o.id === LETTER.ID)).toBe(false);
  }, 60000);

  it('er et flatt ark man går over og kan plukke opp', () => {
    expect(OBJECTS.letter.pickup).toBe(true);
    expect(OBJECTS.letter.size[1]).toBeLessThan(0.02);
    const { level, entry } = makeZone({ index: 1, seed: 3, mood: 'liminal' });
    expect(placeLetter(level, mulberry32(1), 4, [1.5, entry + 1.5], SEAM.S + 1)?.n).toBe(4);
  }, 30000);
});

describe('brevene i Noclip: lagret', () => {
  it('husker hvilke man har plukket opp, sortert og uten dubletter, sammen med rekordene', () => {
    let records = recordNoclip({}, { depth: 3, distance: 120 });
    records = withLetter(records, 5);
    records = withLetter(records, 1);
    records = withLetter(records, 5);
    expect(records.letters).toEqual([1, 5]);
    expect([...pickedLetters(records)]).toEqual([1, 5]);
    const next = recordNoclip(records, { depth: 2, distance: 50 });
    expect(next.letters).toEqual([1, 5]); // følger med når rekorden oppdateres
    expect(next.bestDepth).toBe(3);
    expect(pickedLetters({ letters: [2, 'x', -1, 400, 2.5] }).size).toBe(1);
    expect(pickedLetters(undefined).size).toBe(0);
  });
});
