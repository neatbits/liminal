// LIMEN – spillregler og tilstand (ren logikk, ingen three.js/DOM).
// 7 × 7 brett, 10 brikker per side (Keeper, Corridor↔Stair, Mirror↔Pillar, Sentinel↔Gate),
// hver brikke (unntatt Keeper) snur mellom Lit (☀) og Shadow (☾) for hvert trekk.
// Sømmen (The Seam) starter i midten (3,3) og rives opp på ruten angriperen forlot ved hvert slag.
// Seier: sjakkmatt, eller starte turen med egen Keeper stående på motstanderens Terskel (0,3 / 6,3).

export const SIZE = 7;
export const CELLS = SIZE * SIZE;
export const BRASS = 0;    // Spilleren (starter nederst, rad 5–6, går mot rad 0)
export const OBSIDIAN = 1; // Den tomme stolen / AI (starter øverst, rad 0–1, går mot rad 6)

// Brikketyper (kodes som 1..4). Side = 0 (BRASS) / 1 (OBSIDIAN), face = 0 (LIT ☀) / 1 (SHADOW ☾).
export const KIND = Object.freeze({ KEEPER: 1, CORRIDOR: 2, MIRROR: 3, SENTINEL: 4 });
export const LIT = 0;
export const SHADOW = 1;

export const THRESHOLD = Object.freeze([3, 45]); // mål-rute for BRASS (0,3 = 3) og OBSIDIAN (6,3 = 45)
export const CENTER = 24; // (3,3)

export const PIECE_META = Object.freeze({
  [KIND.KEEPER]:   { lit: 'Keeper',   shadow: 'Keeper',  litDesc: '1 step any direction. Reach the far Threshold or checkmate.', shadowDesc: '1 step any direction. Never flips.' },
  [KIND.CORRIDOR]: { lit: 'Corridor', shadow: 'Stair',   litDesc: 'Slides orthogonally any distance (blocked by Seam).', shadowDesc: 'Leaps 1 or 2 squares diagonally (jumps blockers & Seam).' },
  [KIND.MIRROR]:   { lit: 'Mirror',   shadow: 'Pillar',  litDesc: 'Slides diagonally any distance (blocked by Seam).', shadowDesc: 'Leaps in an L-shape like a Knight (jumps blockers & Seam).' },
  [KIND.SENTINEL]: { lit: 'Sentinel', shadow: 'Gate',    litDesc: 'Steps 1 square orthogonally (moves or captures).', shadowDesc: 'Leaps 2 squares orthogonally, OR swaps with an adjacent ally.' },
});

// Kompakt heltallskoding per brikke i board[0..48]: 0 = tom, ellers (kind) | (side << 3) | (face << 4).
export const pack = (kind, side, face = LIT) => kind | (side << 3) | (face << 4);
export const pKind = (v) => v & 7;
export const pSide = (v) => (v >> 3) & 1;
export const pFace = (v) => (v >> 4) & 1;
export const sq = (r, c) => r * SIZE + c;
export const rc = (i) => [Math.floor(i / SIZE), i % SIZE];

// Deterministiske Zobrist-nøkler (32-bit par) for lynrask transposisjonstabell og repetisjonssjekk.
const ZOBRIST = (() => {
  let s = 0x51a7c3d1;
  const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s; };
  const piece = Array.from({ length: 32 }, () => Uint32Array.from({ length: CELLS }, next));
  const seam = Uint32Array.from({ length: CELLS }, next);
  return { piece, seam, turn: next() };
})();

export function hashState(st) {
  let h = st.turn ? ZOBRIST.turn : 0;
  h ^= ZOBRIST.seam[st.seam];
  for (let i = 0; i < CELLS; i++) {
    const v = st.board[i];
    if (v) h ^= ZOBRIST.piece[v][i];
  }
  return h >>> 0;
}

/** Oppretter en ny, symmetrisk LIMEN-stilling (ingen umiddelbare slag på trekk 1). */
export function createGame() {
  const board = new Uint8Array(CELLS);
  // Hjørnetårnene starter som Shadow (Stair ☾) så kolonne a/g ikke kan slå hverandre gratis på trekk 1.
  const back = [
    [KIND.CORRIDOR, SHADOW], [KIND.MIRROR, LIT], [KIND.SENTINEL, LIT], [KIND.KEEPER, LIT],
    [KIND.SENTINEL, LIT], [KIND.MIRROR, LIT], [KIND.CORRIDOR, SHADOW],
  ];
  for (let c = 0; c < SIZE; c++) {
    const [k, f] = back[c];
    board[sq(0, c)] = pack(k, OBSIDIAN, f);
    board[sq(6, c)] = pack(k, BRASS, f);
  }
  for (const [c, f] of [[1, SHADOW], [3, LIT], [5, SHADOW]]) {
    board[sq(1, c)] = pack(KIND.SENTINEL, OBSIDIAN, f);
    board[sq(5, c)] = pack(KIND.SENTINEL, BRASS, f);
  }
  const st = { board, turn: BRASS, seam: CENTER, ply: 0, quiet: 0, last: null, history: new Map() };
  const h = hashState(st);
  st.hash = h;
  st.history.set(h, 1);
  return st;
}

