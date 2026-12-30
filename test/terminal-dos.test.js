import { describe, it, expect } from 'vitest';
import { DosSession } from '../src/core/terminal-dos.js';
import { CITY_ARCHIVE } from '../src/gen/city-archive.js';

describe('Meridian DOS v2.4 (core/terminal-dos.js)', () => {
  it('viser velkomst, støtter HELP, MANUAL, DIR, TYPE, STATUS, ARCHIVE, COLOR, CLS og EXIT', () => {
    const dos = new DosSession({ record: CITY_ARCHIVE[11], depth: 98, themeName: 'Penthouse', lightCount: 12, foundIds: [1, 2] });
    expect(dos.buffer.join('\n')).toContain('M-12');
    expect(dos.buffer.join(' ')).toContain('HOME & HOME');

    dos.run('DIR');
    expect(dos.buffer.join('\n')).toContain('MANUAL.TXT');
    expect(dos.buffer.join('\n')).toContain('M_12.LOG');

    dos.run('MANUAL');
    expect(dos.buffer.join('\n')).toContain('COMMAND REFERENCE MANUAL');

    dos.run('COLOR AMBER');
    expect(dos.color).toBe('amber');

    dos.run('ARCHIVE');
    expect(dos.buffer.join('\n')).toContain('MERIDIAN ARCHIVE (3/12');

    dos.run('PING');
    expect(dos.buffer.join('\n')).toContain('HOME.ANCHOR');

    dos.run('CLS');
    expect(dos.buffer).toHaveLength(0);

    expect(dos.run('EXIT')).toEqual({ exit: true });
  });

  it('støtter inntasting, Tab-autofullføring, kommandohistorikk og rulling', () => {
    const dos = new DosSession({ depth: 7, themeName: 'Office', lightCount: 8, foundIds: [] });
    for (const ch of 'man') dos.key(ch);
    dos.key('Tab');
    expect(dos.input).toBe('MANUAL');
    dos.key('Enter');
    expect(dos.history).toEqual(['MANUAL']);
    expect(dos.buffer.join('\n')).toContain('COMMAND REFERENCE MANUAL');

    dos.key('PageUp');
    expect(dos.scroll).toBeGreaterThan(0);
    dos.key('PageDown');
    expect(dos.scroll).toBe(0);

    dos.key('ArrowUp');
    expect(dos.input).toBe('MANUAL');
    dos.key('Backspace');
    expect(dos.input).toBe('MANUA');
  });

  it('starter og kjører CORRIDOR.EXE og RELAY.EXE rett inne i MERIDIAN DOS', () => {
    const dos = new DosSession({ depth: 43, themeName: 'Gallery', foundIds: [6] });
    dos.run('DIR');
    expect(dos.buffer.join('\n')).toContain('CORRIDOR.EXE');
    expect(dos.buffer.join('\n')).toContain('RELAY.EXE');

    // CORRIDOR.EXE: start, flytt spilleren og avslutt med Esc tilbake til DOS.
    dos.run('CORRIDOR');
    expect(dos.app).toBeTruthy();
    const v1 = dos.viewLines();
    expect(v1.mode).toBe('app');
    expect(v1.title).toContain('CORRIDOR.EXE');
    expect(v1.rows.map((r) => r.text).join('\n')).toContain('@');
    dos.key('ArrowRight');
    dos.key('Escape', 'Escape');
    expect(dos.app).toBeNull();
    expect(dos.buffer.join('\n')).toContain('CORRIDOR.EXE exited');

    // RELAY.EXE: start, kjør sanntids-ticks, styr og avslutt tilbake til DOS.
    dos.run('RELAY');
    expect(dos.app).toBeTruthy();
    const head0 = [...dos.app.snake[0]];
    dos.tick(0.08); dos.tick(0.08);
    expect(dos.app.snake[0][0]).toBe(head0[0] + 1);
    const vr = dos.viewLines();
    expect(vr.mode).toBe('app');
    expect(vr.rows.map((r) => r.text).join('\n')).toContain('◆');
    dos.key('q');
    expect(dos.app).toBeNull();
  });

  it('gir nivå 21 (Library) og nivå 85 (Office) unike terminaler med eksklusive spill (STACKS.EXE og SECTOR.EXE)', async () => {
    const lib = new DosSession({ depth: 21, profile: 'library21' });
    expect(lib.color).toBe('amber');
    expect(lib.files['CATALOG.TXT']).toBeTruthy();
    expect(lib.files['STACKS.EXE']).toBeTruthy();
    lib.run('STACKS');
    expect(lib.app).toBeTruthy();
    expect(lib.viewLines().title).toContain('STACKS.EXE');
    lib.key('ArrowLeft');
    lib.key('z');
    lib.key('q');
    expect(lib.app).toBeNull();

    const off = new DosSession({ depth: 85, profile: 'office85' });
    expect(off.color).toBe('cyan');
    expect(off.files['MEMO_85.TXT']).toBeTruthy();
    expect(off.files['SECTOR.EXE']).toBeTruthy();
    off.run('SECTOR');
    expect(off.app).toBeTruthy();
    expect(off.viewLines().title).toContain('SECTOR.EXE');
    off.key(' ');
    expect(off.app.open.size).toBeGreaterThan(0);
    off.key('Escape', 'Escape');
    expect(off.app).toBeNull();

    const { makeZone } = await import('../src/gen/zones.js');
    for (const [d, check] of [
      [12, (l) => l.objects.some((o) => o.id === 'gardenlamp')],
      [21, (l) => l.objects.some((o) => o.id === 'pc' && o.dosProfile === 'library21')],
      [36, (l) => l.objects.some((o) => o.id === 'boombox')],
      [49, (l) => l.objects.some((o) => o.moment?.role === 'meter') && l.objects.some((o) => o.id === 'boombox')],
      [50, (l) => l.objects.some((o) => o.moment?.role === 'stacks')],
      [82, (l) => l.objects.some((o) => o.id === 'sheetarmchair')],
      [83, (l) => l.objects.some((o) => o.moment?.role === 'floodlight')],
      [85, (l) => l.objects.some((o) => o.id === 'pc' && o.dosProfile === 'office85')],
    ]) {
      const { level } = makeZone({ index: d - 1 });
      expect(check(level), `Level ${d} enrichment`).toBe(true);
    }
  }, 35000);

  it('alle 5 rommene i STACKS.EXE er matematisk løselige (BFS-verifisert)', async () => {
    const { StacksGame } = await import('../src/core/dos-stacks.js');
    for (let i = 0; i < 5; i++) {
      const g = new StacksGame();
      g._load(i);
      const { walls, goals } = g.st;
      const key = (p, bs) => `${p[0]},${p[1]}|${[...bs].sort().join(';')}`;
      const q = [[g.st.player, new Set(g.st.boxes), 0]];
      const seen = new Set([key(g.st.player, g.st.boxes)]);
      let solved = -1;
      while (q.length && seen.size < 140000) {
        const [p, bs, steps] = q.shift();
        if ([...goals].every((x) => bs.has(x))) { solved = steps; break; }
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          const nx = p[0] + dx, ny = p[1] + dy, nk = `${nx},${ny}`;
          if (walls.has(nk)) continue;
          let nbs = bs;
          if (bs.has(nk)) {
            const bk = `${nx + dx},${ny + dy}`;
            if (walls.has(bk) || bs.has(bk)) continue;
            nbs = new Set(bs); nbs.delete(nk); nbs.add(bk);
          }
          const k = key([nx, ny], nbs);
          if (!seen.has(k)) { seen.add(k); q.push([[nx, ny], nbs, steps + 1]); }
        }
      }
      expect(solved, `STACKS.EXE aisle ${i + 1} must be solvable`).toBeGreaterThan(0);
    }
  });
});
