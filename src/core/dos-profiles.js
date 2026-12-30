// Unike PC-profiler for utvalgte Noclip-nivåer (L21 Library, L85 Office):
// gir hver maskin sin egen fosforfarge, eksklusive lokale filer og eget eksklusivt 1984 DOS-spill!
// Ren logikk (ingen DOM/Three.js).
import { StacksGame } from './dos-stacks.js';
import { SectorGame } from './dos-sector.js';

export const DOS_PROFILES = Object.freeze({
  library21: {
    label: 'MERIDIAN LIBRARY CATALOG #21',
    promptTag: 'E – use Library catalog terminal (L21)',
    color: 'amber',
    banner: 'LIBRARY TERMINAL #21 // CLOSED STACKS INDEX\nEXCLUSIVE PROGRAM: STACKS.EXE  ·  FILE: CATALOG.TXT',
    files: {
      'CATALOG.TXT': {
        size: 742, date: '1986-11-04',
        lines: [
          'MERIDIAN PUBLIC LIBRARY — OVERDUE LEDGER',
          '----------------------------------------------------',
          'CALL #014.9  "ACOUSTIC STANDARDS FOR EMPTY HALLS"',
          '  BORROWER: A. LIND (CHIEF DRAFTSMAN)  DUE: 1985-03',
          'CALL #720.4  "PROTOTYPE IV — ANNEX DRAWINGS"',
          '  BORROWER: ELLIS                      DUE: 1991-09',
          'CALL #909.0  "SUBURBAN RETAIL CATALOGS, VOL. II"',
          '  BORROWER: JUNE (UNIT 408)            DUE: OVERDUE',
          '',
          'NOTE: Terminal #21 runs STACKS.EXE (type STACKS).',
        ],
      },
      'STACKS.EXE': { size: 5120, date: '1985-02-19', exec: 'stacks' },
    },
    games: { stacks: StacksGame },
    commands: ['STACKS'],
  },
  office85: {
    label: 'MERIDIAN CLERICAL NODE #85',
    promptTag: 'E – use Clerical relay terminal (L85)',
    color: 'cyan',
    banner: 'CLERICAL NODE #85 // EASTERN BALLAST DISPATCH\nEXCLUSIVE PROGRAM: SECTOR.EXE  ·  FILE: MEMO_85.TXT',
    files: {
      'MEMO_85.TXT': {
        size: 688, date: '1990-02-11',
        lines: [
          'INTERNAL MEMO // FLOOR 85 DISPATCH',
          '----------------------------------------------------',
          'TO:   NIGHT SHIFT CLERKS (EAST WING)',
          'SUBJ: BALLAST FAILURE CASCADE PAST BLOCK 80',
          '',
          'Twenty relays tripped overnight between Block 80',
          'and the East Viaduct (Level 88). Do not walk past',
          'the concrete halls without logging dead cells in',
          'SECTOR.EXE first. Three desks were moved again.',
          '',
          'NOTE: Terminal #85 runs SECTOR.EXE (type SECTOR).',
        ],
      },
      'SECTOR.EXE': { size: 4608, date: '1988-07-03', exec: 'sector' },
    },
    games: { sector: SectorGame },
    commands: ['SECTOR'],
  },
});

export function getDosProfile(id) {
  return id ? (DOS_PROFILES[id] ?? null) : null;
}
