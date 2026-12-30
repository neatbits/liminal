import { describe, expect, it } from 'vitest';
import { TILE, LIGHT } from '../src/core/level.js';
import { objectFits, OBJECTS } from '../src/core/objects.js';
import { THEME_IDS, getTheme } from '../src/core/themes.js';
import { canHoldWindow } from '../src/core/windows.js';
import { reachableCells } from '../src/gen/tapes.js';
import { generateLevel } from '../src/gen/index.js';
import { nextLevel } from '../src/gen/endless.js';
import { mulberry32 } from '../src/core/rng.js';
import { NOCLIP, STORE_ORIGIN, STORE_SIZE, storeLevel, storeReturn, markWall, againstMark, enteredMark, portalExit, noclipMood, recordNoclip, noclipResume, withResume, noclipGrime, NOCLIP_GRIME, noclipChanges, noclipBlackouts, NOCLIP_DARK, NOCLIP_NIGHTMARE, noclipLook, noclipBlackoutTimes } from '../src/gen/noclip.js';
import { FINISH } from '../src/core/finishes.js';
import { moveCircle } from '../src/world/collision.js';
import { EVENTS } from '../src/gen/noclip-events.js';
import { MOODS, moodLevel } from '../src/gen/moods.js';
import { LAST_LEVEL } from '../src/gen/noclip-levels.js';
import { makeZone } from '../src/gen/zones.js';

describe('butikken i Noclip', () => {
  const store = storeLevel();

  it('er en vanlig møbelbutikk: møbler, en kasse, dagslys og et lager fullt av møbler', () => {
    const ids = store.objects.map((o) => o.id);
    expect(ids).toEqual(expect.arrayContaining(['sofa', 'double_bed', 'table', 'counter', 'register', 'cashier', 'toilet', 'sink']));
    expect(ids).not.toContain('shelf');
    const storeroom = store.objects.filter((o) => o.z > 16 && o.x > 7);
    expect(storeroom.length).toBeGreaterThan(30);
    expect(store.sky).toBe('day');
    expect(store.meta.some((m, i) => store.tiles[i] === TILE.WALL && m & 1)).toBe(true); // vinduer
    expect(store.lights.some(Boolean)).toBe(true);
  });

  it('har teppe under utstillingene, butikkgulv på lageret og asfalt/plen ute rundt hele bygget', () => {
    const at = (x, z) => store.finish[z * store.w + x];
    const { x: ox, z: oz } = STORE_ORIGIN;
    for (const id of ['sofa', 'double_bed', 'classicsofa']) {
      const o = store.objects.find((p) => p.id === id && p.z > oz && p.z < oz + STORE_SIZE.back);
      expect(at(o.x, o.z), id).toBe(FINISH.TILES);
    }
    expect(at(Math.floor(store.spawn.x), Math.floor(store.spawn.z))).toBe(FINISH.ASPHALT);
    // Inne på lageret: bare vanlig butikkgulv (ingen tepper).
    for (let z = oz + STORE_SIZE.back + 1; z <= oz + STORE_SIZE.h - 2; z++) {
      for (let x = ox + 1; x <= ox + STORE_SIZE.w - 2; x++) expect(at(x, z)).toBe(FINISH.THEME);
    }
    expect(getTheme('store').tiles.floor.tex).toMatch(/carpet/i);
  });

  it('alt står der det får plass, og hele uteområdet rundt bygget, butikken og lageret kan nås', () => {
    for (const o of store.objects) expect(objectFits(store, o), `${o.id} ${o.x},${o.z}`).toBe(true);
    const reach = reachableCells(store, store.spawn.x, store.spawn.z);
    const { x, z } = store.noclip;
    expect(reach[z * store.w + x]).toBe(1);
    // Kan gå hele runden rundt bygget (foran, vest, øst og rett bak lagerveggen).
    const { x: ox, z: oz } = STORE_ORIGIN;
    for (const [tx, tz] of [[ox - 2, oz + 12], [ox + STORE_SIZE.w + 1, oz + 12], [ox + 20, oz + STORE_SIZE.h + 2]]) {
      expect(reach[tz * store.w + tx], `${tx},${tz}`).toBe(1);
    }
  });

  it('firkanten står på lagerveggen, foran en ekte vegg', () => {
    const { x, z, dx, dz } = store.noclip;
    expect(store.tiles[(z + dz) * store.w + x + dx]).toBe(TILE.WALL);
    expect(store.objects.some((o) => o.id === NOCLIP.MARK && o.x === x && o.z === z)).toBe(true);
    expect(OBJECTS[NOCLIP.MARK].mount).toBe('wall');
    expect(store.finish[z * store.w + x]).toBe(0); // samme vegger og gulv som butikken, ikke betong
    expect(store.objects.some((o) => o.x === x && o.z === z - 1 && o.id !== NOCLIP.MARK)).toBe(false); // fritt foran
  });

  it('temaet er skjult: man havner aldri i butikken gjennom en dør', () => {
    expect(getTheme('store').id).toBe('store');
    expect(THEME_IDS).not.toContain('store');
  });
});

