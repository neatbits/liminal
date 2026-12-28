// Utfyllende visuell manual for brettspillet LIMEN, samt delte SVG-ikoner for brikkene.
import { KIND, LIT } from '../core/limen/rules.js';

/** Rene geometriske SVG-ikoner for hver brikke og side (Lit ☀ vs Shadow ☾). */
export function pieceSvg(kind, face) {
  if (kind === KIND.KEEPER) {
    return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">
      <path d="M8 24h16M10 20l-2-9 5 4 3-7 3 7 5-4-2 9z"/><circle cx="16" cy="5.5" r="1.8" fill="currentColor" stroke="none"/></svg>`;
  }
  if (kind === KIND.CORRIDOR) {
    return face === LIT
      ? `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <path d="M16 5v22M5 16h22"/><path d="M12 8l4-4 4 4M12 24l4 4 4-4M8 12l-4 4 4 4M24 12l4 4-4 4" stroke-width="2"/></svg>`
      : `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
          <path d="M7 7l18 18M25 7L7 25"/><circle cx="7" cy="7" r="2.2" fill="currentColor"/><circle cx="25" cy="7" r="2.2" fill="currentColor"/><circle cx="7" cy="25" r="2.2" fill="currentColor"/><circle cx="25" cy="25" r="2.2" fill="currentColor"/></svg>`;
  }
  if (kind === KIND.MIRROR) {
    return face === LIT
      ? `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">
          <polygon points="16,4 28,16 16,28 4,16"/><polygon points="16,10 22,16 16,22 10,16" fill="currentColor" stroke="none" opacity="0.55"/></svg>`
      : `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">
          <path d="M9 24h14M11 24c0-5 2-8 5-10l-4-2 2-5 6 2c3 1 4 4 3 8l-2 7"/></svg>`;
  }
  return face === LIT
    ? `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round">
        <rect x="9" y="9" width="14" height="14" rx="2"/><path d="M16 4v4M16 24v4M4 16h4M24 16h4"/></svg>`
    : `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M7 12h18M20 7l5 5-5 5M25 20H7M12 15l-5 5 5 5"/></svg>`;
}

/** Bygger et 5 × 5 minidiagram over en brikkes trekk fra midtruten (2,2). */
function miniDiagram(cells, icon) {
  let html = '<div class="lm-mini">';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const key = `${r},${c}`;
      const cls = r === 2 && c === 2 ? 'center' : (cells[key] ?? '');
      const sym = cls === 'center' ? icon : cls === 'swap' ? '⇄' : cls === 'ray' ? '·' : cls === 'leap' ? '●' : cls === 'step' ? '•' : '';
      html += `<span class="lm-c ${(r + c) & 1 ? 'd' : ''} ${cls}">${sym}</span>`;
    }
  }
  return html + '</div>';
}

function mapOf(coords, cls) {
  return Object.fromEntries(coords.map(([r, c]) => [`${r},${c}`, cls]));
}

const ORTHO_RAYS = mapOf([[0,2],[1,2],[3,2],[4,2],[2,0],[2,1],[2,3],[2,4]], 'ray');
const DIAG_RAYS = mapOf([[0,0],[1,1],[3,3],[4,4],[0,4],[1,3],[3,1],[4,0]], 'ray');
const STAIR_LEAPS = mapOf([[0,0],[1,1],[3,3],[4,4],[0,4],[1,3],[3,1],[4,0]], 'leap');
const PILLAR_LEAPS = mapOf([[0,1],[0,3],[1,0],[1,4],[3,0],[3,4],[4,1],[4,3]], 'leap');
const SENTINEL_STEPS = mapOf([[1,2],[3,2],[2,1],[2,3]], 'step');
const GATE_MOVES = { ...mapOf([[0,2],[4,2],[2,0],[2,4]], 'leap'), ...mapOf([[1,2],[3,2],[2,1],[2,3]], 'swap') };
const KEEPER_STEPS = mapOf([[1,1],[1,2],[1,3],[2,1],[2,3],[3,1],[3,2],[3,3]], 'step');

function faceBox(kind, face, name, tag, desc, map) {
  const fCls = face === LIT ? 'lit' : 'shadow';
  const badge = face === LIT ? '☀' : '☾';
  return `
    <div class="lm-face ${fCls}">
      <div class="lm-face-top">
        <div class="lm-icon ${fCls}">${pieceSvg(kind, face)}</div>
        <div>
          <div class="lm-face-name">${name} <span class="lm-tag ${fCls}">${badge} ${tag}</span></div>
          <p class="lm-face-desc">${desc}</p>
        </div>
      </div>
      ${miniDiagram(map, pieceSvg(kind, face))}
    </div>`;
}

