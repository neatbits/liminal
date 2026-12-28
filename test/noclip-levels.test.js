import { describe, expect, it } from 'vitest';
import { NOCLIP_LEVELS, LAST_LEVEL, levelSeed, noclipLevel } from '../src/gen/noclip-levels.js';
import { makeZone, SEAM, seamDoorX } from '../src/gen/zones.js';
import { markWall } from '../src/gen/noclip.js';
import { walkReach, openShare } from '../src/gen/zone-paths.js';
import { carriedLevel } from '../src/gen/city-cablecar.js'; // taubanen (91): kabinen bærer en over løpet
import { STORY } from '../src/gen/story.js';
import { LETTERS, LETTER } from '../src/gen/letters.js';
import { VARIANTS } from '../src/gen/variants.js';
import { THEME_IDS } from '../src/core/themes.js';
import { objectFits } from '../src/core/objects.js';
import { DOOR, doorInfo } from '../src/core/doors.js';
import { TILE } from '../src/core/level.js';
import { HALLS_THEME } from '../src/gen/concrete-halls.js';
import { RARE_THEMES_IDS } from '../src/gen/rare-levels.js';
import { SEA_THEME } from '../src/gen/sea.js'; // havet (78) finnes bare i Noclip

describe('de hundre nivåene i Noclip (gen/noclip-levels.js)', () => {
  it('er nøyaktig hundre, ett brev hver, aldri samme tema to ganger på rad, og varianter som finnes', () => {
    expect(LAST_LEVEL).toBe(100);
    expect(NOCLIP_LEVELS).toHaveLength(LETTERS.length);
    expect(noclipLevel(1).theme).toBe('backrooms');
    expect(noclipLevel(101)).toBeNull();
    NOCLIP_LEVELS.forEach((l, i) => {
      // Alle vanlige temaer – og de skjulte: betongsalene (gen/concrete-halls.js) og de sjeldne nivåene (gen/rare-levels.js).
      if (l.theme !== HALLS_THEME && l.theme !== SEA_THEME && l.theme !== 'poolday' && !RARE_THEMES_IDS.includes(l.theme)) expect(THEME_IDS, `nivå ${i + 1}`).toContain(l.theme);
      if (l.variant) expect(VARIANTS[l.theme].map((v) => v.id), `nivå ${i + 1}`).toContain(l.variant);
      if (i) expect(l.theme, `nivå ${i + 1}`).not.toBe(NOCLIP_LEVELS[i - 1].theme);
    });
    expect(new Set(NOCLIP_LEVELS.map((l, i) => levelSeed(i + 1))).size).toBe(100);
  });

  it('passer til historien: stedene brevene beskriver, er der brevene henger', () => {
    const at = (depth) => noclipLevel(depth);
    const first = (theme) => NOCLIP_LEVELS.findIndex((l) => l.theme === theme) + 1;
    // Første gang: «A pool», «I found a hotel», «An airport», «A school», «A basement», «A hospital ward». Senteret og
    // parkeringshuset kan komme tidligere (brevene sier ikke at det er første gang), så de første nivåene blir mer variert.
    const said = { pool: /pool/, hotel: /hotel/, airport: /airport/, school: /school/, basement: /basement/, ward: /hospital/ };
    for (const [theme, depth] of [['pool', 11], ['hotel', 16], ['airport', 25], ['school', 29], ['basement', 35], ['ward', 41]]) {
      expect(first(theme), theme).toBe(depth);
      expect(at(depth).theme, theme).toBe(theme);
      expect(LETTERS[depth - 1].toLowerCase(), theme).toMatch(said[theme]);
    }
    // Ikke mer enn to nivåer i Level 0 blant de fem første.
    expect(NOCLIP_LEVELS.slice(0, 5).filter((l) => l.theme === 'backrooms').length).toBeLessThanOrEqual(2);
    expect(at(14).theme).toBe('office'); // den varme stolen
    expect(at(48).theme).toBe('mall'); // møbelbutikken i et dødt senter
    expect(at(52)).toMatchObject({ theme: 'pool', variant: 'deep' }); // vannet når taket
    expect(at(62).theme).toBe('airport'); // gate 0
    expect(at(72).theme).toBe('playroom'); // barnetegningen
    expect(at(100).theme).toBe('backrooms'); // tilbake i det gule, med døren
    // Betongsalene er med, men sjelden: to ganger, langt fra hverandre (og betongbyen: flyturen og gangbroen).
    expect(NOCLIP_LEVELS.filter((l) => l.theme === HALLS_THEME).map((l) => l.depth)).toEqual([39, 42, 83, 88]); // 39: flyturen over byen (gen/flight.js), 88 gangbroen i byen (gen/city-levels.js)
    expect(NOCLIP_LEVELS.filter((l) => l.theme === 'meadow').map((l) => l.depth)).toEqual([12, 36, 59, 82]); // landskapet (gen/meadow.js)
    // De sjeldne nivåene, én gang hver (ikke trapperommet: det har etasjer), og de nyere bassengene, der brevene passer.
    const at1 = (theme) => NOCLIP_LEVELS.filter((l) => l.theme === theme).map((l) => l.depth);
    expect([at1('cistern'), at1('skybridge'), at1('dunes'), at1('stairwell')]).toEqual([[67], [71], [90], []]);
    expect([at1('atrium'), at1('lot'), at1('whiteout')]).toEqual([[24], [49], [96]]); // der labyrintene i Level 0 og et sykehusnivå var
    expect([at(18).variant, at(74).variant]).toEqual(['lido', 'steam']);
    // Alle bassengene (prestasjonen Every pool) finnes blant de hundre.
    const pools = new Set(NOCLIP_LEVELS.filter((l) => l.theme === 'pool').map((l) => l.variant));
    for (const v of VARIANTS.pool.filter((x) => x.noclip !== false)) expect(pools, v.id).toContain(v.id);
  });

  it('hvert nivå: riktig tema, brevet henger, tingene fra brevet er der, alt passer, og man kommer gjennom til fots', () => {
    for (let index = 0; index < LAST_LEVEL; index++) {
      const zone = makeZone({ index, letter: index });
      const { level } = zone;
      const plan = NOCLIP_LEVELS[index];
      const label = `nivå ${index + 1} (${level.theme}:${level.variant})`;
      expect(level.theme, label).toBe(plan.theme);
      if (plan.variant) expect(level.variant, label).toBe(plan.variant);
      expect(level.objects.filter((o) => o.id === LETTER.ID).map((o) => o.n), label).toEqual([index]);
      for (const item of STORY[index] ?? []) if (item.id) expect(level.objects.some((o) => o.id === item.id), `${label}: ${item.id}`).toBe(true);
      for (const o of level.objects) expect(objectFits(level, o), `${label}: ${o.id} ${o.x},${o.z}`).toBe(true);
      if (!index) markWall(level);
      // Innenfor gangene: der kan det være en krypegang over skjøten (gen/seam-kinds.js crawl), som man må krype gjennom.
      // I gangene, på hver side av krypegangene (x 1–4 og w − 7 … w − 4) – ingenting står der (rett utenfor kan tingene fra brevet stå).
      const from = index ? [SEAM.S / 2 + 1.5, zone.entry + 1.5] : [level.spawn.x, level.spawn.z];
      const goal = [level.w - SEAM.S, zone.exit + 1];
      expect(walkReach(carriedLevel(level), ...from)[goal[1] * level.w + goal[0]], label).toBe(1);
      // Ingenting murt inne av gangene ved kantene (gen/zone-paths.js reconnect); unntak: nivå 55 (poolday) er et visningsgalleri bak glass.
      if (level.theme !== 'poolday') expect(openShare(carriedLevel(level), ...from), `${label}: ikke murt inne`).toBeGreaterThan(0.85);
      expect(zone.last, label).toBe(false); // bare butikken etter nivå 100 er sist (gen/end-store.js)
    }
  }, 300000);

  it('på nivå 100 står en dør i gangen ut, med den høye sittende ved siden av – bak den er butikken', () => {
    const { level, exit, last } = makeZone({ index: 99, letter: 99 });
    expect(last).toBe(false);
    const { x, z } = level.endDoor;
    expect(z).toBe(exit + 1);
    expect(x).toBe(seamDoorX(level, false)); // der døråpningen i gangen er (gen/zones.js corridor)
    expect(level.tiles[z * level.w + x]).toBe(TILE.DOOR);
    expect(doorInfo(level, x, z)?.state).toBe(DOOR.CLOSED); // med dørblad
    expect(doorInfo(level, x, z)?.oneSided).toBe(false); // en vanlig dør: man går gjennom den inn i butikken
    expect(level.tiles[exit * level.w + x]).toBe(TILE.WALL);
    expect(level.tiles[(exit + 2) * level.w + x]).toBe(TILE.WALL);
    const tall = level.objects.find((o) => o.id === 'tallone');
    expect(tall && Math.abs(tall.x - x) <= 3 && Math.abs(tall.z - exit - 1) <= 1).toBe(true);
    // Ingen andre dører til ingensteds i noen av de andre (bare gangene videre).
    const { level: other } = makeZone({ index: 98 });
    for (let i = 0; i < other.tiles.length; i++) if (other.tiles[i] === TILE.DOOR) expect(doorInfo(other, i % other.w, Math.floor(i / other.w))?.oneSided).not.toBe(true);
    expect(SEAM.S).toBeGreaterThan(3);
  }, 60000);

  it('er alltid de samme: samme nivå to ganger gir nøyaktig det samme', () => {
    for (const index of [0, 24, 63]) {
      const a = makeZone({ index, letter: index });
      const b = makeZone({ index, letter: index });
      expect(Array.from(a.level.tiles)).toEqual(Array.from(b.level.tiles));
      expect(a.level.objects).toEqual(b.level.objects);
      expect([a.entry, a.exit]).toEqual([b.entry, b.exit]);
    }
  }, 60000);
});

