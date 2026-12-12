// Settings, Ellis's letters og Field log fra pausemenyen / hurtigtaster i gåmodus: dialogene åpnes over spillet
// (i fullskjerm via openModal), og Esc / Close lukker bare dialogen mens pausen står.
import { setLanguage } from '../core/i18n.js';
import { loadRuns } from '../core/storage.js';
import { settingsDialog } from '../ui/settings-dialog.js';
import { lettersDialog } from '../ui/letters-dialog.js';
import { placesDialog } from '../ui/places-dialog.js';
import { applyAppLanguage } from '../ui/translate-dom.js';
import { startPoolDayOver } from './pool-keep.js';

function pauseForModal(v) {
  if (v.walk.locked) document.exitPointerLock();
  else v.walk.session.setPaused(true);
}

export function pauseSettings(v, { focusLang = false } = {}) {
  if (v.mode !== 'walk') return;
  pauseForModal(v);
  settingsDialog(v.settings, (patch) => {
    if (patch.language) {
      setLanguage(patch.language);
      applyAppLanguage();
      v.hud.refreshLanguage?.({ ...v.settings, ...patch });
    }
    v.updateSettings(patch);
    v.options.onSettingsChange?.(v.settings);
  }, null, {
    startPoolDayOver: () => startPoolDayOver(v),
    focusLang,
    onLanguage: () => pauseSettings(v, { focusLang: true }),
  });
}

/** Åpner Ellis's letters direkte inne i Noclip (L eller pausemenyen), inkludert brev plukket opp på denne turen. */
export function pauseLetters(v) {
  const noclip = v.explorer?.noclip;
  if (v.mode !== 'walk' || !noclip?.active) return;
  noclip.letters.close();
  pauseForModal(v);
  lettersDialog({ picked: noclip.letters.picked, closeLabel: 'Close' });
}

/** Åpner Places & Surveyor tapes direkte inne i Noclip (pausemenyen) uten å forlate turen. */
export function pausePlaces(v) {
  const noclip = v.explorer?.noclip;
  if (v.mode !== 'walk' || !noclip?.active) return;
  noclip.letters.close();
  pauseForModal(v);
  placesDialog({ facts: loadRuns().facts ?? {}, closeLabel: 'Close' });
}