function tabOverview() {
  return `
    <section class="lm-sec">
      <h3>What is LIMEN?</h3>
      <p><b>LIMEN</b> is an original 7 × 7 tactical board game played between <b>Brass (You)</b> at the bottom (ranks 1–2) and <b>Obsidian (The Empty Chair)</b> at the top (ranks 6–7). Brass always moves first. There is no luck and no hidden information — only calculation, tempo, and shifting geometry.</p>
    </section>
    <section class="lm-sec">
      <h3>Two Ways to Win</h3>
      <div class="lm-two">
        <div class="lm-box">
          <h4>1. Checkmate</h4>
          <p>Attack the enemy <b>Keeper</b> so that it has no legal move, block, capture, or Gate swap to escape check.</p>
        </div>
        <div class="lm-box gold">
          <h4>2. Hold the Threshold (◇)</h4>
          <p>March your <b>Keeper</b> onto the opponent's home Threshold (<b>d7</b> for Brass, <b>d1</b> for Obsidian) and <b>survive one reply</b>. If your next turn begins with your Keeper still standing there, you win immediately.</p>
        </div>
      </div>
      <p class="lm-note"><b>Important:</b> You may never move your Keeper into check — including onto the Threshold. Once your Keeper lands safely on <b>d7</b>, the opponent must check, drive off, or checkmate you on that exact turn.</p>
    </section>
    <section class="lm-sec">
      <h3>Draws</h3>
      <ul class="lm-list">
        <li><b>Stalemate:</b> The player to move is not in check, yet has zero legal moves.</li>
        <li><b>Threefold Repetition:</b> The exact same board state (same pieces, faces, Seam square, and turn) occurs 3 times.</li>
        <li><b>Quiet Limit:</b> 40 full moves (80 plies) pass without any capture.</li>
      </ul>
    </section>
    <section class="lm-sec">
      <h3>Board Signals &amp; Colors</h3>
      <div class="lm-legend">
        <div><span class="lm-dot gold"></span><b>Gold dot:</b> Legal quiet move.</div>
        <div><span class="lm-dot red"></span><b>Red frame:</b> Capture (tears the Seam to your vacated square).</div>
        <div><span class="lm-dot teal"></span><b>Teal frame:</b> Gate ally-swap (trade places with a friendly neighbor).</div>
        <div><span class="lm-dot thresh">◇</span><b>Threshold:</b> Goal square for the opposing Keeper (<b>d7</b> / <b>d1</b>).</div>
        <div><span class="lm-dot seam"></span><b>The Seam:</b> Open void. Blocks sliders (☀); leapers (☾) jump over it.</div>
        <div><span class="lm-dot check"></span><b>Red glow:</b> Keeper is in check and must be saved immediately.</div>
      </div>
    </section>`;
}

function tabPieces() {
  return `
    <p class="lm-intro">Every piece except the <b>Keeper</b> is double-sided. After <b>every move, capture, or swap</b>, it automatically flips between <b>☀ Lit</b> (slides &amp; steps, blocked by the Seam) and <b>☾ Shadow</b> (leaps over pieces and the Seam). Both sides start with 1 Keeper, 2 Corridors (starting as Stair ☾), 2 Mirrors (☀), and 5 Sentinels (3 Lit ☀, 2 Gate ☾).</p>
    <div class="lm-pieces">
      <div class="lm-pair">
        ${faceBox(KIND.CORRIDOR, LIT, 'Corridor', 'Slider', 'Slides orthogonally any distance. Blocked by pieces and the Seam.', ORTHO_RAYS)}
        <div class="lm-arrow">⇄<span>flips on move</span></div>
        ${faceBox(KIND.CORRIDOR, 1, 'Stair', 'Leaper', 'Leaps 1 or 2 squares diagonally. Jumps over blockers and the Seam.', STAIR_LEAPS)}
      </div>
      <div class="lm-pair">
        ${faceBox(KIND.MIRROR, LIT, 'Mirror', 'Slider', 'Slides diagonally any distance. Blocked by pieces and the Seam.', DIAG_RAYS)}
        <div class="lm-arrow">⇄<span>flips on move</span></div>
        ${faceBox(KIND.MIRROR, 1, 'Pillar', 'Leaper', 'Leaps in an L-shape (2+1, like a Chess Knight). Jumps pieces and the Seam.', PILLAR_LEAPS)}
      </div>
      <div class="lm-pair">
        ${faceBox(KIND.SENTINEL, LIT, 'Sentinel', 'Step', 'Steps 1 square orthogonally (up, down, left, right) to move or capture.', SENTINEL_STEPS)}
        <div class="lm-arrow">⇄<span>flips on move</span></div>
        ${faceBox(KIND.SENTINEL, 1, 'Gate', 'Leap + Swap', 'Leaps 2 squares orthogonally (jumps Seam), OR swaps with an adjacent friendly piece.', GATE_MOVES)}
      </div>
      <div class="lm-pair single">
        ${faceBox(KIND.KEEPER, LIT, 'Keeper', 'Never flips', 'Steps 1 square in any direction (orthogonal or diagonal). Must be protected from checkmate, and can win the game by holding the far Threshold (◇). Can be swapped by an adjacent friendly Gate!', KEEPER_STEPS)}
      </div>
    </div>`;
}