export function cloneState(st, withHistory = false) {
  return {
    board: new Uint8Array(st.board),
    turn: st.turn,
    seam: st.seam,
    ply: st.ply,
    quiet: st.quiet,
    last: st.last,
    hash: st.hash,
    history: withHistory ? new Map(st.history) : null,
  };
}

const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ALL8 = [...ORTHO, ...DIAG];
const KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const inB = (r, c) => r >= 0 && r < SIZE && c >= 0 && c < SIZE;

/** Genererer alle pseudolovlige trekk for `st.turn`: [{ from, to, cap, swap }]. */
export function pseudoMoves(st, capturesOnly = false) {
  const { board, turn, seam } = st;
  const out = [];
  for (let i = 0; i < CELLS; i++) {
    const v = board[i];
    if (!v || pSide(v) !== turn) continue;
    const kind = pKind(v), face = pFace(v), r = Math.floor(i / SIZE), c = i % SIZE;
    const add = (nr, nc) => {
      if (!inB(nr, nc)) return;
      const to = nr * SIZE + nc;
      if (to === seam) return;
      const tv = board[to];
      if ((tv && pSide(tv) === turn) || (capturesOnly && !tv)) return;
      out.push({ from: i, to, cap: tv ? pKind(tv) : 0, swap: false });
    };
    const slide = (dirs) => {
      for (const [dr, dc] of dirs) {
        for (let nr = r + dr, nc = c + dc; inB(nr, nc); nr += dr, nc += dc) {
          const to = nr * SIZE + nc;
          if (to === seam) break;
          const tv = board[to];
          if (tv) { if (pSide(tv) !== turn) out.push({ from: i, to, cap: pKind(tv), swap: false }); break; }
          if (!capturesOnly) out.push({ from: i, to, cap: 0, swap: false });
        }
      }
    };
    if (kind === KIND.KEEPER) for (const [dr, dc] of ALL8) add(r + dr, c + dc);
    else if (kind === KIND.CORRIDOR) {
      if (face === LIT) slide(ORTHO);
      else for (const [dr, dc] of DIAG) { add(r + dr, c + dc); add(r + dr * 2, c + dc * 2); }
    } else if (kind === KIND.MIRROR) {
      if (face === LIT) slide(DIAG);
      else for (const [dr, dc] of KNIGHT) add(r + dr, c + dc);
    } else if (face === LIT) {
      for (const [dr, dc] of ORTHO) add(r + dr, c + dc);
    } else {
      for (const [dr, dc] of ORTHO) {
        add(r + dr * 2, c + dc * 2);
        if (!capturesOnly && inB(r + dr, c + dc)) {
          const to = (r + dr) * SIZE + c + dc;
          if (board[to] && pSide(board[to]) === turn) out.push({ from: i, to, cap: 0, swap: true });
        }
      }
    }
  }
  return out;
}

/** Er ruten `target` truet av noen brikke tilhørende `bySide`? */
export function isAttacked(st, target, bySide) {
  const { board, seam } = st;
  const r = Math.floor(target / SIZE), c = target % SIZE;
  for (const [dr, dc] of ORTHO) {
    for (let step = 1; step < SIZE; step++) {
      const nr = r + dr * step, nc = c + dc * step;
      if (!inB(nr, nc)) break;
      const idx = nr * SIZE + nc, v = board[idx];
      if (v) {
        if (pSide(v) === bySide) {
          const k = pKind(v), f = pFace(v);
          if ((k === KIND.CORRIDOR && f === LIT) || (step === 1 && (k === KIND.KEEPER || (k === KIND.SENTINEL && f === LIT)))) return true;
        }
        break;
      }
      if (idx === seam) break;
    }
    if (inB(r + dr * 2, c + dc * 2)) {
      const v = board[(r + dr * 2) * SIZE + c + dc * 2];
      if (v && pSide(v) === bySide && pKind(v) === KIND.SENTINEL && pFace(v) === SHADOW) return true;
    }
  }
  for (const [dr, dc] of DIAG) {
    for (let step = 1; step < SIZE; step++) {
      const nr = r + dr * step, nc = c + dc * step;
      if (!inB(nr, nc)) break;
      const idx = nr * SIZE + nc, v = board[idx];
      if (v) {
        if (pSide(v) === bySide) {
          const k = pKind(v), f = pFace(v);
          if ((k === KIND.MIRROR && f === LIT) || (step === 1 && (k === KIND.KEEPER || (k === KIND.CORRIDOR && f === SHADOW)))) return true;
        }
        break;
      }
      if (idx === seam) break;
    }
    if (inB(r + dr * 2, c + dc * 2)) {
      const v = board[(r + dr * 2) * SIZE + c + dc * 2];
      if (v && pSide(v) === bySide && pKind(v) === KIND.CORRIDOR && pFace(v) === SHADOW) return true;
    }
  }
  for (const [dr, dc] of KNIGHT) {
    if (!inB(r + dr, c + dc)) continue;
    const v = board[(r + dr) * SIZE + c + dc];
    if (v && pSide(v) === bySide && pKind(v) === KIND.MIRROR && pFace(v) === SHADOW) return true;
  }
  return false;
}

