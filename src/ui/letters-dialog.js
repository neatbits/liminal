// Brevene man har funnet i Noclip, til å lese igjen (fra Noclip-siden, ui/run-dialogs.js): numrene man har, og arket med
// samme utseende som i spillet (styles/hud-letter.css), med forrige og neste. Hullene i rekken viser at det mangler noen –
// men ikke hvor mange det er i alt (det får man vite i brevene selv).
import { h } from './dom.js';
import { openModal } from './modal.js';
import { letterText } from '../gen/letters.js';
import { repliesTo } from '../gen/letter-replies.js';
import { t } from '../core/i18n.js';

/** @param o { picked (Set med brevnumre, 0 = det første), onBack (tilbake til Noclip-siden), closeLabel } */
export function lettersDialog({ picked, onBack, closeLabel = 'Back' }) {
  const found = [...picked].sort((a, b) => a - b);
  let at = null; // plassen i `found` man leser, eller null: listen
  const body = h('div', { class: 'daily start-body letters-reader' });
  const read = (k) => () => { at = k; render(); };
  const render = () => {
    if (at === null) {
      body.replaceChildren(
        h('p', { class: 'start-kicker', text: 'REC ● 03:14 AM' }),
        h('h1', { class: 'start-title', text: t("Ellis's letters") }),
        h('p', { text: found.length ? t('{n} found. Pick one to read it again.', { n: found.length }) : t('None yet. Ellis leaves one at the way into each new area.') }),
        h('div', { class: 'letters-list' }, found.map((n, k) => h('button', { type: 'button', class: 'btn letters-item', text: `No. ${n + 1}`, onclick: read(k) }))),
      );
      body.querySelector('.letters-item')?.focus();
      return;
    }
    const n = found[at];
    body.replaceChildren(
      h('div', { class: 'hud-letter-paper letters-paper', role: 'document', 'aria-label': `Letter number ${n + 1}` },
        letterText(n).split('\n').map((line) => h('p', { text: line })),
        // Svar med blyant i hjørnet, når brevet som forteller om dem er funnet (gen/letter-replies.js).
        repliesTo(n, picked).map((r) => h('p', { class: `letters-reply letters-reply-${r.hand}`, text: r.text }))),
      h('div', { class: 'letters-nav' },
        h('button', { type: 'button', class: 'btn', text: t('← Previous'), disabled: at === 0, onclick: read(at - 1) }),
        h('button', { type: 'button', class: 'btn', text: t('All letters'), onclick: read(null) }),
        h('button', { type: 'button', class: 'btn', text: t('Next →'), disabled: at === found.length - 1, onclick: read(at + 1) })),
    );
    body.querySelector('.letters-nav button:not([disabled])')?.focus();
  };
  render();
  openModal({
    title: t("Ellis's letters"), body, className: 'start-screen start-page', persistent: true,
    onClose: () => onBack?.(),
    onEscape: () => (at !== null ? (read(null)(), true) : false), // fra et brev: Esc går til listen først
    actions: [{ label: t(closeLabel), primary: true }],
  });
}