describe('veggen man går gjennom', () => {
  const mark = { x: 5, z: 5, dx: 0, dz: 1 }; // veggen er i z = 6, flaten i z = 6
  const facing = Math.PI; // blikket mot +z

  it('virker når man står helt inntil og ser mot den', () => {
    expect(againstMark(mark, { x: 5.5, z: 5.7, yaw: facing })).toBe(true);
  });

  it('ikke fra avstand, ikke ved siden av, og ikke med ryggen til', () => {
    expect(againstMark(mark, { x: 5.5, z: 5.0, yaw: facing })).toBe(false);
    expect(againstMark(mark, { x: 6.5, z: 5.7, yaw: facing })).toBe(false);
    expect(againstMark(mark, { x: 5.5, z: 5.7, yaw: 0 })).toBe(false);
    expect(againstMark(null, { x: 5.5, z: 5.7, yaw: facing })).toBe(false);
  });

  it('i butikken kommer man tilbake foran firkanten, med ryggen mot den', () => {
    const store = storeLevel();
    const back = storeReturn(store);
    expect(againstMark(store.noclip, { x: back.x, z: back.z, yaw: back.a })).toBe(false);
    const { dx, dz } = store.noclip;
    expect(-Math.sin(back.a) * dx - Math.cos(back.a) * dz).toBeLessThan(-0.9); // blikket bort fra veggen
    expect(store.tiles[Math.floor(back.z) * store.w + Math.floor(back.x)]).toBe(TILE.FLOOR);
  });

  it('åpen ramme lar spilleren gå rett inn i veggen innenfor rammen, men stopper utenfor og når den er stengt', () => {
    const store = storeLevel();
    store.objects = store.objects.filter((o) => o.id !== 'campkit');
    const { x: mx, z: mz } = store.noclip;
    // Stengt (noclipOpen ikke satt): stopper 0,28 m foran veggflaten z = mz + 1.
    let [px, pz] = moveCircle(store, mx + 0.5, mz + 0.5, 0, 0.8, 0.28);
    expect(pz).toBeLessThan(mz + 0.75);
    expect(enteredMark(store.noclip, { x: px, z: pz })).toBe(false);
    // Åpen (campingsett tatt): sklir rett inn til veggflaten innenfor rammen og utløser overgang.
    store.noclipOpen = true;
    [px, pz] = moveCircle(store, mx + 0.5, mz + 0.5, 0, 0.45, 0.28);
    expect(pz).toBeGreaterThan(mz + 0.91);
    expect(enteredMark(store.noclip, { x: px, z: pz })).toBe(true);
    // Utenfor rammen (nabovegruten): fortsatt helt solid.
    const [, sideZ] = moveCircle(store, mx + 1.5, mz + 0.5, 0, 0.8, 0.28);
    expect(sideZ).toBeLessThan(mz + 0.75);
    // Utgangen på andre siden peker bort fra den nye veggen og bevarer sideposisjon og fart.
    const target = { x: 10, z: 10, dx: -1, dz: 0 };
    const exit = portalExit(store.noclip, target, { x: mx + 0.55, z: mz + 0.95, yaw: Math.PI, pitch: 0.1, vx: 0, vz: 1.5 });
    expect(exit.x).toBeCloseTo(10.24, 2);
    expect(exit.vx).toBeGreaterThan(1.4);
    expect(exit.pitch).toBeCloseTo(0.1, 4);
  });
});

