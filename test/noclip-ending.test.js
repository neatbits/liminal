import { describe, expect, it } from 'vitest';
import { ENDING, ENDING_TEXT, endingState, saturdayStore, withEnding } from '../src/gen/noclip-ending.js';
import { storeLevel, recordNoclip, NOCLIP } from '../src/gen/noclip.js';
import { objectFits } from '../src/core/objects.js';
import { LETTERS } from '../src/gen/letters.js';
import { SKIES } from '../src/core/windows.js';
import { TINTS } from '../src/core/tints.js';

describe('slutten på Noclip (gen/noclip-ending.js)', () => {
  it('kommer når man går gjennom døren på nivå 100; har man fullført før, er butikken lørdag også når man begynner', () => {
    expect(endingState({ arrived: true })).toEqual({ saturday: true, ending: true });
    expect(endingState({ arrived: false })).toEqual({ saturday: false, ending: false }); // tilbake gjennom firkanten på nivå 1
    expect(endingState({ arrived: false, finished: 2 })).toEqual({ saturday: true, ending: false }); // ekspeditøren venter ikke igjen
  });

  it('butikken blir lørdag ettermiddag: gyllent lys i vinduene, varmt og litt lysere', () => {
    const store = saturdayStore(storeLevel());
    expect([store.sky, store.tint, store.bright]).toEqual([ENDING.SKY, ENDING.TINT, ENDING.BRIGHT]);
    expect(SKIES).toHaveProperty(ENDING.SKY);
    expect(TINTS).toHaveProperty(ENDING.TINT);
    expect(store.objects.some((o) => o.id === 'cashier')).toBe(true); // butikken man begynner i (den på slutten er tom, gen/end-store.js)
    expect(store.objects.some((o) => o.id === NOCLIP.MARK)).toBe(true); // fullført før: man kan fortsatt gå inn
  });

  it('kommer man gjennom døren, har butikken forandret seg: firkanten er borte, og lampen står på disken', () => {
    const store = saturdayStore(storeLevel(), { changed: true });
    expect(store.objects.some((o) => o.id === NOCLIP.MARK)).toBe(false);
    expect(store.noclip).toBeNull();
    const lamp = store.objects.find((o) => o.id === ENDING.LAMP.id && o.x === ENDING.LAMP.x && o.z === ENDING.LAMP.z);
    expect(objectFits(store, lamp)).toBe(true);
    expect(store.objects.some((o) => o.id === 'counter' && o.x === lamp.x && o.z === lamp.z)).toBe(true); // på disken
  });

  it('lagres som fullført, sammen med rekorden og brevene', () => {
    let records = recordNoclip({ letters: [0, 1] }, { depth: 3, distance: 40 });
    records = withEnding(records);
    expect(records).toMatchObject({ finished: 1, letters: [0, 1], bestDepth: 3 });
    expect(withEnding(records).finished).toBe(2);
    expect(recordNoclip(records, { depth: 1 }).finished).toBe(1); // følger med når rekorden oppdateres
  });

  it('teksten er på engelsk og svarer brev 99 (tom butikk: vent ved lampene) og 100 (døren)', () => {
    const text = ENDING_TEXT.join(' ');
    expect(text).not.toMatch(/[æøå]/i);
    expect(text).toMatch(/wait by the lamps/); // brev 99: «If the store is empty, wait by the lamps»
    expect(ENDING.WAIT).toBeGreaterThan(1);
    expect(LETTERS[99]).toMatch(/Ellis says hello/);
    expect(LETTERS[99]).toMatch(/door/);
  });
});
