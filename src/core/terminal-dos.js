// MERIDIAN DOS v2.4 — ren kommandotolk for de spillbare 3D CRT-terminalene på PC-er og laptoper.
// Støtter DIR, TYPE/READ, HELP, MANUAL, STATUS, ARCHIVE, FREQ, MAP, PING, WHOAMI, DATE, COLOR, CLS og EXIT,
// pluss kommandohistorikk (↑/↓), rulling (PgUp/PgDn) og Tab-autofullføring. Ren logikk (ingen DOM/Three.js).
import { CITY_ARCHIVE } from '../gen/city-archive.js';
import { CorridorGame } from './dos-corridor.js';
import { RelayGame } from './dos-relay.js';
import { getDosProfile } from './dos-profiles.js';

export const COLS = 52;
export const ROWS = 22;

export const PHOSPHOR = Object.freeze({
  green: { bg: '#06110a', fg: '#8cffad', dim: '#4aa868', hi: '#c9ffd8', glow: 'rgba(60, 255, 130, 0.14)' },
  amber: { bg: '#130c04', fg: '#ffc45c', dim: '#a87830', hi: '#ffe4a8', glow: 'rgba(255, 178, 56, 0.14)' },
  cyan:  { bg: '#051014', fg: '#7cf0ff', dim: '#3f96a6', hi: '#ccfaff', glow: 'rgba(80, 225, 255, 0.14)' },
});

const MANUAL_TEXT = [
  'MERIDIAN DOS v2.4 — COMMAND REFERENCE MANUAL',
  '====================================================',
  '  HELP            Short command summary',
  '  MANUAL          Display this command manual',
  '  DIR             List files on drive C:',
  '  TYPE <file>     Read a file (or READ <file>)',
  '                  Tip: type a filename directly too',
  '  STATUS          Live telemetry for this node',
  '  ARCHIVE         Show Meridian Archive progress',
  '  FREQ            Shortwave radio & terminal nodes',
  '  MAP             ASCII sector map & nearest nodes',
  '  COLOR <name>    Phosphor: GREEN, AMBER, or CYAN',
  '  CORRIDOR        Play CORRIDOR.EXE (ASCII maze)',
  '  RELAY           Play RELAY.EXE (DOS grid snake)',
  '  PING / WHOAMI   Relay check & municipal identity',
  '  CLS / EXIT      Clear screen or leave monitor',
  '',
  'KEYS:  UP/DOWN = History   PgUp/PgDn = Scroll',
  '       TAB = Autocomplete  ESC = Leave monitor',
];

const FREQ_TEXT = [
  'MONITORED SHORTWAVE & ARCHIVE NODES',
  '----------------------------------------------------',
  '  91.4 MHz  MERIDIAN WEATHER LOOP (AUTOMATED)',
  '  96.8 MHz  NUMBER STATION 0-4-7 (ARCHIVE LEVELS)',
  ' 101.2 MHz  LINE 0 TRANSIT DISPATCH',
  ' 106.5 MHz  ANCHOR STORE PA CARRIER',
  '',
  'ACTIVE MERIDIAN CRT TERMINALS:',
  '  #01  LEVEL 40  OBSERVATION TOWER',
  '  #02  LEVEL 43  CIVIC GALLERY',
  '  #05  LEVEL 79  AVENUE DISPATCH',
  '  #00  LEVEL 98  PENTHOUSE (APPENDIX H)',
];

const COMMANDS = ['HELP', 'MANUAL', 'DIR', 'TYPE', 'READ', 'STATUS', 'ARCHIVE', 'FREQ', 'MAP', 'COLOR', 'CORRIDOR', 'RELAY', 'PING', 'WHOAMI', 'VER', 'DATE', 'ECHO', 'CLS', 'EXIT'];

