// Offisiell LIMEN-notasjon (LAN) for trekklogg og delbare partier (ren logikk, ingen DOM).
import { BRASS, OBSIDIAN, KIND, LIT, pKind, pFace, rc } from './rules.js';

const FILES = 'abcdefg';
const SYM = {
  [KIND.KEEPER]:   ['K', 'K'],
  [KIND.CORRIDOR]: ['C', 'St'],
  [KIND.MIRROR]:   ['M', 'P'],
  [KIND.SENTINEL]: ['S', 'G'],
};

/** Konverterer ruteindeks 0..48 til koordinat `a1`–`g7`. */
export function sqName(idx) {
  const [r, c] = rc(idx);
  return FILES[c] + (7 - r);
}

/** Formaterer ett utført trekk ut fra stillingen FØR trekket og status ETTER trekket. */
export function formatMove(before, mv, afterStatus) {
  const v = before.board[mv.from];
  const prefix = v ? SYM[pKind(v)][pFace(v) === LIT ? 0 : 1] : '?';
  const sep = mv.swap ? '<>' : mv.cap ? 'x' : '-';
  let suffix = '';
  if (afterStatus?.over) {
    if (afterStatus.reason === 'checkmate') suffix = '#';
    else if (afterStatus.reason === 'threshold') suffix = '◇';
  } else if (afterStatus?.check) {
    suffix = '+';
  }
  return `${prefix}${sqName(mv.from)}${sep}${sqName(mv.to)}${suffix}`;
}

/** Bygger en ren, delbar tekstutskrift av hele LIMEN-partiet. */
export function formatMatchLog(moves, status) {
  const result = !status?.over ? '*'
    : status.winner === BRASS ? '1-0'
    : status.winner === OBSIDIAN ? '0-1'
    : '1/2-1/2';
  const reason = status?.over && status.reason ? ` (${status.reason})` : '';
  const lines = [
    '[LIMEN — Liminal Simulator]',
    `[Result: ${result}${reason}]`,
  ];
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    const n = (i >> 1) + 1;
    const b = moves[i];
    const o = moves[i + 1];
    pairs.push(o ? `${n}. ${b} ${o}` : `${n}. ${b}`);
  }
  if (pairs.length) lines.push(pairs.join('  '));
  return lines.join('\n');
}
