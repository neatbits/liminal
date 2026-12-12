// Sidene før og etter Night Shift (view3d/shift-run.js), i samme stil som de andre spillsidene (ui/game-dialog.js). Nettene man har
// nådd, kan spilles igjen; den høyeste er valgt.
import { h } from './dom.js';
import { startPage } from './game-dialog.js';
import { NIGHTS_TOTAL } from '../view3d/shift-run.js';
import { WINGS } from '../gen/shift.js';
import { t } from '../core/i18n.js';

const page = (title, ...rest) => h('div', { class: 'daily start-body' },
  h('p', { class: 'start-kicker', text: 'CAM 01 · 12:00 AM' }), h('h1', { class: 'start-title', text: t(title) }), ...rest);

const wingsOf = (night) => WINGS.slice(0, Math.min(WINGS.length, night + 1)).map((w) => w.theme).join(', ');

/** @param o { records ({ reached, won }), onStart({ night }), onBack } */
export function shiftDialog({ records = {}, onStart, onBack }) {
  const reached = Math.max(1, Math.min(NIGHTS_TOTAL, records.reached ?? 1));
  let night = reached;
  const buttons = Array.from({ length: reached }, (_, k) => h('button', { class: 'btn', type: 'button', text: t('Night {n}', { n: k + 1 }), 'aria-pressed': String(k + 1 === night),
    onclick: () => { night = k + 1; buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === night))); wings.textContent = t('Open wings: {wings}', { wings: wingsOf(night) }); } }));
  const wings = h('p', { class: 'side-hint', text: t('Open wings: {wings}', { wings: wingsOf(night) }) });
  const body = page('Night Shift',
    h('p', { text: t('You watch a building at night from the guard room in the middle of the great hall. Around it, one wing after another: an office, a school, a pool …') }),
    h('p', { text: t('A shadow drifts through the wings. It only moves when nobody is watching – not the camera on your monitor, not you through the windows. Make a noise at a camera far from you to draw it away, and do not let it reach the door. Stay until 06:00.') }),
    h('p', { class: 'side-hint', text: t('Space: the monitor (the TV on the desk shows the same camera) · ← →: cameras · L: a noise at that camera, to draw it away') }),
    h('div', { class: 'side-label', text: t('Night') }),
    h('div', { class: 'shift-nights' }, buttons),
    wings,
    records.won ? h('p', { class: 'daily-best', text: t('Nights survived: {n}', { n: records.won }) }) : null);
  startPage({ title: 'Night Shift', body, start: 'Start the shift', onStart: () => onStart({ night }), onBack });
}

/** Resultatet: vunnet (06:00) eller tatt. again: samme natt; next: neste natt (etter en vunnet). */
export function shiftResultDialog(r, { again, next, onBack }) {
  const unsaved = r.saved ? null : h('p', { class: 'side-hint', text: 'Your progress could not be saved – storage is blocked or full.' });
  const body = r.won
    ? page(r.last ? t('The last night is over') : t('Night {n} survived', { n: r.night }),
      h('p', { class: 'daily-time', text: '06:00 AM' }),
      h('p', { text: r.last ? 'The building is quiet. Somewhere out in the wings, a door closes – for the last time.' : `Night ${r.next} is open: one more wing.` }),
      unsaved)
    : page('It arrived',
      h('p', { class: 'daily-time', text: r.time }),
      h('p', { text: `Night ${r.night}. The screens went out one by one, and when you looked up it was hanging in the doorway.` }),
      unsaved);
  const go = r.won && !r.last ? { start: t('Night {n}', { n: r.next }), onStart: next } : { start: 'Try again', onStart: again };
  startPage({ title: 'Night Shift', body, ...go, onBack, cancel: 'Close' });
}
