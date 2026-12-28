// Spillsidene: før man starter et spill vises en side i hele vinduet, i samme stil som startmenyen, så
// editoren ikke er innom. Endless samler Tape hunt, Lights out og Free walk med valg av mål, størrelse og stemning.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { MOODS } from '../gen/moods.js';
import { LEVEL_SIZES, DEFAULT_LEVEL_SIZE } from '../gen/sizes.js';
import { t } from '../core/i18n.js';

const GOALS = [
  { id: 'tapes', label: 'VHS Tapes', hint: 'Find every humming tape to unlock the doors.' },
  { id: 'lights', label: 'Lights Out', hint: 'The power is out. Flip every fuse box to open the doors.' },
  { id: 'free', label: 'Free Walk', hint: 'No locked doors, no objectives. Just keep walking.' },
];
const COVER = 400; // ms: siden blir stående til fullskjermen har tatt over, så editoren ikke blinker fram

/**
 * En side i hele vinduet med én hovedknapp. onBack: Back og Esc går dit (ellers lukkes siden).
 * @param o { title (for skjermlesere), body, start (knappen), onStart, onBack, cancel (teksten på den andre knappen),
 *   other ({ label, onStart }: en knapp til som også starter, f.eks. New run ved siden av Continue),
 *   links ([{ label, onClick }]: knapper til en annen side, f.eks. brevene; som de andre går de videre, ikke tilbake),
 *   hotkey ({ code, onClick }: Ctrl/Cmd + tasten går til en annen side, som en lenke; f.eks. testturen i Noclip) }
 */
export function startPage({ title, body, start, onStart, onBack, cancel = onBack ? 'Back' : 'Cancel', other = null, links = [], hotkey = null }) {
  let leaving = false;
  const go = (run) => () => {
    leaving = true;
    run();
    setTimeout(() => modal.close(), COVER);
    return false;
  };
  const modal = openModal({
    title: t(title),
    body,
    className: 'start-screen start-page',
    persistent: true,
    onClose: () => !leaving && onBack?.(),
    actions: [
      { label: t(cancel) },
      ...links.map((l) => ({ label: l.label, onClick: go(l.onClick) })),
      other && { label: other.label, onClick: go(other.onStart) },
      { label: t(start), primary: true, onClick: go(onStart) },
    ].filter(Boolean),
  });
  // Hurtigtasten (Ctrl/Cmd + hotkey.code): som en lenke, til en annen side.
  if (hotkey) modal.backdrop.addEventListener('keydown', (e) => {
    if (e.code !== hotkey.code || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(hotkey.onClick)();
  });
}

/** Stemningene som kort (ids: hvilke, i den rekkefølgen; hints: egne forklaringer per id). Returnerer { list, value() }. */
export function moodCards(first, ids = Object.keys(MOODS), hints = {}) {
  let chosen = first;
  const list = h('div', { class: 'card-list' });
  for (const id of ids) {
    const { label } = MOODS[id];
    const hint = hints[id] ?? MOODS[id].hint;
    list.append(h(
      'button',
      {
        type: 'button',
        class: id === chosen ? 'card selected' : 'card',
        'aria-pressed': String(id === chosen),
        onclick: (e) => {
          chosen = id;
          for (const c of list.children) {
            c.classList.toggle('selected', c === e.currentTarget);
            c.setAttribute('aria-pressed', String(c === e.currentTarget));
          }
        },
      },
      h('div', { class: 'card-main' }, h('div', { class: 'card-title', text: t(label) }), h('div', { class: 'card-sub', text: t(hint) })),
    ));
  }
  return { list, value: () => chosen };
}

/** Nivåstørrelsen (Small … Huge) som fire kompakte knapper på rekke. Returnerer { list, value() }. */
export function sizeCards(first = DEFAULT_LEVEL_SIZE) {
  let chosen = LEVEL_SIZES[first] ? first : DEFAULT_LEVEL_SIZE;
  const list = h('div', { class: 'size-row' });
  for (const [id, { label }] of Object.entries(LEVEL_SIZES)) {
    list.append(h(
      'button',
      {
        type: 'button',
        class: id === chosen ? 'card size-card selected' : 'card size-card',
        'aria-pressed': String(id === chosen),
        text: t(label),
        onclick: (e) => {
          chosen = id;
          for (const c of list.children) {
            c.classList.toggle('selected', c === e.currentTarget);
            c.setAttribute('aria-pressed', String(c === e.currentTarget));
          }
        },
      },
    ));
  }
  return { list, value: () => chosen };
}

/** Målet i Endless (VHS Tapes · Lights Out · Free Walk). Returnerer { list, value() }. */
export function goalCards(first = 'tapes') {
  let chosen = GOALS.some((g) => g.id === first) ? first : 'tapes';
  const list = h('div', { class: 'card-list' });
  for (const g of GOALS) {
    list.append(h(
      'button',
      {
        type: 'button',
        class: g.id === chosen ? 'card selected' : 'card',
        'aria-pressed': String(g.id === chosen),
        onclick: (e) => {
          chosen = g.id;
          for (const c of list.children) {
            c.classList.toggle('selected', c === e.currentTarget);
            c.setAttribute('aria-pressed', String(c === e.currentTarget));
          }
        },
      },
      h('div', { class: 'card-main' }, h('div', { class: 'card-title', text: t(g.label) }), h('div', { class: 'card-sub', text: t(g.hint) })),
    ));
  }
  return { list, value: () => chosen };
}

/** @param o { mood, levelSize, mode ('tapes' | 'lights' | 'free'), onStart(mood, levelSize, goal), onBack } */
export function gameModeDialog({ mood, levelSize, mode = 'tapes', onStart, onBack }) {
  const goals = goalCards(mode);
  const moods = moodCards(MOODS[mood] ? mood : 'liminal');
  const sizes = sizeCards(levelSize);
  const body = h(
    'div',
    { class: 'start-body' },
    h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }),
    h('h1', { class: 'start-title', text: t('Endless') }),
    h('p', { class: 'start-lead', text: t('Randomly generated levels, one door after another. Pick a goal, level size and mood.') }),
    h('div', { class: 'side-label', text: t('Goal') }),
    goals.list,
    h('div', { class: 'side-label', text: t('Level size') }),
    sizes.list,
    h('div', { class: 'side-label', text: t('Mood') }),
    moods.list,
  );
  startPage({ title: 'Game mode', body, start: 'Start', onStart: () => onStart(moods.value(), sizes.value(), goals.value()), onBack });
}