describe('innover', () => {
  it('det første nivået er Level 0, med en firkant tilbake rett ved der man kommer inn', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { level } = nextLevel(1, 'store', mulberry32(seed), { corridor: 0.5 }, 1, 'backrooms');
      expect(level.theme).toBe('backrooms');
      expect(markWall(level)).toBe(true);
      const { x, z, dx, dz } = level.noclip;
      expect(level.tiles[(z + dz) * level.w + x + dx]).toBe(TILE.WALL);
      expect(Math.hypot(level.spawn.x - x - 0.5, level.spawn.z - z - 0.5)).toBeLessThan(0.5);
      expect(againstMark(level.noclip, { x: level.spawn.x, z: level.spawn.z, yaw: level.spawn.a })).toBe(false); // ryggen til
      for (const o of level.objects.filter((q) => q.id === NOCLIP.MARK)) expect(objectFits(level, o)).toBe(true);
    }
  });

  it('det blir rarere innover, men skikkelsen tar deg aldri', () => {
    const moods = [1, 2, 3, 6, 10, 15, 40].map(noclipMood);
    expect(moods[0]).toBe('normal'); // helt vanlig ved butikken
    expect(new Set(moods).size).toBeGreaterThan(2);
    for (const m of moods) expect(MOODS[m].monster).not.toBe('hunt');
  });

  it('Nightmare: de samme nivåene som Uncanny, men fra nivå 21 jakter skikkelsen, med sjeldnere strømbrudd enn ellers', () => {
    const { FROM, blackout } = NOCLIP_NIGHTMARE;
    expect(FROM).toBe(NOCLIP_DARK.BLACKOUTS); // når brevene forteller om strømbruddene og skikkelsen
    expect([1, 6, 13, FROM - 1].map((d) => noclipLook(d, 'nightmare'))).toEqual([1, 6, 13, FROM - 1].map((d) => noclipMood(d)));
    expect([FROM, 50, LAST_LEVEL].map((d) => noclipLook(d, 'nightmare'))).toEqual(['nightmare', 'nightmare', 'nightmare']);
    expect(MOODS[noclipLook(FROM, 'nightmare')].monster).toBe('hunt');
    expect(MOODS[noclipLook(FROM, 'nightmare')].chase).toBeTruthy();
    // Uten Nightmare: som før, og skikkelsen tar deg aldri.
    for (const cap of ['normal', 'liminal', 'abandoned', 'uncanny']) for (const d of [1, 21, 60]) expect(noclipLook(d, cap)).toBe(noclipMood(d, cap));
    expect(noclipBlackouts(FROM, 'nightmare')).toBe(true);
    expect(noclipBlackoutTimes('nightmare', MOODS.nightmare.blackout)).toBe(blackout);
    expect(blackout.every[0]).toBeGreaterThan(MOODS.nightmare.blackout.every[0]);
    expect(noclipBlackoutTimes('uncanny', MOODS.uncanny.blackout)).toBe(MOODS.uncanny.blackout);
  });

  it('mørket kommer gradvis: ingen strømbrudd før brev 21, ingen mørke deler de første nivåene, færre døde lys først', () => {
    expect(noclipBlackouts(NOCLIP_DARK.BLACKOUTS - 1, 'uncanny')).toBe(false);
    expect(noclipBlackouts(NOCLIP_DARK.BLACKOUTS, 'uncanny')).toBe(true);
    expect(noclipChanges(NOCLIP_DARK.ZONES - 1).dark).toBe(false);
    expect(noclipChanges(NOCLIP_DARK.ZONES).dark).toBe(true);
    expect(noclipChanges(NOCLIP_DARK.BROKEN[0]).broken).toBe(0.5);
    expect(noclipChanges(NOCLIP_DARK.BROKEN[1]).broken).toBe(1);
    // Level 0 i Liminal (nivå 8) fikk før en fjerdedel av gulvet helt mørkt (temaets mørke deler).
    const { level } = makeZone({ index: 7 });
    const lamps = [...level.lights].filter((v) => v !== LIGHT.NONE);
    expect(lamps.filter((v) => v === LIGHT.BROKEN).length / lamps.length).toBeLessThan(0.1);
  }, 30000);

  it('stemningen man velger, gjør det tekstene på Noclip-siden sier: hvert trinn legger noe til', () => {
    // Strømbrudd langt inne: ikke i Normal (har ingen) eller Liminal (lyset står på), men i Abandoned og Uncanny.
    const cuts = (cap) => { const m = noclipMood(40, cap); return noclipBlackouts(40, m) && !!MOODS[m].blackout; };
    expect(['normal', 'liminal', 'abandoned', 'uncanny'].map(cuts)).toEqual([false, false, true, true]);
    // Abandoned beholder rommene som ikke stemmer fra Liminal, og Uncanny beholder døde lys i klynger fra Abandoned.
    expect(noclipChanges(15, 'abandoned').wrong).toBe('subtle');
    expect(noclipChanges(15, 'liminal').wrong).toBeUndefined();
    expect(noclipChanges(21, 'uncanny').broken).toBeGreaterThan(3);
    expect(noclipChanges(21, 'uncanny').patches).toBe(true);
    expect(EVENTS.silhouette).toEqual({ from: 21, moods: ['uncanny'] });
    expect(moodLevel(storeLevel(), 'normal', mulberry32(1))).toBeNull();
    expect(moodLevel(storeLevel(), 'normal', mulberry32(1), { wrong: 'subtle' })).not.toBeNull();
  });

  it('moodLevel: uten mørke deler, og med færre døde lys', () => {
    const base = generateLevel({ theme: 'backrooms', w: 40, h: 30, seed: 7 });
    const count = (lights) => [...lights].filter((v) => v === LIGHT.BROKEN).length;
    const broken = (o) => count(moodLevel(base, 'abandoned', mulberry32(3), o).lights);
    expect(broken({ broken: 0.5, dark: false })).toBeLessThan(broken({}));
    expect(broken({ broken: 0, dark: false })).toBeLessThanOrEqual(count(base.lights)); // bare de som var døde fra før (krypeganger tar noen)
  });

  it('rekorden er det lengste man har kommet', () => {
    const a = recordNoclip({}, { depth: 4, distance: 312.4 });
    expect(recordNoclip(a, { depth: 2, distance: 80 })).toEqual({ runs: 2, bestDepth: 4, bestDistance: 312 });
  });

  it('turen man kan fortsette, lagres sammen med rekordene og brevene, og ødelagte lagringer avvises', () => {
    const resume = { zone: 3, distance: 412.6 };
    const records = withResume({ runs: 2, bestDepth: 5, letters: [0, 1] }, resume);
    expect(noclipResume(records)).toEqual({ zone: 3, distance: 413, maps: {} }); // nivåene er faste: nummeret er nok
    expect(recordNoclip(records, { depth: 4, distance: 10 }).resume).toEqual(resume); // følger med rekorden
    expect(withResume(records, null)).toEqual({ runs: 2, bestDepth: 5, letters: [0, 1] });
    expect(noclipResume({})).toBeNull();
    expect(noclipResume({ resume: { ...resume, zone: 1.5 } })).toBeNull();
    expect(noclipResume({ resume: { ...resume, zone: 100 } })).toBeNull(); // bare de hundre nivåene
    expect(noclipResume({ resume: { zone: 0 } })).toEqual({ zone: 0, distance: 0, maps: {} });
    // En tur lagret før nivåene ble faste (med frø og temaer), fortsetter på samme nivå.
    expect(noclipResume({ resume: { seed: 12345, zone: 3, themes: ['backrooms', 'office', 'pool'], distance: 50 } })).toEqual({ zone: 3, distance: 50, maps: {} });
    // Kartet (det man har sett per område) følger med; feil nøkler og verdier tas bort.
    expect(noclipResume({ resume: { zone: 2, maps: { 0: '3.4', 2: 'a', x: '1', 150: '1', 1: 7 } } }).maps).toEqual({ 0: '3.4', 2: 'a' });
  });
  it('er ren til og med nivå 25, deretter er omtrent hvert tredje nivå skittent – likt hver gang', () => {
    for (let depth = 1; depth <= NOCLIP_GRIME.FROM; depth++) expect(noclipGrime(depth, 12345)).toBe(0);
    let dirty = 0;
    for (let seed = 1; seed <= 200; seed++) {
      for (let depth = 26; depth <= 35; depth++) {
        const g = noclipGrime(depth, seed);
        expect(g).toBe(noclipGrime(depth, seed));
        if (g) {
          dirty++;
          expect(g).toBeGreaterThanOrEqual(NOCLIP_GRIME.LEVEL[0]);
          expect(g).toBeLessThanOrEqual(NOCLIP_GRIME.LEVEL[1]);
        }
      }
    }
    expect(dirty / 2000).toBeGreaterThan(NOCLIP_GRIME.SHARE - 0.05);
    expect(dirty / 2000).toBeLessThan(NOCLIP_GRIME.SHARE + 0.05);
  });

  it('nivåer som ikke er tvunget, velges som før', () => {
    const a = nextLevel(3, 'office', mulberry32(9));
    const b = nextLevel(3, 'office', mulberry32(9), undefined, 1, null);
    expect(a.level.theme).toBe(b.level.theme);
    expect(generateLevel).toBeTypeOf('function');
  });
});
