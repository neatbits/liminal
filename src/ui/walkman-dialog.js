// 80-talls lomme-Walkman (MERIDIAN WM-84) som følger med i tursekken i Home & Home:
// lar spilleren spille av alle funne Surveyor-kassetter (S-01–S-12) på nytt, med snurrende båndhjul,
// teller, transportknapper og full tekst. Lukker man dialogen mens en kassett spiller, fortsetter den i ørene.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { SURVEYOR_TAPES, INTRO_TAPE } from '../gen/surveyor-tapes.js';
import { introFullText } from '../gen/intro-subtitles.js';
import { playTape, stopTape, getTapeState, onTapeChange } from '../audio/cassette-player.js';
import { t, getLanguage } from '../core/i18n.js';

const ALL_TAPES = [INTRO_TAPE, ...SURVEYOR_TAPES];

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Åpner Walkman-kassettspilleren med oversikt over de 12 Surveyor-kassettene.
 * @param o { audio, foundDepths (iterable av nivånumre), initialDepth, previewAll, onClose, closeLabel }
 */
export function openWalkmanDialog({ audio = null, foundDepths = [], initialDepth = null, previewAll = false, onClose, closeLabel = 'Close' } = {}) {
  const realFound = new Set(foundDepths);
  let preview = Boolean(previewAll);
  const hasTape = (depth) => preview || realFound.has(depth);
  const ownedList = () => ALL_TAPES.filter((t) => hasTape(t.depth));
  const cur = getTapeState();

  const initialOwned = ownedList();
  let selected = (initialDepth != null && initialOwned.find((t) => t.depth === initialDepth))
    || (cur.tape && initialOwned.find((t) => t.depth === cur.tape.depth))
    || initialOwned[0]
    || null;

  const badge = h('span', { class: 'wm-state', text: 'STOPPED' });
  const titleEl = h('div', { class: 'wm-label-title' });
  const subEl = h('div', { class: 'wm-label-sub' });
  const reelL = h('span', { class: 'wm-reel', 'aria-hidden': 'true' });
  const reelR = h('span', { class: 'wm-reel', 'aria-hidden': 'true' });
  const counterEl = h('span', { class: 'wm-counter', text: '00:00 / 00:00' });
  const fillEl = h('div', { class: 'wm-fill' });
  const transcriptEl = h('p', { class: 'wm-text' });
  const playBtn = h('button', { type: 'button', class: 'btn wm-btn-play', text: `▶ ${t('Play')}` });
  const stopBtn = h('button', { type: 'button', class: 'btn', text: `■ ${t('Stop')}` });
  const prevBtn = h('button', { type: 'button', class: 'btn', text: '⏮' });
  const nextBtn = h('button', { type: 'button', class: 'btn', text: '⏭' });
  const listHead = h('div', { class: 'wm-list-head' });
  const rowEls = new Map();

  const startSelected = () => {
    if (!selected) return;
    playTape(audio, selected);
    render();
  };

  const stepTape = (dir) => {
    const owned = ownedList();
    if (!owned.length) return;
    const idx = Math.max(0, owned.findIndex((t) => t.depth === selected?.depth));
    selected = owned[(idx + dir + owned.length) % owned.length];
    if (getTapeState().playing) startSelected();
    else render();
  };

  playBtn.onclick = startSelected;
  stopBtn.onclick = () => { stopTape({ click: true }); render(); };
  prevBtn.onclick = () => stepTape(-1);
  nextBtn.onclick = () => stepTape(1);

  const list = h('ul', { class: 'wm-list' }, ALL_TAPES.map((tape) => {
    const btn = h('button', {
      type: 'button',
      class: 'wm-item',
      onclick: () => {
        if (!hasTape(tape.depth)) return;
        selected = tape;
        startSelected();
      },
    },
    h('span', { class: 'wm-item-code', text: tape.code }),
    h('span', { class: 'wm-item-title' }),
    h('span', { class: 'wm-item-ind' }));
    rowEls.set(tape.depth, btn);
    return h('li', {}, btn);
  }));

  const render = () => {
    const owned = ownedList();
    if (selected && !hasTape(selected.depth)) selected = owned[0] ?? null;
    if (!selected && owned.length) selected = owned[0];
    const st = getTapeState();
    const isPlayingSelected = st.playing && selected && st.tape?.depth === selected.depth;
    const isPlayingAny = st.playing;
    reelL.classList.toggle('spin', isPlayingAny);
    reelR.classList.toggle('spin', isPlayingAny);
    badge.textContent = isPlayingAny
      ? `● ${t('PLAYING')} · ${st.tape?.code ?? ''}`
      : (preview ? t('TEST · ALL 12') : (owned.length ? t('READY') : t('NO TAPES')));
    badge.classList.toggle('playing', isPlayingAny);
    listHead.textContent = preview
      ? t('TEST PREVIEW · ALL {total} TAPES (NOTHING SAVED)', { total: ALL_TAPES.length })
      : t('RECOVERED TAPES ({got} / {total})', { got: owned.length, total: ALL_TAPES.length });

    if (selected) {
      titleEl.textContent = `${selected.code} · ${selected.title}`;
      subEl.textContent = selected.label ?? `${t('SURVEYOR FIELD LOG')} · ${t('Level {n}', { n: selected.depth }).toUpperCase()}`;
      transcriptEl.textContent = selected.clip === 'intro_tape' ? introFullText(getLanguage()) : selected.text;
    } else {
      titleEl.textContent = t('CASSETTE SLOT EMPTY');
      subEl.textContent = t('FIND SURVEYOR TAPES IN NOCLIP (0 / 12)');
      transcriptEl.textContent = t('Packed inside your camping backpack. Whenever you recover a Surveyor cassette in Noclip, it is stored here so you can replay it at any time.');
    }

    const dur = isPlayingSelected ? st.duration : (isPlayingAny ? st.duration : 0);
    const el = isPlayingSelected ? st.elapsed : (isPlayingAny ? st.elapsed : 0);
    counterEl.textContent = dur > 0 ? `${fmtTime(el)} / ${fmtTime(dur)}` : '00:00 / --:--';
    fillEl.style.width = dur > 0 ? `${Math.min(100, (el / dur) * 100).toFixed(1)}%` : '0%';

    playBtn.disabled = !selected;
    stopBtn.disabled = !isPlayingAny;
    prevBtn.disabled = owned.length < 2;
    nextBtn.disabled = owned.length < 2;

    for (const tape of ALL_TAPES) {
      const btn = rowEls.get(tape.depth);
      if (!btn) continue;
      const got = hasTape(tape.depth);
      const activeRow = selected?.depth === tape.depth;
      const playingRow = st.playing && st.tape?.depth === tape.depth;
      btn.disabled = !got;
      btn.classList.toggle('got', got);
      btn.classList.toggle('active', activeRow);
      btn.classList.toggle('playing', playingRow);
      const titleSpan = btn.querySelector('.wm-item-title');
      if (titleSpan) titleSpan.textContent = got ? tape.title : `${t('Unheard tape')} · ${t('Level {n}', { n: tape.depth })}`;
      const ind = btn.querySelector('.wm-item-ind');
      if (ind) ind.textContent = playingRow ? '🔊' : (got ? '▶' : '—');
    }
  };

  const body = h('div', { class: 'wm-shell' },
    h('div', { class: 'wm-top' },
      h('span', { class: 'wm-brand', text: 'MERIDIAN WM-84 · STEREO CASSETTE' }),
      badge),
    h('div', { class: 'wm-deck' },
      h('div', { class: 'wm-cassette' },
        h('div', { class: 'wm-label' }, titleEl, subEl),
        h('div', { class: 'wm-window' }, reelL, h('span', { class: 'wm-tape-bridge' }), reelR)),
      h('div', { class: 'wm-progress' },
        h('div', { class: 'wm-bar' }, fillEl),
        counterEl),
      h('div', { class: 'wm-controls' }, prevBtn, playBtn, stopBtn, nextBtn)),
    transcriptEl,
    listHead,
    list,
    h('p', { class: 'wm-hint', text: t('From your camping backpack · Closing keeps the tape playing while you walk.') }));

  const onKey = (e) => {
    if (e.code === 'F9') {
      e.preventDefault();
      preview = !preview;
      render();
    }
  };
  window.addEventListener('keydown', onKey);
  const unsub = onTapeChange(() => render());
  const timer = setInterval(() => { if (getTapeState().playing) render(); }, 200);
  render();

  if (initialDepth != null && selected && (!cur.playing || cur.tape?.depth !== selected.depth)) {
    startSelected();
  }

  return openModal({
    title: t('Pocket Walkman'),
    body,
    className: 'walkman-modal',
    onClose: () => {
      window.removeEventListener('keydown', onKey);
      clearInterval(timer);
      unsub();
      onClose?.();
    },
    actions: [{ label: t(closeLabel), primary: true }],
  });
}
