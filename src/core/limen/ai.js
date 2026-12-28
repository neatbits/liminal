// LIMEN – taktisk AI-motor («The Empty Chair»): iterativ dybde-negamax med alfa-beta-beskjæring,
// 65k Zobrist-transposisjonstabell, quiescence-søk på slag, sjakkforlengelse og MVV-LVA + killer-sortering.
// 100 % rettferdig (ser bare brettstillingen) – ingen juks, men brutal på 7 × 7. Ren logikk.
import {
  SIZE, CELLS, BRASS, OBSIDIAN, KIND, LIT, SHADOW, THRESHOLD,
  pKind, pSide, pFace, makeMove, unmakeMove, pseudoMoves, inCheck, findKeeper, isAttacked, cloneState,
} from './rules.js';

const INF = 1e6;
const MATE = 100000;
const TT_SIZE = 1 << 16;
const TT_MASK = TT_SIZE - 1;
const EXACT = 0, LOWER = 1, UPPER = 2;

// Materialverdier per [kind][face] i centipawns.
const VAL = [
  [0, 0],
  [20000, 20000], // KEEPER
  [545, 470],     // CORRIDOR (☀ tårn) / STAIR (☾ 1–2 diag-hopper)
  [375, 405],     // MIRROR (☀ løper) / PILLAR (☾ springer)
  [180, 255],     // SENTINEL (☀ 1-steg) / GATE (☾ 2-hopp + bytte!)
];

// Sentraliseringstabell på 7 × 7: midtringen dominerer både glidere og hoppere.
const PST_CENTER = [
  -18, -8,  2,  6,  2, -8, -18,
   -8,  8, 16, 20, 16,  8,  -8,
    2, 16, 28, 34, 28, 16,   2,
    6, 20, 34, 42, 34, 20,   6,
    2, 16, 28, 34, 28, 16,   2,
   -8,  8, 16, 20, 16,  8,  -8,
  -18, -8,  2,  6,  2, -8, -18,
];

// Fremdriftstabell (sett fra BRASS som går fra rad 6 → 0; speiles for OBSIDIAN).
const ADVANCE = [44, 30, 20, 12, 6, 0, -6];

/** Evaluerer stillingen sett fra `st.turn` sitt perspektiv (positivt = fordel for den som er i trekket). */
export function evaluate(st) {
  const { board, turn } = st;
  let score = 0; // BRASS - OBSIDIAN
  let matTotal = 0;
  const kPos = [-1, -1];
  const faces = [0, 0]; // bitmask for mangfold av ☀/☾ per side

  for (let i = 0; i < CELLS; i++) {
    const v = board[i];
    if (!v) continue;
    const k = pKind(v), s = pSide(v), f = pFace(v);
    const r = Math.floor(i / SIZE), c = i % SIZE;
    if (k === KIND.KEEPER) {
      kPos[s] = i;
      continue;
    }
    const base = VAL[k][f];
    matTotal += base;
    faces[s] |= 1 << f;
    let ps = PST_CENTER[i];
    // Fremdrift belønnes mest for Sentinel/Gate og leapers.
    const advR = s === BRASS ? r : SIZE - 1 - r;
    ps += Math.round(ADVANCE[advR] * (k === KIND.SENTINEL ? 0.85 : 0.35));
    // Corridor ☀ elsker åpne midtlinjer (kolonne 2–4).
    if (k === KIND.CORRIDOR && f === LIT && c >= 2 && c <= 4) ps += 14;
    const total = base + ps;
    score += s === BRASS ? total : -total;
  }

  // Mangfold: å ha både ☀-glidere og ☾-hoppere samtidig gjør motstanderen langt vanskeligere å dekke.
  if (faces[BRASS] === 3) score += 22;
  if (faces[OBSIDIAN] === 3) score -= 22;

  // Keeper-sikkerhet i midtspill vs Terskel-marsj i sluttspill.
  const endgame = Math.max(0, Math.min(1, (2600 - matTotal) / 1800));
  for (let s = 0; s < 2; s++) {
    const ki = kPos[s];
    if (ki < 0) return s === turn ? -MATE : MATE;
    const kr = Math.floor(ki / SIZE), kc = ki % SIZE;
    const goalR = s === BRASS ? 0 : SIZE - 1;
    const distGoal = Math.max(Math.abs(kr - goalR), Math.abs(kc - 3));
    // Egen Keeper på motstanderens Terskel er en voldsom trussel hvis den ikke er i sjakk.
    let kScore = 0;
    if (ki === THRESHOLD[s]) {
      kScore += 750;
    } else {
      // Midtspill: hold deg bak med dekning; sluttspill: marsjer mot motstanderens Terskel!
      const homeDist = Math.abs(kr - (s === BRASS ? 6 : 0));
      kScore += Math.round((1 - endgame) * (-homeDist * 14 - Math.abs(kc - 3) * 6) + endgame * ((6 - distGoal) * 34));
    }
    // Beskyttelse rundt egen Keeper: egne brikker i nabofelt gir ly.
    let shield = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const nr = kr + dr, nc = kc + dc;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE) continue;
        const nv = board[nr * SIZE + nc];
        if (nv && pSide(nv) === s) shield += 16;
      }
    }
    kScore += Math.round(shield * (1 - endgame * 0.55));
    score += s === BRASS ? kScore : -kScore;
  }

  // Lite tempotillegg for å være i trekket.
  return (turn === BRASS ? score : -score) + 12;
}

