import { describe, expect, it } from 'vitest';
import { LETTERS, LETTER, pinLetter, pickedLetters, withLetter, letterText } from '../src/gen/letters.js';
import { makeZone, SEAM, seamWest, zoneBase } from '../src/gen/zones.js';
import { recordNoclip } from '../src/gen/noclip.js';
import { reachableCells } from '../src/gen/tapes.js';
import { objectFits, objectPose, OBJECTS } from '../src/core/objects.js';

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
    expect(LETTERS[87]).toMatch(/door/); // kanten: døren på nivå 100, tolv rom lenger inn
    expect(LETTERS[87]).toMatch(/twelve rooms/);
    expect(LETTERS[99]).toMatch(/door at the end of this corridor/);
    for (const n of [88, 90, 93, 97, 98]) expect(LETTERS[n], `letter ${n + 1}`).not.toMatch(/square/); // døren, ikke firkanten
  });
});

describe('brevene i Noclip: hvilket og hvor', () => {
  it('brev nr. n henger på nivå n, på veggen i gangen inn, så nær at man kan ta den ned fra midt i gangen', () => {
    for (const index of [1, 2, 3, 5, 10, 20]) {
      const zone = makeZone({ index, letter: index });
      const { level, entry } = zone;
      const letters = level.objects.filter((o) => o.id === LETTER.ID);
      expect(letters, `nivå ${index + 1}`).toHaveLength(1);
      const [o] = letters;
      expect(o.n).toBe(index);
      expect(objectFits(level, o)).toBe(true);
      // I gangen inn, mellom skjøten og åpningen inn i området, på nord- eller sørveggen.
      expect(o.x).toBeGreaterThan(seamWest());
      expect(o.x).toBeLessThan(SEAM.S);
      expect([entry, entry + SEAM.ROWS - 1]).toContain(o.z);
      const p = objectPose(level, o);
      const base = zoneBase(index + 1); // gangene på mezzaninen og utsiktsnivåene ligger høyere (nivå 21: 4,5 m)
      expect(p.y - base, 'i øyehøyde').toBeGreaterThan(1.2);
      expect(p.y + p.h - base).toBeLessThan(1.75);
      expect(Math.hypot(p.x - (o.x + 0.5), p.z - (entry + 1.5)), 'fra midt i gangen').toBeLessThan(LETTER.REACH);
    }
  }, 120000);

  it('i det første området (uten gang inn): på nærmeste vegg fra der man står', () => {
    const { level } = makeZone({ index: 0, letter: 0 });
    const o = level.objects.find((q) => q.id === LETTER.ID);
    expect(o?.n).toBe(0);
    expect(objectFits(level, o)).toBe(true);
    expect(Math.hypot(o.x + 0.5 - level.spawn.x, o.z + 0.5 - level.spawn.z)).toBeLessThan(8);
    expect(reachableCells(level, Math.floor(level.spawn.x), Math.floor(level.spawn.z))[o.z * level.w + o.x]).toBe(1);
  }, 60000);

  it('et brev man har tatt, henger ikke der igjen – men nivået er ellers helt likt', () => {
    const fresh = makeZone({ index: 30, letter: 30 });
    const taken = makeZone({ index: 30, letter: 30, taken: true });
    expect(Array.from(taken.level.tiles)).toEqual(Array.from(fresh.level.tiles));
    expect(taken.level.objects).toEqual(fresh.level.objects.filter((o) => o.id !== LETTER.ID));
    expect(taken.level.objects.some((o) => o.id === 'peachtin')).toBe(true); // tingene fra brevet er der fortsatt
  }, 60000);

  it('er en lapp stiftet på veggen, som man kan ta ned', () => {
    expect(OBJECTS.letter).toMatchObject({ pickup: true, mount: 'wall' });
    const { level, entry } = makeZone({ index: 1 });
    expect(pinLetter(level, 4, { entry: { row: entry, rows: SEAM.ROWS, x0: seamWest() + 1, x1: SEAM.S - 2 } })?.n).toBe(4);
    const first = makeZone({ index: 0 }).level; // uten gang inn: på veggen nærmest der man står
    expect(pinLetter(first, 5, { from: [first.spawn.x, first.spawn.z] })?.n).toBe(5);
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