export function findKeeper(board, side) {
  const target = pack(KIND.KEEPER, side, LIT);
  for (let i = 0; i < CELLS; i++) if (board[i] === target) return i;
  return -1;
}

export function inCheck(st, side) {
  const k = findKeeper(st.board, side);
  return k < 0 || isAttacked(st, k, side ^ 1);
}

/** Utfører et trekk på stedet (til søk) og returnerer undo-data for lynrask unmakeMove. */
export function makeMove(st, mv) {
  const { board } = st;
  const fromV = board[mv.from];
  const toV = board[mv.to];
  const undo = { from: mv.from, to: mv.to, fromV, toV, seam: st.seam, quiet: st.quiet, hash: st.hash, last: st.last };
  let h = st.hash ^ ZOBRIST.turn ^ ZOBRIST.piece[fromV][mv.from];
  if (toV) h ^= ZOBRIST.piece[toV][mv.to];

  const kind = pKind(fromV), side = pSide(fromV), face = pFace(fromV);
  const nextV = kind === KIND.KEEPER ? fromV : pack(kind, side, face ^ 1);

  if (mv.swap) {
    board[mv.to] = nextV;
    board[mv.from] = toV;
    h ^= ZOBRIST.piece[nextV][mv.to] ^ ZOBRIST.piece[toV][mv.from];
    st.quiet++;
  } else {
    board[mv.from] = 0;
    board[mv.to] = nextV;
    h ^= ZOBRIST.piece[nextV][mv.to];
    if (toV) {
      // Ved slag rives Sømmen opp på ruten angriperen nettopp forlot!
      h ^= ZOBRIST.seam[st.seam] ^ ZOBRIST.seam[mv.from];
      st.seam = mv.from;
      st.quiet = 0;
    } else {
      st.quiet++;
    }
  }
  st.turn ^= 1;
  st.ply++;
  st.last = mv;
  st.hash = h >>> 0;
  return undo;
}

export function unmakeMove(st, u) {
  st.board[u.from] = u.fromV;
  st.board[u.to] = u.toV;
  st.seam = u.seam;
  st.quiet = u.quiet;
  st.hash = u.hash;
  st.last = u.last;
  st.turn ^= 1;
  st.ply--;
}

/** Alle lovlige trekk for spilleren som er i trekket (aldri etterlate egen Keeper i sjakk). */
export function legalMoves(st, capturesOnly = false) {
  const side = st.turn;
  const out = [];
  for (const mv of pseudoMoves(st, capturesOnly)) {
    const u = makeMove(st, mv);
    const ok = !inCheck(st, side);
    unmakeMove(st, u);
    if (ok) out.push(mv);
  }
  return out;
}

/** Spiller et trekk på en kopi med historikk (til UI). */
export function applyMove(st, mv) {
  const next = cloneState(st, true);
  makeMove(next, mv);
  next.history.set(next.hash, (next.history.get(next.hash) ?? 0) + 1);
  return next;
}

/**
 * Status for spillet ved starten av `st.turn` sin tur:
 * `{ over, winner (BRASS | OBSIDIAN | null), reason ('threshold' | 'checkmate' | 'stalemate' | 'draw' | null), check }`.
 */
export function gameStatus(st) {
  // Terskel-seier: hvis spilleren som nå har turen allerede har overlevd på motstanderens Terskel!
  const k = findKeeper(st.board, st.turn);
  if (k === THRESHOLD[st.turn]) return { over: true, winner: st.turn, reason: 'threshold', check: false };
  const check = inCheck(st, st.turn);
  const moves = legalMoves(st);
  if (moves.length === 0) {
    return check
      ? { over: true, winner: st.turn ^ 1, reason: 'checkmate', check: true }
      : { over: true, winner: null, reason: 'stalemate', check: false };
  }
  if (st.quiet >= 80 || (st.history?.get(st.hash) ?? 0) >= 3) {
    return { over: true, winner: null, reason: 'draw', check };
  }
  return { over: false, winner: null, reason: null, check };
}