const moveCode = (mv) => (mv.from << 7) | (mv.to << 1) | (mv.swap ? 1 : 0);

function orderScore(st, mv, ttCode, killer1, killer2) {
  const code = moveCode(mv);
  if (code === ttCode) return 100000;
  let s = 0;
  if (mv.cap) {
    const att = pKind(st.board[mv.from]);
    s += 20000 + mv.cap * 200 - att * 15;
  }
  if (pKind(st.board[mv.from]) === KIND.KEEPER && mv.to === THRESHOLD[st.turn]) s += 15000;
  if (code === killer1) s += 8000;
  else if (code === killer2) s += 6000;
  if (mv.swap) s += 900;
  s += PST_CENTER[mv.to] - PST_CENTER[mv.from];
  return s;
}

/**
 * Finner det sterkeste trekket for `st.turn` via iterativ dybde-alfa-beta med TT og quiescence.
 * I åpningen (`ply < 8`) velges tilfeldig blant topp-trekk innenfor `margin` cp så spillet ikke
 * kan løses med en fast fasit. Returnerer `{ move, score, depth, nodes }`.
 */
export function chooseMove(root, { maxMs = 360, maxDepth = 8, minDepth = 3, variety = true, margin = 18, rng = Math.random } = {}) {
  const st = cloneState(root, false);
  const start = performance.now();
  const deadline = start + maxMs;
  const ttHash = new Uint32Array(TT_SIZE);
  const ttDepth = new Int8Array(TT_SIZE).fill(-1);
  const ttFlag = new Uint8Array(TT_SIZE);
  const ttScore = new Int32Array(TT_SIZE);
  const ttMove = new Int32Array(TT_SIZE);
  const killers = Array.from({ length: 32 }, () => [0, 0]);
  let nodes = 0, aborted = false;

  const checkTime = () => {
    if ((nodes & 1023) === 0 && performance.now() >= deadline) aborted = true;
    return aborted;
  };

  function qsearch(alpha, beta, ply) {
    nodes++;
    if (ply > 14 || checkTime()) return evaluate(st);
    const k = findKeeper(st.board, st.turn);
    if (k === THRESHOLD[st.turn]) return MATE - ply;

    const stand = evaluate(st);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;

    const caps = pseudoMoves(st, true);
    caps.sort((a, b) => (b.cap * 20 - pKind(st.board[b.from])) - (a.cap * 20 - pKind(st.board[a.from])));
    const side = st.turn;
    for (const mv of caps) {
      const u = makeMove(st, mv);
      if (inCheck(st, side)) { unmakeMove(st, u); continue; }
      const score = -qsearch(-beta, -alpha, ply + 1);
      unmakeMove(st, u);
      if (aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(depth, alpha, beta, ply, ext) {
    nodes++;
    if (ply > 0 && checkTime()) return 0;

    // Terskel-seier ved starten av turen.
    const k = findKeeper(st.board, st.turn);
    if (k === THRESHOLD[st.turn]) return MATE - ply;

    const alpha0 = alpha;
    const slot = st.hash & TT_MASK;
    let ttBest = 0;
    if (ttDepth[slot] >= 0 && ttHash[slot] === st.hash) {
      ttBest = ttMove[slot];
      if (ttDepth[slot] >= depth && ply > 0) {
        let sc = ttScore[slot];
        if (sc > MATE - 100) sc -= ply;
        else if (sc < -MATE + 100) sc += ply;
        const fl = ttFlag[slot];
        if (fl === EXACT) return sc;
        if (fl === LOWER && sc > alpha) alpha = sc;
        else if (fl === UPPER && sc < beta) beta = sc;
        if (alpha >= beta) return sc;
      }
    }

    const checked = isAttacked(st, k, st.turn ^ 1);
    if (checked && ext < 2) { depth++; ext++; }
    if (depth <= 0) return qsearch(alpha, beta, ply);

    const moves = pseudoMoves(st, false);
    const [k1, k2] = killers[Math.min(ply, 31)];
    moves.sort((a, b) => orderScore(st, b, ttBest, k1, k2) - orderScore(st, a, ttBest, k1, k2));

    let legal = 0;
    let best = -INF;
    let bestCode = 0;
    const side = st.turn;

    for (const mv of moves) {
      const u = makeMove(st, mv);
      if (inCheck(st, side)) { unmakeMove(st, u); continue; }
      legal++;
      const sc = -negamax(depth - 1, -beta, -alpha, ply + 1, ext);
      unmakeMove(st, u);
      if (aborted) return 0;
      if (sc > best) {
        best = sc;
        bestCode = moveCode(mv);
      }
      if (sc > alpha) {
        alpha = sc;
        if (alpha >= beta) {
          if (!mv.cap && ply < 32) {
            killers[ply][1] = killers[ply][0];
            killers[ply][0] = bestCode;
          }
          break;
        }
      }
    }

    if (legal === 0) return checked ? -MATE + ply : 0;

    let store = best;
    if (store > MATE - 100) store += ply;
    else if (store < -MATE + 100) store -= ply;
    ttHash[slot] = st.hash;
    ttDepth[slot] = depth;
    ttScore[slot] = store;
    ttMove[slot] = bestCode;
    ttFlag[slot] = best <= alpha0 ? UPPER : best >= beta ? LOWER : EXACT;
    return best;
  }

  // Samle lovlige rot-trekk først så vi alltid har et sikkert svar.
  const rootMoves = [];
  const side = st.turn;
  for (const mv of pseudoMoves(st, false)) {
    const u = makeMove(st, mv);
    if (!inCheck(st, side)) rootMoves.push(mv);
    unmakeMove(st, u);
  }
  if (rootMoves.length <= 1) return { move: rootMoves[0] ?? null, score: 0, depth: 0, nodes: 0 };

  const useVariety = variety && st.ply < 8 && margin > 0;
  let bestMove = rootMoves[0], bestScore = -INF, reached = 0;
  let bestPool = [{ mv: rootMoves[0], sc: -INF }];

  for (let d = 1; d <= maxDepth; d++) {
    aborted = false;
    const ttBest = moveCode(bestMove);
    rootMoves.sort((a, b) => orderScore(st, b, ttBest, 0, 0) - orderScore(st, a, ttBest, 0, 0));
    let curBest = rootMoves[0], curScore = -INF, alpha = -INF;
    const pool = [];

    for (const mv of rootMoves) {
      const u = makeMove(st, mv);
      const rootA = useVariety && curScore > -INF + 1000 ? Math.max(-INF, curScore - margin - 1) : alpha;
      const sc = -negamax(d - 1, -INF, -rootA, 1, 0);
      unmakeMove(st, u);
      if (aborted && d > minDepth) break;
      if (useVariety) pool.push({ mv, sc });
      if (sc > curScore) { curScore = sc; curBest = mv; }
      if (sc > alpha) alpha = sc;
    }
    if (!aborted || d <= minDepth) {
      bestMove = curBest; bestScore = curScore; reached = d;
      if (useVariety) bestPool = pool;
      if (bestScore > MATE - 100 || bestScore < -MATE + 100) break;
    }
    if (d >= minDepth && performance.now() >= deadline) break;
  }

  if (useVariety && Math.abs(bestScore) < MATE - 1000) {
    const cands = bestPool.filter((c) => c.sc >= bestScore - margin);
    if (cands.length > 1) {
      const pick = cands[Math.floor(rng() * cands.length)];
      bestMove = pick.mv;
      bestScore = pick.sc;
    }
  }
  return { move: bestMove, score: bestScore, depth: reached, nodes };
}
