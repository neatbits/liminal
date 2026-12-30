// Oppdaterer statiske tekster i app/index.html (toppbar, 2D/3D-overskrifter, visningsknapper)
// når språket settes ved oppstart eller endres i Settings (core/i18n.js).
import { getLanguage, t } from '../core/i18n.js';
import { TINTS } from '../core/tints.js';

const TEXT_BY_ID = [
  ['btn-undo', () => `↶ ${t('Undo')}`],
  ['btn-redo', () => `↷ ${t('Redo')}`],
  ['btn-drift', () => `🌙 ${t('Drift')}`],
  ['btn-walk-top', () => t('▶ Walk the room')],
  ['btn-fit', () => `⤢ ${t('Fit')}`],
];

export function applyAppLanguage() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = getLanguage();
  for (const [id, fn] of TEXT_BY_ID) {
    const el = document.getElementById(id);
    if (el) el.textContent = fn();
  }
  const panes = document.querySelectorAll('.pane-title');
  if (panes[0]) panes[0].textContent = t('2D plan');
  if (panes[1]) panes[1].textContent = t('3D preview');
  const hereBtn = document.querySelector('[data-view="walk-here"]');
  if (hereBtn) hereBtn.textContent = `▶ ${t('Here')}`;
  const topBtn = document.querySelector('[data-view="top"]');
  if (topBtn) topBtn.textContent = t('Top');
  const resetBtn = document.querySelector('[data-view="reset"]');
  if (resetBtn) resetBtn.textContent = t('Reset');
  const photoLabel = document.querySelector('.photo-label');
  if (photoLabel) photoLabel.textContent = ` ${t('Photo')}`;
  const viewLabels = document.querySelectorAll('#view-settings > label.view-setting > span');
  if (viewLabels[0]) viewLabels[0].textContent = t('Mood');
  if (viewLabels[1]) viewLabels[1].textContent = t('Lighting');
  const moodSel = document.getElementById('mood-select');
  if (moodSel) {
    const map = { normal: 'Normal', abandoned: 'Abandoned', liminal: 'Liminal', uncanny: 'Uncanny', nightmare: 'Nightmare' };
    for (const opt of moodSel.options) if (map[opt.value]) opt.textContent = t(map[opt.value]);
  }
  const lightSel = document.getElementById('light-select');
  if (lightSel) {
    for (const opt of lightSel.options) {
      if (opt.value === 'room') opt.textContent = t("Room's light");
      else if (TINTS[opt.value]) opt.textContent = t(TINTS[opt.value].label);
    }
  }
}
