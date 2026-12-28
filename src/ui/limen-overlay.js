// Interaktivt overlegg for brettspillet LIMEN (brukes fra view3d/limen-play.js).
// Spilleren er Brass (☀/☾, starter nederst), «The Empty Chair» er Obsidian (AI).
import {
  CELLS, BRASS, OBSIDIAN, KIND, LIT, SHADOW, THRESHOLD, PIECE_META,
  pKind, pSide, pFace, createGame, legalMoves, applyMove, gameStatus, findKeeper,
} from '../core/limen/rules.js';
import { chooseMove } from '../core/limen/ai.js';
import { formatMove, formatMatchLog } from '../core/limen/notation.js';
import { pieceSvg, openLimenManual } from './limen-manual.js';

const RECORD_KEY = 'liminal-limen-v1';

function loadRecord() {
  try {
    const r = JSON.parse(localStorage.getItem(RECORD_KEY) ?? '{}');
    return { wins: r.wins | 0, losses: r.losses | 0, draws: r.draws | 0 };
  } catch {
    return { wins: 0, losses: 0, draws: 0 };
  }
}

function saveRecord(rec) {
  try { localStorage.setItem(RECORD_KEY, JSON.stringify(rec)); } catch { /* privat modus */ }
}

/**
 * Åpner LIMEN-brettet over spillet. Returnerer `{ close() }`.
 * @param {{ sound?: (kind: string) => void, onClose?: () => void, onWin?: () => void, host?: HTMLElement }} opts
 */