function tabMechanics() {
  return `
    <section class="lm-sec">
      <h3>1. The Flip Rule (☀ ↔ ☾)</h3>
      <p>Think of every piece as having <b>two tempos</b>:</p>
      <ul class="lm-list">
        <li><b>Lit (☀)</b> pieces control long straight or diagonal lines, but are stopped cold by blockers and the Seam.</li>
        <li><b>Shadow (☾)</b> pieces ignore the Seam and leap over crowded centers, making sneaky forks and checks.</li>
        <li>A piece always flips <b>after</b> completing its move — so a Corridor (☀) that slides across the board lands as a Stair (☾), immediately threatening diagonal leaps on the next turn.</li>
      </ul>
    </section>
    <section class="lm-sec">
      <h3>2. The Seam (Moving Void)</h3>
      <p>The game starts with <b>The Seam</b> open on the exact center square (<b>d4</b>). No piece can ever land on the Seam.</p>
      <div class="lm-example">
        <div class="lm-ex-step"><b>Before capture:</b> Your Corridor (☀) on <b>d2</b> slides north to capture an Obsidian piece on <b>d5</b>.</div>
        <div class="lm-ex-arrow">→</div>
        <div class="lm-ex-step"><b>After capture:</b> Your piece lands on <b>d5</b> as a Stair (☾), the old Seam closes, and <b>the Seam tears open on d2</b> (the square you left)!</div>
      </div>
      <ul class="lm-list">
        <li>Non-capturing moves and Gate swaps do <b>not</b> move the Seam.</li>
        <li>Every capture shifts the Seam — meaning you can deliberately capture from a key file or diagonal to <b>seal off</b> an enemy Corridor or Mirror, or even wall off your Keeper from a check!</li>
      </ul>
    </section>
    <section class="lm-sec">
      <h3>3. The Gate Swap (Teal Highlight)</h3>
      <p>When a Sentinel is on its Shadow side (<b>Gate ☾</b>), it gains a signature power: click any <b>orthogonally adjacent friendly piece</b> highlighted in teal to trade places with it.</p>
      <ul class="lm-list">
        <li>The <b>Gate</b> moves to the ally's square and flips back to <b>Sentinel (☀)</b>.</li>
        <li>The <b>swapped ally</b> moves to the Gate's square and <b>keeps its current face (☀ or ☾)</b> — a rare way to reposition a Corridor or Mirror without losing its slider face!</li>
        <li>You <b>can swap with your own Keeper</b> (as long as your Keeper does not end up in check). Use this to dodge checkmate or jump your Keeper closer to the enemy Threshold.</li>
      </ul>
    </section>
    <section class="lm-sec">
      <h3>4. Why Corners Start as Shadow (Stair ☾)</h3>
      <p>On move 1, your corner pieces (<b>a1</b> and <b>g1</b>) begin flipped to <b>Stair (☾)</b>, and your front-flank pawns (<b>b2</b> and <b>f2</b>) begin as <b>Gate (☾)</b>. This prevents instant file-1 rook trades and opens immediate tactical development: leap a Stair to <b>c3/e3</b> to activate a central Corridor, or swap a Gate with a Mirror to open diagonals without flipping the Mirror.</p>
    </section>`;
}

