// Advarselen om lysfølsomhet (blinkende lys, flimmer, brå mørke): vises ved oppstart i programmet, før hovedmenyen (main.js), og kan
// leses når som helst under Help (app/menu-config.js) og på About-siden (about/index.html). Egen tekst, i samme ånd som spillenes vanlige.
import { h } from './dom.js';
import { openModal } from './modal.js';
import { t } from '../core/i18n.js';

export const PHOTOSENSITIVITY = {
  title: 'Photosensitivity warning',
  lines: [
    'Liminal Simulator has flickering and flashing lights, sudden darkness and moving patterns. For a small number of people, '
      + 'these can trigger seizures – even in people who have never had one before.',
    'If you or anyone in your family has epilepsy or has had seizures, talk to a doctor before playing.',
    'Stop playing at once and rest if you feel dizzy, notice changes in your vision, twitching or jerking movements, confusion or '
      + 'a loss of awareness – and see a doctor before you play again.',
    'Play in a well-lit room, at a comfortable distance from the screen, and take regular breaks.',
  ],
};

/** Ved oppstart: så lenge (ms) før den går videre av seg selv, og hvor lenge en tast eller et klikk ikke teller (en tast som holdes). */
export const STARTUP = { auto: 15000, settle: 400 };

/**
 * Advarselen. startup: hele skjermen, mørk og rolig, før hovedmenyen – en tast, et klikk eller STARTUP.auto går videre (onClose). Ellers
 * en vanlig dialog med OK (Help). Returnerer modalen ({ close }).
 */
export function photosensitivityWarning({ startup = false, onClose } = {}) {
  const { title, lines } = PHOTOSENSITIVITY;
  const body = h(
    'div',
    { class: 'warning-body' },
    startup ? h('h1', { class: 'warning-title', text: t(title) }) : null,
    lines.map((text) => h('p', { text: t(text) })),
    startup ? h('p', { class: 'warning-hint', text: t('Press any key to continue') }) : null,
  );
  let timer = null;
  let modal = null;
  const next = (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    modal?.close();
  };
  const unbind = () => {
    clearTimeout(timer);
    document.removeEventListener('keydown', next, true);
    document.removeEventListener('pointerdown', next, true);
  };
  modal = openModal({
    title: t(title),
    body,
    className: startup ? 'warning-screen' : 'warning-dialog',
    persistent: startup,
    actions: startup ? [] : [{ label: t('OK'), primary: true }],
    onClose: () => {
      unbind();
      onClose?.();
    },
  });
  if (startup) {
    timer = setTimeout(() => {
      document.addEventListener('keydown', next, true);
      document.addEventListener('pointerdown', next, true);
      timer = setTimeout(() => modal.close(), STARTUP.auto - STARTUP.settle);
    }, STARTUP.settle);
  }
  return modal;
}