export function openLimenOverlay({ sound, onClose, onWin, host } = {}) {
  const root = host ?? document.fullscreenElement ?? document.body;
  let state = createGame();
  let status = gameStatus(state);
  let movesLog = [];
  let selected = -1;
  let hovered = -1;
  let thinking = false;
  let timer = null;
  let manual = null;
  let closed = false;
  const record = loadRecord();

  const backdrop = document.createElement('div');
  backdrop.className = 'limen-backdrop';
  backdrop.innerHTML = `
    <div class="limen-shell" role="dialog" aria-modal="true" aria-label="LIMEN">
      <div class="limen-board-wrap">
        <div class="limen-board"></div>
      </div>
      <aside class="limen-side">
        <div class="limen-head">
          <h2>LIMEN</h2>
          <p class="limen-sub">You play Brass · The empty chair plays Obsidian</p>
        </div>
        <div class="limen-status"></div>
        <div class="limen-card limen-inspect"></div>
        <div class="limen-card">
          <div class="limen-card-head">
            <h3>Move Log</h3>
            <button type="button" class="limen-link" data-act="copy">Copy log</button>
          </div>
          <div class="limen-log"></div>
        </div>
        <div class="limen-card">
          <div class="limen-card-head">
            <h3>Rules</h3>
            <button type="button" class="limen-link" data-act="manual">Full manual (H)</button>
          </div>
          <div class="limen-rules">
            <div><b>Flip:</b> Pieces (not Keeper) flip <b>☀ ↔ ☾</b> on every move.</div>
            <div><b>Seam:</b> Capturing tears the void to your vacated square.</div>
            <div><b>Win:</b> Checkmate, or hold the far <b>◇ Threshold</b> one turn.</div>
          </div>
        </div>
        <div class="limen-record"></div>
        <div class="limen-actions">
          <button type="button" class="limen-btn" data-act="manual">Manual</button>
          <button type="button" class="limen-btn" data-act="reset">New game</button>
          <button type="button" class="limen-btn ghost" data-act="close">Stand up</button>
        </div>
      </aside>
    </div>`;

  const boardEl = backdrop.querySelector('.limen-board');
  const statusEl = backdrop.querySelector('.limen-status');
  const inspectEl = backdrop.querySelector('.limen-inspect');
  const logEl = backdrop.querySelector('.limen-log');
  const copyBtn = backdrop.querySelector('[data-act="copy"]');
  const recordEl = backdrop.querySelector('.limen-record');

  const openManual = () => {
    if (manual || closed) return;
    manual = openLimenManual(root, () => { manual = null; });
  };

  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    manual?.close();
    manual = null;
    window.removeEventListener('keydown', onKey, true);
    backdrop.remove();
    onClose?.();
  };

  const onKey = (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (manual) manual.close();
      else close();
    } else if (!manual && (e.key === '?' || e.code === 'KeyH')) {
      e.preventDefault();
      openManual();
    }
  };
  window.addEventListener('keydown', onKey, true);

  backdrop.addEventListener('click', (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (act === 'close') close();
    else if (act === 'manual') openManual();
    else if (act === 'copy') {
      const text = formatMatchLog(movesLog, status);
      navigator.clipboard?.writeText(text).catch(() => {});
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { if (!closed) copyBtn.textContent = 'Copy log'; }, 1400);
    } else if (act === 'reset') {
      clearTimeout(timer);
      thinking = false;
      selected = -1;
      movesLog = [];
      state = createGame();
      status = gameStatus(state);
      render();
    }
  });

  function renderInspect(idx) {
    const v = idx >= 0 ? state.board[idx] : 0;
    if (!v) {
      inspectEl.innerHTML = idx === state.seam
        ? `<h3>The Seam</h3><div>An open void in the board. Sliders cannot pass it; leapers (☾) can jump over it. Shifts behind the attacker on every capture.</div>`
        : `<h3>Piece Inspector</h3><div>Click or hover any piece to inspect its current <b>☀/☾</b> move and what it flips into next.</div>`;
      return;
    }
    const k = pKind(v), s = pSide(v), f = pFace(v);
    const meta = PIECE_META[k];
    const sideLabel = s === BRASS ? 'Brass (You)' : 'Obsidian (Opponent)';
    const curName = f === LIT ? `${meta.lit} ☀` : `${meta.shadow} ☾`;
    const curDesc = f === LIT ? meta.litDesc : meta.shadowDesc;
    const nextName = f === LIT ? `${meta.shadow} ☾` : `${meta.lit} ☀`;
    const nextDesc = f === LIT ? meta.shadowDesc : meta.litDesc;
    inspectEl.innerHTML = `
      <h3>${sideLabel} · ${curName}</h3>
      <div>${curDesc}</div>
      ${k !== KIND.KEEPER ? `<div class="limen-flip-next"><b>After moving → ${nextName}:</b> ${nextDesc}</div>` : ''}`;
  }

  function finishMove(mv) {
    const prev = state;
    state = applyMove(state, mv);
    status = gameStatus(state);
    movesLog.push(formatMove(prev, mv, status));
    if (status.over) {
      if (status.winner === BRASS) {
        record.wins++;
        sound?.('win');
        onWin?.(status.reason);
      } else if (status.winner === OBSIDIAN) {
        record.losses++;
        sound?.('loss');
      } else {
        record.draws++;
        sound?.('check');
      }
      saveRecord(record);
    } else if (status.check) {
      sound?.('check');
    } else if (mv.swap) {
      sound?.('swap');
    } else if (mv.cap) {
      sound?.('seam');
    } else {
      sound?.('move');
    }
  }

  function runAi() {
    thinking = true;
    render();
    timer = setTimeout(() => {
      if (closed) return;
      const { move } = chooseMove(state, { maxMs: 360, maxDepth: 8, minDepth: 3 });
      thinking = false;
      if (move) finishMove(move);
      render();
    }, 260);
  }

  function onSquare(i) {
    if (thinking || status.over || state.turn !== BRASS) return;
    const moves = legalMoves(state);
    if (selected >= 0) {
      const hit = moves.find((m) => m.from === selected && m.to === i);
      if (hit) {
        selected = -1;
        finishMove(hit);
        render();
        if (!status.over && state.turn === OBSIDIAN) runAi();
        return;
      }
    }
    const v = state.board[i];
    if (v && pSide(v) === BRASS && moves.some((m) => m.from === i)) {
      selected = selected === i ? -1 : i;
    } else {
      selected = -1;
    }
    hovered = i;
    render();
  }

  function render() {
    const moves = !thinking && !status.over && state.turn === BRASS ? legalMoves(state) : [];
    const targets = new Map();
    if (selected >= 0) for (const m of moves) if (m.from === selected) targets.set(m.to, m);
    const checkedSq = status.check ? findKeeper(state.board, state.turn) : -1;

    boardEl.replaceChildren();
    for (let i = 0; i < CELLS; i++) {
      const r = Math.floor(i / 7), c = i % 7;
      const sqEl = document.createElement('button');
      sqEl.type = 'button';
      sqEl.className = 'limen-sq';
      if ((r + c) & 1) sqEl.classList.add('dark');
      if (i === THRESHOLD[BRASS] || i === THRESHOLD[OBSIDIAN]) sqEl.classList.add('thresh');
      if (i === state.seam) sqEl.classList.add('seam');
      if (state.last && (i === state.last.from || i === state.last.to)) sqEl.classList.add('last');
      if (i === selected) sqEl.classList.add('sel');
      if (i === checkedSq) sqEl.classList.add('in-check');
      const mv = targets.get(i);
      if (mv) sqEl.classList.add(mv.swap ? 'swap' : mv.cap ? 'cap' : 'mv');
      if (c === 0) sqEl.insertAdjacentHTML('beforeend', `<span class="limen-coord r">${7 - r}</span>`);
      if (r === 6) sqEl.insertAdjacentHTML('beforeend', `<span class="limen-coord c">${'abcdefg'[c]}</span>`);

      const v = state.board[i];
      if (v) {
        const k = pKind(v), s = pSide(v), f = pFace(v);
        const p = document.createElement('div');
        p.className = `limen-piece ${s === BRASS ? 'brass' : 'obsidian'} ${f === SHADOW ? 'shadow' : 'lit'}`;
        p.innerHTML = pieceSvg(k, f) + (k !== KIND.KEEPER ? `<span class="limen-badge ${f === SHADOW ? 'shadow' : 'lit'}">${f === SHADOW ? '☾' : '☀'}</span>` : '');
        sqEl.append(p);
      }
      sqEl.addEventListener('click', () => onSquare(i));
      sqEl.addEventListener('mouseenter', () => { hovered = i; renderInspect(i); });
      boardEl.append(sqEl);
    }

    statusEl.className = 'limen-status';
    if (status.over) {
      if (status.winner === BRASS) {
        statusEl.classList.add('win');
        statusEl.textContent = status.reason === 'threshold' ? 'VICTORY — Threshold held!' : 'VICTORY — Checkmate!';
      } else if (status.winner === OBSIDIAN) {
        statusEl.classList.add('loss');
        statusEl.textContent = status.reason === 'threshold' ? 'DEFEAT — The empty chair claimed your Threshold.' : 'DEFEAT — Checkmate.';
      } else {
        statusEl.textContent = status.reason === 'stalemate' ? 'DRAW — Stalemate.' : 'DRAW — Repetition.';
      }
    } else if (thinking) {
      statusEl.textContent = 'The empty chair is thinking …';
    } else if (status.check) {
      statusEl.classList.add('check');
      statusEl.textContent = 'CHECK — Protect your Keeper!';
    } else {
      statusEl.textContent = `Your turn · Move ${Math.floor(state.ply / 2) + 1}`;
    }

    renderInspect(selected >= 0 ? selected : hovered);
    if (!movesLog.length) {
      logEl.innerHTML = '<span class="limen-log-empty">No moves yet.</span>';
    } else {
      let rows = '';
      for (let i = 0; i < movesLog.length; i += 2) {
        rows += `<div class="limen-log-row"><span>${(i >> 1) + 1}.</span><b>${movesLog[i]}</b><span>${movesLog[i + 1] ?? ''}</span></div>`;
      }
      logEl.innerHTML = rows;
      logEl.scrollTop = logEl.scrollHeight;
    }
    recordEl.innerHTML = `<span>Wins: <b>${record.wins}</b></span><span>Losses: <b>${record.losses}</b></span><span>Draws: <b>${record.draws}</b></span>`;
  }

  root.append(backdrop);
  render();
  return { close };
}