function tabStrategy() {
  return `
    <p class="lm-intro"><b>The Empty Chair</b> searches 5–7 plies deep without blundering tactics. To beat it, don't play LIMEN like regular chess — exploit the three rules that make LIMEN unique.</p>
    <div class="lm-tips">
      <div class="lm-tip">
        <h4>1. Calculate in Two-Move Flip Pairs</h4>
        <p>Before sliding a <b>Corridor (☀)</b> or <b>Mirror (☀)</b> to a square, ask: <i>"What does it attack once it turns into a Stair or Pillar?"</i> Landing a Corridor where its Stair form forks the Keeper and a Mirror is devastating.</p>
      </div>
      <div class="lm-tip">
        <h4>2. Keep Mixed Faces Alive (☀ + ☾)</h4>
        <p>If all your pieces are sliders (☀), a single well-placed Seam cripples your army. If all are leapers (☾), you lose long-range control over the Threshold. Keep at least one slider and one leaper active together.</p>
      </div>
      <div class="lm-tip">
        <h4>3. Use Captures to Place the Seam</h4>
        <p>When you have two ways to recapture, check <b>which square the Seam will move to</b>. Dropping the Seam on the <b>d-file</b> can block an enemy Corridor from checking your Keeper — or cut off the enemy Keeper's march to <b>d1</b>.</p>
      </div>
      <div class="lm-tip">
        <h4>4. Don't Waste Gate Swaps Early</h4>
        <p>Swapping a <b>Gate (☾)</b> with a <b>Mirror (☀)</b> or <b>Corridor (☀)</b> moves a slider onto an open lane <i>without flipping it</i>. Late in the game, a Gate beside your Keeper is also a lifesaving escape hatch — and a surprise sprint toward <b>d7</b>.</p>
      </div>
      <div class="lm-tip">
        <h4>5. Respect the Endgame Threshold Race</h4>
        <p>Most master LIMEN games end on the <b>Threshold</b> rather than checkmate. Once two or three heavy pieces are traded, activate your Keeper early toward the center — if you stay passive on rank 1, the Empty Chair will march its Keeper straight down to <b>d1</b>.</p>
      </div>
    </div>`;
}

const TABS = [
  ['overview', 'Overview & Rules', tabOverview],
  ['pieces', 'Pieces & Flips', tabPieces],
  ['mechanics', 'Seam & Gate', tabMechanics],
  ['strategy', 'Strategy Guide', tabStrategy],
];

/** Åpner den utfyllende LIMEN-manualen over brettet. Returnerer `{ close() }`. */
export function openLimenManual(host, onClose) {
  let active = 'overview';
  let closed = false;
  const wrap = document.createElement('div');
  wrap.className = 'lm-backdrop';
  wrap.innerHTML = `
    <div class="lm-modal" role="dialog" aria-modal="true" aria-label="LIMEN Manual">
      <header class="lm-head">
        <div>
          <h2>LIMEN — Field Manual</h2>
          <p class="lm-sub">Complete rules, piece diagrams, Seam mechanics, and tactics</p>
        </div>
        <button type="button" class="limen-btn ghost lm-close" data-act="close">Back to board (Esc)</button>
      </header>
      <nav class="lm-tabs" role="tablist">
        ${TABS.map(([id, label]) => `<button type="button" class="lm-tab" role="tab" data-tab="${id}">${label}</button>`).join('')}
      </nav>
      <div class="lm-body"></div>
    </div>`;

  const bodyEl = wrap.querySelector('.lm-body');
  const tabBtns = [...wrap.querySelectorAll('.lm-tab')];

  const renderTab = () => {
    const [, , fn] = TABS.find(([id]) => id === active) ?? TABS[0];
    for (const b of tabBtns) b.classList.toggle('active', b.dataset.tab === active);
    bodyEl.innerHTML = fn();
    bodyEl.scrollTop = 0;
  };

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    wrap.remove();
    onClose?.();
  };

  const onKey = (e) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);

  wrap.addEventListener('click', (e) => {
    if (e.target === wrap || e.target.closest('[data-act="close"]')) { close(); return; }
    const tab = e.target.closest('[data-tab]')?.dataset.tab;
    if (tab && tab !== active) { active = tab; renderTab(); }
  });

  (host ?? document.body).append(wrap);
  renderTab();
  return { close };
}