function wrapLine(text, width = COLS) {
  const s = String(text ?? '');
  if (s.length <= width) return [s];
  const out = [];
  let rest = s;
  while (rest.length > width) {
    let cut = rest.lastIndexOf(' ', width);
    if (cut <= 0) cut = width;
    out.push(rest.slice(0, cut));
    rest = rest.slice(cut).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

/** Bygger filsystemet på denne terminalen (by-arkivfil hvis på nivå 40/43/79/98, ellers lokal node-logg). */
function buildFiles({ record, depth, themeName, lightCount, foundIds, profile }) {
  const n = String(depth || 0).padStart(2, '0');
  return {
    ...(profile?.files ?? {}),
    ...(record ? { [`${record.code.replace('-', '_')}.LOG`]: {
      size: 640 + record.body.length, date: record.date, isArchive: true,
      lines: [
        `MERIDIAN ARCHIVE // ${record.code} (${record.date})`,
        `SECTOR:  ${record.sector.toUpperCase()}`,
        `SUBJECT: ${record.title.toUpperCase()}`,
        '----------------------------------------------------',
        record.body, '', `[FIELD NOTE] ${record.note}`,
      ],
    } } : { 'LOCAL.LOG': {
      size: 412, date: '1989-04-18',
      lines: [
        `FACILITY NODE // LEVEL ${n} (${(themeName || 'SECTOR 0').toUpperCase()})`,
        '----------------------------------------------------',
        'BALLAST CHECK ...... OK (60 HZ HUM NOMINAL)',
        'OCCUPANCY SENSOR ... 0 REGISTERED / 1 UNLOGGED',
        'VENTILATION LOOP ... CONTINUOUS (NO INTAKE)', '',
        'MEMO: Do not reset the breaker panel if lights dim',
        'in pairs. Prototype IV balances load automatically.',
      ],
    } }),
    'MANUAL.TXT': { size: 924, date: '1984-04-12', lines: MANUAL_TEXT },
    'STATUS.SYS': {
      size: 288, date: '1991-09-01',
      lines: [
        'MERIDIAN MUNICIPAL GRID TELEMETRY',
        '----------------------------------------------------',
        `ACTIVE NODE ........ LEVEL ${n} (${(themeName || 'UNKNOWN').toUpperCase()})`,
        `CEILING FIXTURES ... ${lightCount ?? 0} ONLINE`,
        `MUNICIPAL ARCHIVE .. ${foundIds.size} / ${CITY_ARCHIVE.length} RECOVERED`,
        `UV FILTER .......... ${foundIds.size >= CITY_ARCHIVE.length ? 'UNLOCKED (PRESS U)' : 'LOCKED (NEED 12/12)'}`,
        'PERIMETER GATES .... WELDED SHUT (1989-10-30)',
        'ORIGIN ANCHOR ...... HOME & HOME (LEASE ACTIVE)',
      ],
    },
    'FREQ.DAT': { size: 518, date: '1988-11-02', lines: FREQ_TEXT },
    'CORRIDOR.EXE': { size: 4096, date: '1984-06-08', exec: 'corridor' },
    'RELAY.EXE': { size: 3584, date: '1984-06-08', exec: 'relay' },
  };
}

export class DosSession {
  constructor(ctx = {}) {
    const profile = getDosProfile(ctx.profile);
    this.ctx = {
      record: ctx.record ?? null, depth: ctx.depth ?? 0, themeName: ctx.themeName ?? 'Sector 0',
      lightCount: ctx.lightCount ?? 0, foundIds: new Set(ctx.foundIds ?? []), profile,
      scores: { corridor: ctx.scores?.corridor ?? 1, relay: ctx.scores?.relay ?? 0, stacks: ctx.scores?.stacks ?? 0, sector: ctx.scores?.sector ?? 0 },
      onScore: ctx.onScore ?? null,
    };
    if (this.ctx.record) this.ctx.foundIds.add(this.ctx.record.id);
    this.files = buildFiles(this.ctx);
    this.buffer = []; this.input = ''; this.history = []; this.histIdx = -1; this.scroll = 0;
    this.color = profile?.color ?? 'green'; this.app = null;
    this._boot();
  }

  _boot() {
    const { record, depth, themeName, profile } = this.ctx;
    this.print(`MERIDIAN DOS v2.4  (C) 1984 DEPT. OF MUNICIPAL STUDIES\nNODE: LEVEL ${String(depth).padStart(2, '0')} · ${(profile?.label ?? themeName ?? 'SECTOR 0').toUpperCase()}\n----------------------------------------------------`);
    if (profile?.banner) this.print(`${profile.banner}\n`);
    if (record) {
      const fname = `${record.code.replace('-', '_')}.LOG`;
      this.print(`*** ARCHIVE RECORD RECOVERED: ${record.code} ***\nFILE: ${fname} — ${record.title}\n`);
      for (const line of this.files[fname].lines) this.print(line);
      this.print('');
    }
    const extra = profile?.commands?.length ? `, ${profile.commands.join(' / ')}` : '';
    this.print(`Type HELP, MANUAL, DIR, or play CORRIDOR / RELAY${extra}.\nType EXIT or press ESC to step away from screen.\n`);
  }

  print(text = '') {
    for (const part of String(text).split('\n')) for (const line of wrapLine(part, COLS)) this.buffer.push(line);
    if (this.buffer.length > 260) this.buffer.splice(0, this.buffer.length - 260);
    this.scroll = 0;
  }

  tick(dt) { return this.app ? this.app.tick(dt) : { changed: false }; }

  /** Håndterer én tastaturhendelse; returnerer { exit?, beep?, changed }. */
  key(key, code = '') {
    if (this.app) {
      const res = this.app.key(key, code);
      if (!res.quit) return res;
      this.app = null;
      if (res.summary) this.print(res.summary);
      return { changed: true, beep: 'exit' };
    }
    if (key === 'Enter') return this._submit();
    if (key === 'Backspace') return this.input.length ? ((this.input = this.input.slice(0, -1)), { changed: true, beep: 'key' }) : { changed: false };
    if (key === 'ArrowUp') {
      if (!this.history.length) return { changed: false };
      this.histIdx = this.histIdx < 0 ? this.history.length - 1 : Math.max(0, this.histIdx - 1);
      this.input = this.history[this.histIdx];
      return { changed: true };
    }
    if (key === 'ArrowDown') {
      if (this.histIdx < 0) return { changed: false };
      this.histIdx += 1;
      this.input = this.histIdx >= this.history.length ? ((this.histIdx = -1), '') : this.history[this.histIdx];
      return { changed: true };
    }
    if (key === 'PageUp') return ((this.scroll = Math.min(Math.max(0, this.buffer.length - (ROWS - 1)), this.scroll + 6)), { changed: true });
    if (key === 'PageDown') return ((this.scroll = Math.max(0, this.scroll - 6)), { changed: true });
    if (key === 'Tab') return this._complete();
    if (key.length === 1 && !/[\x00-\x1f]/.test(key) && this.input.length < COLS - 12) { this.input += key; this.scroll = 0; return { changed: true, beep: 'key' }; }
    return code === 'Escape' ? { exit: true, changed: false } : { changed: false };
  }

  _complete() {
    const up = this.input.toUpperCase();
    const parts = up.split(/\s+/);
    const pool = parts.length <= 1 ? [...COMMANDS, ...(this.ctx.profile?.commands ?? []), ...Object.keys(this.files)] : Object.keys(this.files);
    const prefix = parts.at(-1) ?? '';
    const match = pool.find((x) => x.startsWith(prefix) && x !== prefix);
    if (!match) return { changed: false };
    parts[parts.length - 1] = match;
    this.input = parts.join(' ');
    return { changed: true, beep: 'key' };
  }

  _submit() {
    const raw = this.input.trim();
    this.print(`C:\\SEC0> ${raw}`);
    this.input = '';
    this.histIdx = -1;
    if (!raw) return { changed: true };
    this.history.push(raw);
    return { ...this.run(raw), changed: true, beep: 'enter' };
  }

  /** Kjører én DOS-kommando og returnerer { exit? }. */
  run(raw) {
    const parts = raw.trim().split(/\s+/);
    const cmd = parts[0].toUpperCase();
    const arg = parts.slice(1).join(' ');
    const argUp = arg.toUpperCase();
    if (cmd === 'EXIT' || cmd === 'QUIT' || cmd === 'LOGOUT') return { exit: true };
    if (cmd === 'CLS' || cmd === 'CLEAR') { this.buffer = []; this.scroll = 0; return {}; }
    if (cmd === 'HELP' || cmd === '?') {
      this.print('COMMANDS: DIR, TYPE <file>, MANUAL, STATUS, ARCHIVE,\n          FREQ, MAP, COLOR <green|amber|cyan>, PING,\n          CORRIDOR, RELAY, WHOAMI, DATE, CLS, EXIT.\nTip: type MANUAL for guide, or CORRIDOR / RELAY to play.');
      return {};
    }
    if (cmd === 'MANUAL' || cmd === 'MAN') { for (const l of MANUAL_TEXT) this.print(l); return {}; }
    if (cmd === 'DIR' || cmd === 'LS') {
      this.print(' Volume in drive C is MERIDIAN_SEC0\n Directory of C:\\SEC0\n');
      for (const [name, f] of Object.entries(this.files)) this.print(`  ${name.padEnd(14)} ${String(f.size).padStart(6)} bytes   ${f.date}`);
      this.print(`\n  ${Object.keys(this.files).length} File(s) — type READ <name> to open.`);
      return {};
    }
    if (cmd === 'CORRIDOR' || cmd === 'CORRIDOR.EXE') return this._launch('corridor');
    if (cmd === 'RELAY' || cmd === 'RELAY.EXE' || cmd === 'SNAKE') return this._launch('relay');
    const cleanCmd = cmd.replace(/\.EXE$/, '').toLowerCase();
    if (this.ctx.profile?.games?.[cleanCmd]) return this._launch(cleanCmd);
    if (cmd === 'TYPE' || cmd === 'READ' || cmd === 'CAT' || cmd === 'OPEN') return this._readFile(argUp);
    if (this.files[cmd]) return this.files[cmd].exec ? this._launch(this.files[cmd].exec) : this._readFile(cmd);
    if (cmd === 'STATUS') return this._readFile('STATUS.SYS');
    if (cmd === 'FREQ' || cmd === 'RADIO') return this._readFile('FREQ.DAT');
    if (cmd === 'ARCHIVE') {
      const got = this.ctx.foundIds;
      this.print(`MERIDIAN ARCHIVE (${got.size}/${CITY_ARCHIVE.length} RECOVERED):`);
      for (const r of CITY_ARCHIVE) this.print(` ${got.has(r.id) ? '[OK]' : '[--]'} ${r.code}  L${String(r.depth).padStart(2, '0')}  ${got.has(r.id) ? r.title : `Level ${r.depth} (${r.kind})`}`);
      return {};
    }
    if (cmd === 'MAP' || cmd === 'LOCATE') {
      const d = this.ctx.depth, pct = Math.min(24, Math.max(0, Math.round((d / 100) * 24)));
      const next = CITY_ARCHIVE.find((r) => r.depth >= d && !this.ctx.foundIds.has(r.id));
      this.print(`SECTOR 0 LINEAR GRID  [STORE] -----> [EXIT 100]\n  [00]${'-'.repeat(pct)}*${'-'.repeat(24 - pct)}[100]  YOU: L${String(d).padStart(2, '0')}`);
      this.print(next ? `NEXT UNRECOVERED ARCHIVE: ${next.code} ON LEVEL ${next.depth} (${next.kind.toUpperCase()})` : 'ALL ARCHIVE NODES RECOVERED.');
      return {};
    }
    if (cmd === 'COLOR') {
      const k = argUp.toLowerCase();
      if (PHOSPHOR[k]) { this.color = k; this.print(`CRT PHOSPHOR SET TO ${argUp}.`); }
      else this.print('Usage: COLOR GREEN | AMBER | CYAN');
      return {};
    }
    if (cmd === 'PING') {
      const host = argUp || 'HOME.ANCHOR';
      this.print(`Pinging ${host} with 32 bytes of data:\nReply from ${host}: time<1ms  (loopback confirmed)`);
      return {};
    }
    if (cmd === 'WHOAMI') { this.print('UNLOGGED VISITOR (1 OF 0 REGISTERED RESIDENTS)'); return {}; }
    if (cmd === 'VER') { this.print('MERIDIAN DOS v2.4 · BUILD 1984.04 · SECTOR 0'); return {}; }
    if (cmd === 'DATE' || cmd === 'TIME') { this.print('SAT 1991-09-01  15:00:00  (CLOCK HELD)'); return {}; }
    if (cmd === 'ECHO') { this.print(arg); return {}; }
    this.print(`Bad command or file name: "${cmd}". Type HELP or MANUAL.`);
    return {};
  }

  _launch(kind) {
    const Cls = this.ctx.profile?.games?.[kind] ?? (kind === 'corridor' ? CorridorGame : RelayGame);
    this.app = new Cls({
      best: this.ctx.scores[kind],
      onBest: (v) => { this.ctx.scores[kind] = v; this.ctx.onScore?.(kind, v); },
    });
    return { beep: 'start' };
  }

  _readFile(name) {
    if (!name) { this.print('Usage: TYPE <filename>  (run DIR to list files)'); return {}; }
    const key = Object.keys(this.files).find((k) => k === name || k.startsWith(name));
    if (!key) { this.print(`File not found: ${name}`); return {}; }
    if (this.files[key].exec) { this.print(`${key} is an executable program — run ${key.replace('.EXE', '')}.`); return {}; }
    for (const l of this.files[key].lines) this.print(l);
    return {};
  }

  /** Returnerer de synlige tekstlinjene på skjermen (eller aktivt DOS-minispill). */
  viewLines() {
    if (this.app) return this.app.render();
    const maxHist = ROWS - 1;
    const end = Math.max(0, this.buffer.length - this.scroll);
    const start = Math.max(0, end - maxHist);
    const slice = this.buffer.slice(start, end);
    return { lines: slice, prompt: `C:\\SEC0> ${this.input}`, scrolled: this.scroll > 0 };
  }
}
