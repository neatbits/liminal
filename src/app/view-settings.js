// Innstillingene (View → Settings … og hovedmenyen): endringene lagres og brukes i 3D-visningen med en gang.
import { saveSettings } from '../core/storage.js';
import { setLanguage } from '../core/i18n.js';
import { settingsDialog } from '../ui/settings-dialog.js';
import { applyAppLanguage } from '../ui/translate-dom.js';
import { startPoolDayOver } from '../view3d/pool-keep.js';

/** back: fra hovedmenyen; Done og Esc går tilbake dit. */
export function openSettings(app, { back, focusLang = false } = {}) {
  let switching = false;
  settingsDialog(app.settings, (patch) => {
    Object.assign(app.settings, patch);
    if (patch.language) {
      setLanguage(app.settings.language);
      if (app.refreshLanguage) app.refreshLanguage();
      else { applyAppLanguage(); app.rebuildMenus?.(); app.viewer.hud.refreshLanguage?.(app.settings); }
    }
    saveSettings(app.settings);
    app.viewer.updateSettings({});
    app.viewer.options.onSettingsChange?.(app.settings); // musikknappen følger innstillingen
  }, back ? () => !switching && back() : null, {
    startPoolDayOver: () => startPoolDayOver(app.viewer),
    focusLang,
    onLanguage: () => {
      switching = true;
      openSettings(app, { back, focusLang: true });
    },
  });
}
