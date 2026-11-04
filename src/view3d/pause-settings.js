// Settings fra pausemenyen i gåmodus: den samme dialogen som View → Settings (ui/settings-dialog.js). Endringene brukes
// og lagres med en gang; Esc og Done lukker bare dialogen, så pausen står (ui/modal.js stopper Esc før viewer-keys.js).
import { settingsDialog } from '../ui/settings-dialog.js';

export function pauseSettings(v) {
  if (v.mode !== 'walk') return;
  if (v.walk.locked) document.exitPointerLock();
  else v.walk.session.setPaused(true); // berøring: knappen står i gålinjen, så spillet pauses her (Resume fortsetter)
  settingsDialog(v.settings, (patch) => {
    v.updateSettings(patch);
    v.options.onSettingsChange?.(v.settings);
  });
}