describe('Level 0 med bakken ned (nivå 1)', () => {
  it('er det første nivået, med den høye enden i vest og gangen ut på gulvet nede', async () => {
    const { makeZone, SEAM } = await import('../src/gen/zones.js');
    const { floorAt } = await import('../src/core/heights.js');
    const { TILE } = await import('../src/core/level.js');
    expect(noclipLevel(1)).toMatchObject({ theme: 'backrooms', layout: 'slope' });
    const zone = makeZone({ index: 0, letter: 1 });
    const l = zone.level;
    expect(l.layout).toBe('slope');
    expect(l.w).toBeGreaterThan(l.h);
    const sx = Math.floor(l.spawn.x), sz = Math.floor(l.spawn.z);
    expect(floorAt(l, sx, sz)).toBeGreaterThan(1.5); // man begynner oppe
    expect(l.spawn.x).toBeLessThan(l.w / 2);
    // Gangen ut og labyrinten nede innenfor den ligger på gulvhøyde 0.
    for (let x = l.w - SEAM.S - 6; x < l.w; x++) {
      for (let z = 0; z < l.h; z++) if (l.tiles[z * l.w + x] === TILE.FLOOR) expect(floorAt(l, x, z), `${x},${z}`).toBe(0);
    }
    expect(l.objects.some((o) => o.id === 'letter')).toBe(true);
    expect(l.gate).toBeUndefined(); // åpen overgang (gen/noclip-gates.js)
  });
});
